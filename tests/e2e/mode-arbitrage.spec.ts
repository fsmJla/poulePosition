// Mode arbitrage sur smartphone (US-162, planches 44, 45 et 49) : depuis la saisie d'un match de poule, l'arbitre
// bascule sur l'écran d'arbitrage (score touche après touche, chrono), revient à la saisie préremplie, retrouve son match
// après un rechargement, puis envoie le score de fin à la table. L'horloge du téléphone est celle de Playwright.
import { expect, test, type Page } from '@playwright/test';
import { ouvrirPoules } from './poules-outils';
import { entrerArbitre, poulesLancees, telephone } from './saisie-outils';

async function ouvrirSaisie(arbitre: Page) {
  const maintenant = arbitre.getByRole('region', { name: /^À saisir maintenant · match \d+$/ });
  await expect(maintenant).toBeVisible({ timeout: 20_000 });
  await maintenant.getByRole('button', { name: 'Saisir le score' }).click();
  await expect(arbitre.getByText(/^Match \d+ · Poule 1$/)).toBeVisible();
}

const cadre = (arbitre: Page, tireur: 'A' | 'B') => arbitre.locator(`[data-tireur="${tireur}"]`);
const nomDu = async (arbitre: Page, tireur: 'A' | 'B') => (await cadre(arbitre, tireur).getAttribute('aria-label'))!;
const plusUn = (arbitre: Page, nom: string) => arbitre.getByRole('button', { name: `Touche pour ${nom}` });
const chrono = (arbitre: Page) => arbitre.getByRole('button', { name: /^Chrono / });

