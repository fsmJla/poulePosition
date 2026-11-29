// Code couleur des épreuves (US-183, option B validée) : une couleur par épreuve, choisie dans ses paramètres,
// imprimée sur toutes ses feuilles (liseré et pastille de l'arme) avec les pastilles arme, catégorie, genre, individuel ou
// équipes ; l'onglet du navigateur porte l'épreuve et ses couleurs. Rien de tout cela sur les pages publiques.
import { expect, test } from '@playwright/test';
import { seConnecter } from './compte';
import { importerEpreuve, poulesJouees } from './tableau-outils';

test('US-183 CA-1 à CA-4 et US-184 : la couleur de l’épreuve sur ses impressions et dans l’onglet', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => {
    window.print = () => {};
  });
  await seConnecter(page);
  const adresse = await importerEpreuve(page, poulesJouees());

  // CA-3 : l'onglet dit l'arme, la catégorie, le genre et l'étape ; son icône est aux couleurs de l'épreuve.
  await expect(page).toHaveTitle('Sabre M13 D · Résumé');
  await expect(page.locator('link[rel="icon"]').first()).toHaveAttribute('href', /^data:image\/svg\+xml,/);

  // CA-4 : la couleur se choisit dans les paramètres (bleu : 2ᵉ couleur de la palette).
  await page.goto(`${adresse}/parametres`);
  await expect(page).toHaveTitle('Sabre M13 D · Paramètres de l’épreuve');
  const couleurs = page.getByRole('region', { name: 'Couleur de l’épreuve' });
  await couleurs.getByRole('radio', { name: 'bleu', exact: true }).check();
  await page.getByRole('button', { name: 'Enregistrer les paramètres' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Paramètres enregistrés' })).toBeVisible();

  // CA-2 : l'en-tête des feuilles : liseré et pastille de l'arme en bleu, puis catégorie, genre, individuel.
  await page.goto(`${adresse}/imprimer?document=poulesPistes`);
  const feuille = page.getByRole('region', { name: /^Les poules · Page 1/ });
  await expect(feuille).toBeVisible({ timeout: 20_000 });
  const pastilles = feuille.locator('.pastille');
  await expect(pastilles).toHaveText(['Sabre', 'M13', 'Dames', 'Individuelle']);
  await expect(pastilles.first()).toHaveCSS('background-color', 'rgb(21, 101, 192)');
  await expect(feuille.locator('.lisere')).toHaveCSS('background-color', 'rgb(21, 101, 192)');
  await page.screenshot({ path: 'test-results/code-couleur-impression.png', fullPage: true });
  // US-184 : à l'impression, le liseré est hors de la marge non imprimable (6 mm du bord) et la feuille reste sous la
  // hauteur de la page (pas de page vide en plus).
  await page.emulateMedia({ media: 'print' });
  const [boiteFeuille, boiteLisere] = await Promise.all([
    feuille.boundingBox(),
    feuille.locator('.lisere').boundingBox(),
  ]);
  const mm = 96 / 25.4;
  expect(boiteLisere!.x - boiteFeuille!.x).toBeGreaterThanOrEqual(5.9 * mm);
  expect(boiteFeuille!.height).toBeLessThan(297 * mm - 1);
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  expect(pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)).toHaveLength(1);
  await page.emulateMedia({ media: 'screen' });

  // Pas sur les pages publiques : la page en direct garde le titre et l'icône habituels.
  await page.goto(`/direct/${adresse.split('/').at(-1)}`);
  await expect(page).not.toHaveTitle(/Sabre M13 D ·/);
  await expect(page.locator('link[rel="icon"]').first()).not.toHaveAttribute('href', /^data:/);
});
