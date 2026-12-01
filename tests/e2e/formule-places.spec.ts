// Places tirées sur la page Formule, présentée en cartes (US-186, planches 57 et 60) : déroulé prévu d'après les
// présentes, options avec le nombre de matchs, touches des matchs de classement, smartphone.
import { expect, test, type Page } from '@playwright/test';
import { seConnecter } from './compte';
import { importerEpreuve, poulesJouees } from './tableau-outils';

const places = (page: Page, nom: string) => page.getByRole('radio', { name: new RegExp('^' + nom) });
const ouvrirFormule = async (page: Page, adresse: string) => {
  await page.goto(`${adresse}/formule`);
  await expect(page.getByRole('heading', { level: 2, name: 'Formule de l’épreuve' })).toBeVisible({
    timeout: 20_000,
  });
};

test('US-186 CA-1 à CA-5 et CA-9 : déroulé prévu, places tirées et touches de classement (planche 57)', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'pc', 'La planche est à 1360 px : projet « pc » seulement');
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1360, height: 1720 });
  await seConnecter(page);
  const adresse = await importerEpreuve(page, poulesJouees());
  await ouvrirFormule(page, adresse);

  // CA-1 : les cartes dans l'ordre, une seule action principale.
  const titres = page.locator('form h3');
  await expect(titres).toHaveText(['Déroulé prévu', 'Poules', 'Tableau', 'Places et consolante']);
  await expect(page.getByRole('heading', { level: 2, name: 'Historique de la formule' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Annuler les changements' })).toBeVisible();

  // CA-2 : le déroulé d'après les 24 présentes.
  await expect(page.getByText('D’après 24 présents : tableau de 32')).toBeVisible();
  await expect(page.getByText('4 poules · 5 touches')).toBeVisible();
  await expect(page.getByText('83 matchs au total : 60 en poules, 23 au tableau')).toBeVisible();

  // CA-3 : chaque option et ses matchs ; « Toutes les places » va jusqu'à la 24e.
  const options = page.getByRole('radio');
  await expect(options).toHaveCount(5);
  await expect(page.locator('label.option')).toContainText([
    /Aucune.*\+0 match/,
    /Jusqu’à la 4e.*Match pour la 3e place.*\+1 match/,
    /Jusqu’à la 8e.*\+5 matchs/,
    /Jusqu’à la 16e.*\+17 matchs/,
    /Toutes les places.*Jusqu’à la 24e.*\+29 matchs/,
  ]);
  await places(page, 'Jusqu’à la 8e').check();
  await expect(page.getByText('88 matchs au total : 60 en poules, 23 au tableau, 5 de classement')).toBeVisible();
  await expect(page.getByText('Places 1 à 8', { exact: true })).toBeVisible();

  // CA-4 : les touches des matchs de classement, celles du tableau par défaut.
  const touches = page.getByLabel(/Touches des matchs de classement/);
  await expect(touches.locator('option:checked')).toHaveText('Comme le tableau (15)');
  await touches.selectOption('10');

  // CA-5 : enregistrer met à jour le résumé et l'historique.
  await page.getByRole('button', { name: 'Enregistrer la formule' }).click();
  await expect(
    page.getByText('Poules en 5 touches, sans élimination · Tableau en 15 touches · Places tirées jusqu’à la 8e'),
  ).toBeVisible();
  await expect(page.locator('section ol li').last()).toContainText(
    'Places tirées jusqu’à la 8e · Classement et consolante en 10 touches',
  );
  await page.reload();
  await expect(places(page, 'Jusqu’à la 8e')).toBeChecked({ timeout: 20_000 });
  await expect(touches).toHaveValue('10');

  // CA-9 : conforme à la planche 57 (la recette compare la capture).
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/formule-planche-57.png', fullPage: true });
});

test('US-186 CA-8 et CA-9 : sur smartphone, une colonne, réglages de base repliés, barre d’enregistrement (planche 60)', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await seConnecter(page);
  const adresse = await importerEpreuve(page, poulesJouees());
  await ouvrirFormule(page, adresse);

  const repli = page.locator('details.repli');
  await expect(repli).toBeVisible();
  await expect(repli).not.toHaveAttribute('open', '');
  await expect(page.getByLabel('Touches en poules')).toBeHidden();
  await places(page, 'Jusqu’à la 8e').check();
  await expect(page.locator('.actions')).toContainText('+5 matchs');
  await expect(page.getByRole('button', { name: 'Enregistrer la formule' })).toBeInViewport();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/formule-planche-60.png', fullPage: true });
});
