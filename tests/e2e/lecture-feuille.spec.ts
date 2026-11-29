// Feuille de poule photographiée (US-179) : sur le téléphone de l'arbitre, la photo de la feuille remplie à la main est
// lue sur l'appareil (cases de l'ordre des matchs, contre-vérifiées par la grille), vérifiée, puis les scores partent à la
// table comme des saisies ordinaires. La photo de test est une vraie feuille remplie à la main, dont seules les cases et
// la grille ont été gardées (aucun nom). US-180 : le QR code imprimé sur la feuille dit sa poule ; on l'ajoute à la photo
// de test, avec le lien des arbitres de l'épreuve du test.
import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import qrcode from 'qrcode-generator';
import { seConnecter } from './compte';
import { epreuveAvecPresentes, repartir } from './poules-outils';
import { entrerArbitre, telephone } from './saisie-outils';

const PHOTO = path.join(import.meta.dirname, 'fixtures', 'feuille-poule-5.jpg');
/** Les scores écrits sur la feuille, dans l'ordre des matchs. */
const ECRITS = ['5 – 3', '4 – 5', '5 – 2', '4 – 5', '5 – 4', '3 – 5', '4 – 3', '5 – 2', '5 – 0', '5 – 2'];

/** Lance les poules d'une épreuve de `nombre` tireurs ; renvoie le lien des arbitres. */
async function lancer(page: Page, nombre: number): Promise<string> {
  await seConnecter(page);
  const adresse = await epreuveAvecPresentes(page, nombre, nombre);
  await repartir(page, adresse);
  await page.getByRole('button', { name: 'Lancer les poules' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Lancer les poules' }).click();
  await expect(page.getByRole('heading', { level: 3, name: /^Feuille de la poule 1/ })).toBeVisible();
  await page.goto(`${adresse}/parametres`);
  const acces = page.getByRole('region', { name: 'Accès par QR code' });
  await expect(acces.getByLabel('Lien des arbitres')).toHaveText(/#j=/, { timeout: 20_000 });
  const lien = (await acces.getByLabel('Lien des arbitres').textContent()) as string;
  await page.goto(`${adresse}/poules`);
  return lien;
}

/**
 * La photo de test, avec l'en-tête imprimé d'une feuille : le QR (en haut à droite, à la taille de la feuille
 * imprimée) et/ou le titre « Poule N » (US-181).
 */
async function photoAvec(page: Page, { qr: texte, titre }: { qr?: string; titre?: string }): Promise<Buffer> {
  let modules: boolean[][] = [];
  if (texte) {
    const qr = qrcode(0, 'M');
    qr.addData(texte);
    qr.make();
    const n = qr.getModuleCount();
    modules = Array.from({ length: n }, (_, l) => Array.from({ length: n }, (_, c) => qr.isDark(l, c)));
  }
  const source = `data:image/jpeg;base64,${fs.readFileSync(PHOTO).toString('base64')}`;
  const base64 = await page.evaluate(
    async ({ source, modules, titre }) => {
      const image = new Image();
      image.src = source;
      await image.decode();
      const canevas = document.createElement('canvas');
      canevas.width = image.naturalWidth;
      canevas.height = image.naturalHeight;
      const contexte = canevas.getContext('2d')!;
      contexte.drawImage(image, 0, 0);
      if (titre) {
        contexte.fillStyle = '#333';
        contexte.font = `bold ${Math.round(canevas.width * 0.035)}px sans-serif`;
        contexte.fillText(titre, canevas.width * 0.2, canevas.height * 0.12);
      }
      if (modules.length === 0) return canevas.toDataURL('image/jpeg', 0.9).split(',')[1]!;
      const module = Math.round((canevas.width * 0.11) / modules.length);
      const [x0, y0] = [canevas.width - (modules.length + 12) * module, 4 * module];
      contexte.fillStyle = '#fff';
      contexte.fillRect(x0 - 4 * module, y0 - 4 * module, (modules.length + 8) * module, (modules.length + 8) * module);
      contexte.fillStyle = '#111';
      modules.forEach((ligne, l) =>
        ligne.forEach((sombre, c) => sombre && contexte.fillRect(x0 + c * module, y0 + l * module, module, module)),
      );
      return canevas.toDataURL('image/jpeg', 0.9).split(',')[1]!;
    },
    { source, modules, titre },
  );
  return Buffer.from(base64, 'base64');
}

/** Choisit la photo par le bouton (le champ est dans la page de saisie, hors de l'écran qui se redessine). */
async function photographier(arbitre: Page, bouton: string, photo: string | { buffer: Buffer }) {
  const [choix] = await Promise.all([
    arbitre.waitForEvent('filechooser'),
    arbitre.getByRole('button', { name: bouton }).click(),
  ]);
  await choix.setFiles(
    typeof photo === 'string' ? photo : { name: 'feuille.jpg', mimeType: 'image/jpeg', buffer: photo.buffer },
  );
}

test('US-179 CA-1 à CA-4 : l’arbitre photographie la feuille, vérifie les scores lus et les envoie à la table', async ({
  page,
  browser,
  baseURL,
}, info) => {
  test.skip(info.project.name !== 'pc', 'Le PC pilote et le téléphone sont deux contextes : projet « pc » seulement');
  test.setTimeout(240_000);
  const arbitres = await lancer(page, 5);

  const { contexte, page: arbitre } = await telephone(browser, baseURL);
  try {
    await entrerArbitre(arbitre, arbitres, 'Paul', 1);
    await expect(arbitre.getByRole('region', { name: /^À saisir maintenant/ })).toBeVisible({ timeout: 20_000 });
    // CA-1 : la photo de la feuille, lue sur le téléphone.
    await photographier(arbitre, 'Photographier la feuille de la poule 1', PHOTO);
    await expect(arbitre.getByRole('heading', { name: 'Feuille de la poule 1' })).toBeVisible();
    const matchs = arbitre.getByRole('listitem', { name: /^Match \d+ : / });
    await expect(matchs).toHaveCount(10, { timeout: 60_000 });
    // US-180 CA-3 : sans QR sur la photo, la poule n'est pas vérifiée : l'arbitre est prévenu.
    await expect(arbitre.getByRole('alert')).toContainText('Numéro de poule non lu sur la feuille');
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

test('US-180 CA-2 et CA-4, US-181 : la poule est lue sur la feuille (titre ou QR), avant ou après le choix de la piste', async ({
  page,
  browser,
  baseURL,
}, info) => {
  test.skip(info.project.name !== 'pc', 'Le PC pilote et le téléphone sont deux contextes : projet « pc » seulement');
  test.setTimeout(240_000);
  const arbitres = await lancer(page, 10);

  const { contexte, page: arbitre } = await telephone(browser, baseURL);
  try {
    const feuilleDeLaPoule2 = { buffer: await photoAvec(arbitre, { qr: `${arbitres}&p=2` }) };
    // US-181 : une feuille imprimée avant US-180 (QR sans poule) : la poule est lue dans son titre.
    const titreDeLaPoule2 = { buffer: await photoAvec(arbitre, { qr: arbitres, titre: 'Poule 2' }) };
    // CA-4 : depuis l'accès arbitre, avant de choisir la piste : la feuille dit sa poule.
    await arbitre.goto(arbitres);
    await arbitre.getByLabel('Votre nom').fill('Paul');
    await photographier(arbitre, 'Photographier une feuille de poule', titreDeLaPoule2);
    await expect(arbitre.getByRole('heading', { name: 'Feuille de la poule 2' })).toBeVisible({ timeout: 60_000 });
    const matchs = arbitre.getByRole('listitem', { name: /^Match \d+ : / });
    await expect(matchs).toHaveCount(10, { timeout: 60_000 });
    for (const [i, ecrit] of ECRITS.entries()) {
      const [a, b] = ecrit.split(' – ');
      const [ca, cb] = await matchs.nth(i).getByRole('spinbutton').all();
      await ca!.fill(a!);
      await cb!.fill(b!);
    }
    await arbitre.getByRole('button', { name: 'Envoyer les 10 scores à la table' }).click();
    await expect(arbitre.getByRole('status').filter({ hasText: 'Enregistré par la table' })).toHaveCount(10, {
      timeout: 30_000,
    });
    await arbitre.getByRole('button', { name: 'Revenir à l’accès arbitre' }).first().click();

    // CA-2 : sur la piste de la poule 1, la feuille de la poule 2 n'est pas mélangée : elle reste la poule 2. Le nom
    // donné avant la photo est gardé.
    await expect(arbitre.getByLabel('Votre nom')).toHaveValue('Paul');
    await arbitre.getByRole('radio', { name: /^Piste 1/ }).check();
    await arbitre.getByRole('button', { name: 'Commencer' }).click();
    await photographier(arbitre, 'Photographier la feuille de la poule 1', feuilleDeLaPoule2);
    await expect(arbitre.getByRole('heading', { name: 'Feuille de la poule 2' })).toBeVisible({ timeout: 60_000 });
    await expect(arbitre.getByRole('alert')).toContainText('celle de la poule 2, pas de la poule 1');
    await expect(matchs.first()).toContainText('Déjà enregistré', { timeout: 60_000 });
  } finally {
    await contexte.close();
  }
});
