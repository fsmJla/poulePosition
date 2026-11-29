// Feuille de poule photographiée (US-179) : sur le téléphone de l'arbitre, la photo de la feuille remplie à la main est
// lue sur l'appareil (cases de l'ordre des matchs, contre-vérifiées par la grille), vérifiée, puis les scores partent à la
// table comme des saisies ordinaires. La photo de test est une vraie feuille remplie à la main, dont seules les cases et
// la grille ont été gardées (aucun nom).
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { seConnecter } from './compte';
import { epreuveAvecPresentes, repartir } from './poules-outils';
import { entrerArbitre, telephone } from './saisie-outils';

const PHOTO = path.join(import.meta.dirname, 'fixtures', 'feuille-poule-5.jpg');
/** Les scores écrits sur la feuille, dans l'ordre des matchs. */
const ECRITS = ['5 – 3', '4 – 5', '5 – 2', '4 – 5', '5 – 4', '3 – 5', '4 – 3', '5 – 2', '5 – 0', '5 – 2'];

test('US-179 CA-1 à CA-4 : l’arbitre photographie la feuille, vérifie les scores lus et les envoie à la table', async ({
  page,
  browser,
  baseURL,
}, info) => {
  test.skip(info.project.name !== 'pc', 'Le PC pilote et le téléphone sont deux contextes : projet « pc » seulement');
  test.setTimeout(240_000);
  await seConnecter(page);
  const adresse = await epreuveAvecPresentes(page, 5, 5);
  await repartir(page, adresse);
  await page.getByRole('button', { name: 'Lancer les poules' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Lancer les poules' }).click();
  await expect(page.getByRole('heading', { level: 3, name: /^Feuille de la poule 1/ })).toBeVisible();
  await page.goto(`${adresse}/parametres`);
  const acces = page.getByRole('region', { name: 'Accès par QR code' });
  await expect(acces.getByLabel('Lien des arbitres')).toHaveText(/#j=/, { timeout: 20_000 });
  const arbitres = (await acces.getByLabel('Lien des arbitres').textContent()) as string;
  await page.goto(`${adresse}/poules`);

  const { contexte, page: arbitre } = await telephone(browser, baseURL);
  try {
    await entrerArbitre(arbitre, arbitres, 'Paul', 1);
    await expect(arbitre.getByRole('region', { name: /^À saisir maintenant/ })).toBeVisible({ timeout: 20_000 });
    // CA-1 : la photo de la feuille, lue sur le téléphone.
    await arbitre.getByLabel('Photographier la feuille de la poule 1').setInputFiles(PHOTO);
    await expect(arbitre.getByRole('heading', { name: 'Feuille de la poule 1' })).toBeVisible();
    const matchs = arbitre.getByRole('listitem', { name: /^Match \d+ : / });
    await expect(matchs).toHaveCount(10, { timeout: 60_000 });
    // CA-2 : au moins 9 matchs sur 10 lus juste ; chaque match montre l'image de ses cases.
    const lus: string[] = [];
    for (const match of await matchs.all()) {
      const [a, b] = await match.getByRole('spinbutton').all();
      lus.push(`${await a!.inputValue()} – ${await b!.inputValue()}`);
      await expect(match.getByRole('img', { name: /^Cases du match/ })).toBeVisible();
    }
    expect(lus.filter((lu, i) => lu === ECRITS[i]).length).toBeGreaterThanOrEqual(9);
    // CA-3 : la feuille porte une vraie incohérence au match 7 (grille et cases ne disent pas la même chose).
    await expect(matchs.nth(6)).toContainText('La grille indique');
    // Corrections : on remet les scores écrits dans les cases, puis on vérifie qu'une égalité bloque l'envoi.
    for (const [i, ecrit] of ECRITS.entries()) {
      const [a, b] = ecrit.split(' – ');
      const [ca, cb] = await matchs.nth(i).getByRole('spinbutton').all();
      await ca!.fill(a!);
      await cb!.fill(b!);
    }
    const envoyer = arbitre.getByRole('button', { name: 'Envoyer les 10 scores à la table' });
    await matchs.nth(0).getByRole('spinbutton').last().fill('5');
    await expect(matchs.nth(0)).toContainText('Égalité impossible');
    await expect(envoyer).toBeDisabled();
    await matchs.nth(0).getByRole('spinbutton').last().fill('3');
    await info.attach('lecture-feuille', {
      body: await arbitre.screenshot({ path: 'test-results/lecture-feuille.png', fullPage: true }),
      contentType: 'image/png',
    });
    // CA-4 : les scores partent comme des saisies ; la table les enregistre.
    await envoyer.click();
    await expect(arbitre.getByRole('status').filter({ hasText: 'Enregistré par la table' })).toHaveCount(10, {
      timeout: 30_000,
    });
  } finally {
    await contexte.close();
  }
});
