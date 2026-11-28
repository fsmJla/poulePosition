// Mode arbitrage sur smartphone (US-162, planches 44, 45 et 49) : depuis la saisie d'un match de poule, l'arbitre
// bascule sur l'écran d'arbitrage (score touche après touche, chrono), revient à la saisie préremplie, retrouve son match
// après un rechargement, puis envoie le score de fin à la table. US-163 : périodes et repos d'un match du tableau. L'horloge du téléphone est celle de Playwright.
import { expect, test, type Page } from '@playwright/test';
import { seConnecter } from './compte';
import { ouvrirPoules } from './poules-outils';
import { entrerArbitre, poulesLancees, telephone } from './saisie-outils';
import { importerEpreuve, ordreDesQualifiees, poulesJouees } from './tableau-outils';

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
    // Le téléphone propose le thème clair (ou sombre, ou auto) dès l'entête de la saisie.
    await arbitre.getByRole('button', { name: 'Thème clair' }).click();
    await expect(arbitre.locator('html')).toHaveAttribute('data-theme', 'clair');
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
    // Le thème se change aussi depuis le menu « ⋯ » du mode arbitrage.
    await arbitre.getByRole('button', { name: 'Autres actions' }).click();
    await arbitre.getByRole('dialog').getByRole('button', { name: 'Thème sombre' }).click();
    await expect(arbitre.locator('html')).toHaveAttribute('data-theme', 'sombre');
    await arbitre.getByRole('dialog').getByRole('button', { name: 'Thème clair' }).click();
    await arbitre.getByRole('dialog').getByRole('button', { name: 'Fermer' }).click();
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
    // CA-8 : le score accepté, le téléphone oublie l'arbitrage de ce match.
    const gardes = () =>
      arbitre.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('poulePosition.arbitrage.')).length);
    expect(await gardes()).toBe(0);

    // Le match suivant, en mode arbitrage, repart de zéro (score et temps).
    await arbitre.getByRole('button', { name: /^Match suivant : / }).click();
    await arbitre.getByRole('button', { name: 'Mode arbitrage' }).click();
    await expect(cadre(arbitre, 'A').locator('[data-score]')).toHaveText('0');
    await expect(cadre(arbitre, 'B').locator('[data-score]')).toHaveText('0');
    await expect(arbitre.getByRole('timer')).toHaveText('3:00');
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