test('US-162 CA-1 à CA-9 et hors ligne : arbitrer un match de poule, puis envoyer le score à la table', async ({
  page,
  browser,
  baseURL,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== 'pc',
    'Le PC pilote et le téléphone sont deux contextes : projet « pc » seulement',
  );
  test.setTimeout(240_000);
  const { adresse, arbitres } = await poulesLancees(page);
  await ouvrirPoules(page, adresse);
  const { contexte, page: arbitre } = await telephone(browser, baseURL);
  try {
    await arbitre.clock.install();
    await entrerArbitre(arbitre, arbitres, 'Martin', 1);
    await ouvrirSaisie(arbitre);

    // CA-1 : la saisie actuelle ne change pas ; un bouton en plus, sur smartphone seulement.
    await expect(arbitre.getByRole('button', { name: 'Envoyer à la table' })).toBeDisabled();
    const ouvrir = arbitre.getByRole('button', { name: 'Mode arbitrage' });
    await expect(ouvrir).toBeVisible();
    await arbitre.setViewportSize({ width: 1100, height: 900 });
    await expect(ouvrir).toHaveCount(0);
    await arbitre.setViewportSize({ width: 390, height: 844 });
    await ouvrir.click();

    // CA-2 : le contexte : le match, la piste, les touches et le temps, le premier appelé à droite.
    await expect(arbitre.getByText(/^Match \d+ · Poule 1$/)).toBeVisible();
    await expect(arbitre.getByText('5 touches · 3 min')).toBeVisible();
    await expect(cadre(arbitre, 'A')).toContainText('à droite');
    await expect(cadre(arbitre, 'B')).toContainText('à gauche');
    const [a, b] = [await nomDu(arbitre, 'A'), await nomDu(arbitre, 'B')];
    // CA-5 : pas de coup double au sabre.
    await expect(arbitre.getByRole('button', { name: /^Coup double/ })).toHaveCount(0);

    // CA-4 : « Allez » lance le chrono, « Halte » l'arrête.
    await expect(arbitre.getByRole('timer')).toHaveText('3:00');
    await chrono(arbitre).click();
    await expect(chrono(arbitre)).toContainText('Allez');
    await arbitre.clock.runFor(20_000);
    await expect(arbitre.getByRole('timer')).toHaveText('2:40');
    // CA-3 : une touche arrête le chrono.
    await plusUn(arbitre, a).click();
    await expect(chrono(arbitre)).toContainText('Halte');
    await arbitre.clock.runFor(5_000);
    await expect(arbitre.getByRole('timer')).toHaveText('2:40');
    await plusUn(arbitre, a).click();
    await plusUn(arbitre, b).click();
    await expect(cadre(arbitre, 'A').locator('[data-score]')).toHaveText('2');
    await expect(cadre(arbitre, 'B').locator('[data-score]')).toHaveText('1');
    const capture = await arbitre.screenshot({ path: 'test-results/mode-arbitrage-45.png' });
    await testInfo.attach('planche-45', { body: capture, contentType: 'image/png' });
    expect(await arbitre.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    // CA-7 : retour à la saisie, préremplie avec le score en cours.
    await arbitre.getByRole('button', { name: 'Retour à la saisie' }).click();
    await expect(arbitre.getByRole('button', { name: new RegExp(`^Score de ${a} .*: 2,`) })).toBeVisible();
    await expect(arbitre.getByRole('button', { name: new RegExp(`^Score de ${b} .*: 1,`) })).toBeVisible();

    // CA-8 : un rechargement ne perd rien : score et temps reviennent, chrono arrêté.
    await arbitre.reload();
    await ouvrirSaisie(arbitre);
    await arbitre.getByRole('button', { name: 'Mode arbitrage' }).click();
    await expect(cadre(arbitre, 'A').locator('[data-score]')).toHaveText('2');
    await expect(arbitre.getByRole('timer')).toHaveText('2:40');
    await expect(chrono(arbitre)).toContainText('Halte');
    // Hors ligne : l'arbitrage continue (chrono, touches) ; seul l'envoi attend le réseau.
    await contexte.setOffline(true);
    await chrono(arbitre).click();
    await arbitre.clock.runFor(10_000);
    await expect(arbitre.getByRole('timer')).toHaveText('2:30');
    await plusUn(arbitre, a).click();
    await expect(cadre(arbitre, 'A').locator('[data-score]')).toHaveText('3');
    await contexte.setOffline(false);

    // CA-3 et CA-6 : le tireur aux touches gagne ; « Reprendre » rouvre le combat ; l'envoi passe par la saisie.
    for (let i = 0; i < 2; i += 1) await plusUn(arbitre, a).click();
    await expect(arbitre.getByText(new RegExp(`^Victoire de ${a}, 5 à 1\\.$`))).toBeVisible();
    await arbitre.getByRole('button', { name: 'Reprendre' }).click();
    await expect(cadre(arbitre, 'A').locator('[data-score]')).toHaveText('4');
    await plusUn(arbitre, a).click();
    const fin = await arbitre.screenshot({ path: 'test-results/mode-arbitrage-49.png' });
    await testInfo.attach('planche-49', { body: fin, contentType: 'image/png' });
    await expect(arbitre.getByRole('button', { name: 'Envoyer à la table' })).toBeEnabled({ timeout: 20_000 });
    await arbitre.getByRole('button', { name: 'Envoyer à la table' }).click();
    await expect(arbitre.getByText(/^Enregistré par la table à \d+ h \d{2}$/)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('region', { name: 'Match 2 sur 15' })).toBeVisible({ timeout: 10_000 });
  } finally {
    await contexte.close();
  }
});

test('US-162 CA-4 : à 0, le match se termine au temps (victoire au temps)', async ({
  page,
  browser,
  baseURL,
}, info) => {
  test.skip(info.project.name !== 'pc', 'Le PC pilote et le téléphone sont deux contextes : projet « pc » seulement');
  test.setTimeout(180_000);
  const { adresse, arbitres } = await poulesLancees(page);
  await ouvrirPoules(page, adresse);
  const { contexte, page: arbitre } = await telephone(browser, baseURL);
  try {
    await arbitre.clock.install();
    await entrerArbitre(arbitre, arbitres, 'Martin', 1);
    await ouvrirSaisie(arbitre);
    await arbitre.getByRole('button', { name: 'Mode arbitrage' }).click();
    const b = await nomDu(arbitre, 'B');
    await plusUn(arbitre, b).click();
    await chrono(arbitre).click();
    await arbitre.clock.runFor(175_000);
    await expect(arbitre.getByRole('timer')).toContainText(/^0:05\.\d$/);
    await arbitre.clock.runFor(6_000);
    await expect(arbitre.getByText(new RegExp(`^Victoire au temps de ${b}, 1 à 0\\.$`))).toBeVisible();
  } finally {
    await contexte.close();
  }
});
