// Impressions des tableaux de classement et de la consolante (US-192, planches 22, 28 à 30) : feuilles de match,
// tableau à afficher, classement de la consolante, places tirées au classement final.
import { expect, test, type Page } from '@playwright/test';
import type { Proposition } from '@poule-position/domaine';
import { seConnecter } from './compte';
import { importerEpreuve, matchEntre, ordreDesQualifiees, poulesJouees } from './tableau-outils';

async function compterImpressions(page: Page) {
  await page.addInitScript(() => {
    window.print = () => undefined;
  });
}
async function ouvrirImpressions(page: Page) {
  await page
    .getByRole('navigation', { name: 'Étapes de l’épreuve' })
    .getByRole('link', { name: /^Impressions/ })
    .click();
  await expect(page.getByRole('heading', { level: 2, name: 'Impressions' })).toBeVisible({ timeout: 20_000 });
}
const ligne = (page: Page, nom: string) =>
  page.getByRole('listitem').filter({ has: page.getByText(nom, { exact: true }) });

/** 12 qualifiées, tableau de 16, places tirées jusqu'à la 8e, consolante ; tableau de 16 et quarts joués. */
function epreuve(): Proposition[] {
  const poules = poulesJouees({ nombre: 12 });
  const q = ordreDesQualifiees(poules);
  const score = (match: string, a: number, b: number): Proposition => ({
    type: 'ScoreTableauSaisi',
    donnees: { match, tireurA: q[a - 1]!, tireurB: q[b - 1]!, touchesA: 15, touchesB: 9 },
  });
  return [
    ...poules,
    { type: 'FormuleModifiee', donnees: { placesTirees: 8, consolante: true } },
    { type: 'TableauCree', donnees: { qualifies: q } },
    ...[5, 6, 7, 8].map((r) => score(matchEntre(q, 16, [r, 17 - r]), r, 17 - r)),
    score('8-1', 1, 8),
    score('8-2', 4, 5),
    score('8-3', 3, 6),
    score('8-4', 2, 7),
  ];
}

test.skip(({ isMobile }) => isMobile, 'Impressions : projet « pc » seulement');

test('US-192 CA-1 à CA-3 : feuilles de match, tableau à afficher et classements des places et de la consolante', async ({
  page,
}) => {
  test.setTimeout(150_000);
  await compterImpressions(page);
  await seConnecter(page);
  await importerEpreuve(page, epreuve());
  await ouvrirImpressions(page);

  // CA-1 : les feuilles de match des places 5 à 8.
  const feuilles = ligne(page, 'Feuilles de match');
  await feuilles.getByRole('button', { name: 'Places 5 à 8' }).click();
  await feuilles.getByRole('button', { name: 'Imprimer' }).click();
  await expect(page.getByRole('heading', { name: 'Places 5 à 8 · match 1' })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('Feuilles de match · Places 5 à 8').first()).toBeVisible();
  await page.getByRole('button', { name: 'Retour aux impressions' }).click();

  // CA-1 : celles de la consolante.
  await ligne(page, 'Feuilles de match').getByRole('button', { name: 'Consolante' }).click();
  await ligne(page, 'Feuilles de match').getByRole('button', { name: 'Imprimer' }).click();
  await expect(page.getByRole('heading', { name: 'Consolante · Demi-finales · match 1' })).toBeVisible({
    timeout: 20_000,
  });
  await page.getByRole('button', { name: 'Retour aux impressions' }).click();

  // CA-2 : le tableau à afficher, choisi parmi les tableaux.
  const tableau = ligne(page, 'Tableau');
  await expect(tableau.getByRole('group', { name: 'Tableau à imprimer' }).getByRole('button')).toHaveText([
    'Tableau principal',
    'Places 5 à 8',
    'Consolante',
  ]);
  await tableau.getByRole('button', { name: 'Places 5 à 8' }).click();
  await tableau.getByRole('button', { name: 'Imprimer' }).click();
  await expect(page.getByRole('region', { name: 'Places 7 et 8' })).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'Retour aux impressions' }).click();

  // CA-3 : le classement de la consolante, et les places tirées au classement final.
  await ligne(page, 'Classement de la consolante').getByRole('button', { name: 'Imprimer' }).click();
  await expect(page.getByText('Classement de la consolante').first()).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'Retour aux impressions' }).click();
  await ligne(page, 'Classement final').getByRole('button', { name: 'Imprimer' }).click();
  await expect(page.getByText('Places 1 à 8 tirées')).toBeVisible({ timeout: 20_000 });
});