/** PC pilote : 6 qualifiées au sabre, le quart 4-5 appelé sur la piste 1 ; renvoie le lien des arbitres. */
async function tableauAppele(page: Page) {
  await seConnecter(page);
  const poules = poulesJouees({ nombre: 6 });
  const adresse = await importerEpreuve(page, [
    ...poules,
    { type: 'TableauCree', donnees: { qualifies: ordreDesQualifiees(poules) } },
    { type: 'MatchTableauAppele', donnees: { match: '8-2', piste: 1 } },
  ]);
  await page.locator('[data-reprise]').getByRole('button', { name: 'Prendre la main et envoyer' }).click();
  await expect(page.locator('[data-retour="reprise"]')).toContainText('Main prise', { timeout: 20_000 });
  await page.goto(`${adresse}/parametres`);
  const acces = page.getByRole('region', { name: 'Accès par QR code' });
  await expect(acces.getByLabel('Lien des arbitres')).toHaveText(/#j=/, { timeout: 20_000 });
  return (await acces.getByLabel('Lien des arbitres').textContent()) as string;
}

test('US-163 CA-1 à CA-5 : périodes du tableau, minute de repos, pause à 8 touches au sabre', async ({
  page,
  browser,
  baseURL,
}, info) => {
  test.skip(info.project.name !== 'pc', 'Le PC pilote et le téléphone sont deux contextes : projet « pc » seulement');
  test.setTimeout(240_000);
  const arbitres = await tableauAppele(page);
  const { contexte, page: arbitre } = await telephone(browser, baseURL);
  try {
    await arbitre.clock.install();
    await entrerArbitre(arbitre, arbitres, 'Martin', 1);
    const tableau = arbitre.getByRole('region', { name: 'Tableau' });
    await tableau.getByRole('button', { name: /^Saisir le score : / }).click({ timeout: 20_000 });
    await arbitre.getByRole('button', { name: 'Mode arbitrage' }).click();

    // CA-1 : « Période 1 / 3 », avec le temps et le repos de la formule (défauts FIE).
    await expect(arbitre.getByText('Période 1 / 3')).toBeVisible();
    await expect(arbitre.getByText('3 min · repos 1 min')).toBeVisible();

    // CA-2 : à 0, la minute de repos s'écoule ; on la suspend, puis on la passe.
    await chrono(arbitre).click();
    await arbitre.clock.runFor(181_000);
    await expect(arbitre.getByText('Minute de repos · avant la période 2')).toBeVisible();
    await arbitre.clock.runFor(20_000);
    await expect(arbitre.locator('[data-repos]')).toHaveText(/^0:(39|40)$/);
    const capture = await arbitre.screenshot({ path: 'test-results/mode-arbitrage-46.png' });
    await info.attach('planche-46', { body: capture, contentType: 'image/png' });
    await arbitre.getByRole('button', { name: 'Toucher pour suspendre le repos' }).click();
    await arbitre.clock.runFor(30_000);
    await expect(arbitre.locator('[data-repos]')).toHaveText(/^0:(39|40)$/);
    await arbitre.getByRole('button', { name: 'Passer le repos' }).click();
    await expect(arbitre.getByText('Période 2 / 3')).toBeVisible();
    await expect(arbitre.getByRole('timer')).toHaveText('3:00');

    // Cas limite : revenir à la période précédente (menu « ⋯ »).
    await arbitre.getByRole('button', { name: 'Autres actions' }).click();
    await arbitre.getByRole('button', { name: 'Revenir à la période précédente' }).click();
    await expect(arbitre.getByText('Période 1 / 3')).toBeVisible();

    // CA-3 : au sabre, la première période s'arrête à 8 touches : le repos commence.
    const a = await nomDu(arbitre, 'A');
    for (let i = 0; i < 8; i += 1) await plusUn(arbitre, a).click();
    await expect(arbitre.getByText('Minute de repos · avant la période 2')).toBeVisible();
    // Fin du repos : la période suivante, chrono arrêté, à temps plein.
    await arbitre.clock.runFor(61_000);
    await expect(arbitre.getByText('Période 2 / 3')).toBeVisible();
    await expect(chrono(arbitre)).toContainText('Halte');
  } finally {
    await contexte.close();
  }
});

test('US-164 CA-1 à CA-5 : cartons jaune, rouge (touche à l’adversaire), retrait, noir (exclusion)', async ({
  page,
  browser,
  baseURL,
}, info) => {
  test.skip(info.project.name !== 'pc', 'Le PC pilote et le téléphone sont deux contextes : projet « pc » seulement');
  test.setTimeout(180_000);
  const { arbitres } = await poulesLancees(page);
  const { contexte, page: arbitre } = await telephone(browser, baseURL);
  try {
    await arbitre.clock.install();
    await entrerArbitre(arbitre, arbitres, 'Martin', 1);
    await ouvrirSaisie(arbitre);
    await arbitre.getByRole('button', { name: 'Mode arbitrage' }).click();
    const [a, b] = [await nomDu(arbitre, 'A'), await nomDu(arbitre, 'B')];
    const recus = (nom: string) => arbitre.getByRole('group', { name: `Cartons de ${nom}` }).getByRole('button');
    const score = (t: 'A' | 'B') => cadre(arbitre, t).locator('[data-score]');

    // CA-1 : un jaune, sans effet sur le score.
    await arbitre.getByRole('button', { name: `Carton jaune à ${b}` }).click();
    await expect(recus(b)).toHaveCount(1);
    await expect(score('A')).toHaveText('0');
    // CA-2 : un second jaune devient rouge : touche à l'adversaire.
    await arbitre.getByRole('button', { name: `Carton jaune à ${b}` }).click();
    await expect(recus(b)).toHaveCount(2);
    await expect(recus(b).last()).toHaveAccessibleName('Carton rouge (appui long pour le retirer)');
    await expect(score('A')).toHaveText('1');
    const capture = await arbitre.screenshot({ path: 'test-results/mode-arbitrage-47.png' });
    await info.attach('planche-47', { body: capture, contentType: 'image/png' });

    // CA-4 : appui long sur le rouge : le retirer retire la touche.
    await recus(b).last().dispatchEvent('pointerdown');
    await arbitre.clock.runFor(600);
    await arbitre.getByRole('dialog').getByRole('button', { name: 'Retirer' }).click();
    await expect(recus(b)).toHaveCount(1);
    await expect(score('A')).toHaveText('0');

    // CA-3 : un noir, confirmé, exclut : le match s'arrête sans score à envoyer.
    await arbitre.getByRole('button', { name: `Carton noir à ${a}` }).click();
    await expect(arbitre.getByRole('dialog')).toContainText(`Carton noir à ${a} ?`);
    await arbitre.getByRole('dialog').getByRole('button', { name: 'Exclure' }).click();
    await expect(arbitre.getByText(`Exclusion de ${a}`)).toBeVisible();
    await expect(arbitre.getByRole('button', { name: 'Envoyer à la table' })).toHaveCount(0);
    await expect(arbitre.getByRole('button', { name: `Touche pour ${b}` })).toBeDisabled();
  } finally {
    await contexte.close();
  }
});

test('US-165 CA-0 à CA-2 : compteur « Sans touche » et rappel de non-combativité à 1 min', async ({
  page,
  browser,
  baseURL,
}, info) => {
  test.skip(info.project.name !== 'pc', 'Le PC pilote et le téléphone sont deux contextes : projet « pc » seulement');
  test.setTimeout(180_000);
  const { arbitres } = await poulesLancees(page);
  const { contexte, page: arbitre } = await telephone(browser, baseURL);
  try {
    await arbitre.clock.install();
    await entrerArbitre(arbitre, arbitres, 'Martin', 1);
    await ouvrirSaisie(arbitre);
    await arbitre.getByRole('button', { name: 'Mode arbitrage' }).click();
    const a = await nomDu(arbitre, 'A');
    const rappel = arbitre.getByRole('status').filter({ hasText: '1 min sans touche : non-combativité ?' });

    // CA-0 : le compteur sous le chrono.
    await expect(arbitre.locator('[data-sans]')).toHaveText('Sans touche 0:00');
    await chrono(arbitre).click();
    await arbitre.clock.runFor(30_000);
    await expect(arbitre.locator('[data-sans]')).toHaveText('Sans touche 0:30');
    await expect(rappel).toHaveCount(0);
    // CA-1 : à 1 min, le rappel ; le chrono continue.
    await arbitre.clock.runFor(31_000);
    await expect(rappel).toBeVisible();
    await expect(chrono(arbitre)).toContainText('Allez');
    const capture = await arbitre.screenshot({ path: 'test-results/mode-arbitrage-45-rappel.png' });
    await info.attach('planche-45-rappel', { body: capture, contentType: 'image/png' });
    // CA-2 : une touche remet à zéro et ferme le rappel.
    await plusUn(arbitre, a).click();
    await expect(rappel).toHaveCount(0);
    await expect(arbitre.locator('[data-sans]')).toHaveText('Sans touche 0:00');
    // CA-2 : l'arbitre peut fermer le rappel.
    await chrono(arbitre).click();
    await arbitre.clock.runFor(61_000);
    await expect(rappel).toBeVisible();
    await arbitre.getByRole('button', { name: 'Fermer le rappel' }).click();
    await expect(rappel).toHaveCount(0);
  } finally {
    await contexte.close();
  }
});

test('US-166 CA-1 à CA-4 : égalité au temps, priorité tirée au sort, minute sans touche : victoire par priorité', async ({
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
    const [a, b] = [await nomDu(arbitre, 'A'), await nomDu(arbitre, 'B')];
    await plusUn(arbitre, a).click();
    await plusUn(arbitre, b).click();
    await chrono(arbitre).click();
    await arbitre.clock.runFor(181_000);
    await expect(arbitre.getByText('Égalité 1 – 1')).toBeVisible();

    // CA-1 : le tirage au sort, animé (environ 5 s), désigne un tireur, marqué « Priorité ».
    await arbitre.getByRole('button', { name: 'Tirer au sort la priorité' }).click();
    await expect(arbitre.locator('.cote.eclaire')).toHaveCount(1);
    await arbitre.clock.runFor(5_100);
    await expect(arbitre.getByText('Priorité', { exact: true })).toBeVisible();
    // CA-2 : la minute supplémentaire, à 1:00, chrono arrêté.
    await expect(arbitre.getByText('Minute supplémentaire')).toBeVisible();
    await expect(arbitre.getByRole('timer')).toHaveText('1:00');
    const capture = await arbitre.screenshot({ path: 'test-results/mode-arbitrage-48.png' });
    await info.attach('planche-48', { body: capture, contentType: 'image/png' });
    const gagnant = (await arbitre.locator('.cote:has(.marque-priorite)').getAttribute('aria-label'))!;

    // CA-3 : sans touche, la priorité l'emporte ; l'envoi porte la victoire par priorité.
    await chrono(arbitre).click();
    await arbitre.clock.runFor(61_000);
    await expect(arbitre.getByText(`Victoire de ${gagnant} par priorité, 1 à 1.`)).toBeVisible();
    await arbitre.getByRole('button', { name: 'Envoyer à la table' }).click();
    await expect(arbitre.getByText(/^Enregistré par la table à \d+ h \d{2}$/)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('region', { name: 'Match 2 sur 15' })).toBeVisible({ timeout: 10_000 });
  } finally {
    await contexte.close();
  }
});
