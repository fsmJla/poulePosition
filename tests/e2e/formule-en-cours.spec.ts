// Changer les places tirées ou la consolante en cours d'épreuve (US-187, planche 58) : bandeau d'état, formule actuelle,
// écarts en matchs, confirmation avec l'effet, options refusées, hors ligne.
import { expect, test, type Page } from '@playwright/test';
import type { Proposition } from '@poule-position/domaine';
import { seConnecter } from './compte';
import { importerEpreuve, matchEntre, ordreDesQualifiees, ouvrirTableau, poulesJouees } from './tableau-outils';

/** 12 qualifiées, tableau de 16, match pour la 3e place ; tableau de 16 joué, quarts 1 et 2 réglés. */
function auxQuarts(...apres: Proposition[]): Proposition[] {
  const poules = poulesJouees({ nombre: 12 });
  const q = ordreDesQualifiees(poules);
  const score = (match: string, a: number, b: number): Proposition => ({
    type: 'ScoreTableauSaisi',
    donnees: { match, tireurA: q[a - 1]!, tireurB: q[b - 1]!, touchesA: 15, touchesB: 9 },
  });
  return [
    ...poules,
    { type: 'FormuleModifiee', donnees: { placesTirees: 4 } },
    { type: 'TableauCree', donnees: { qualifies: q } },
    ...[5, 6, 7, 8].map((r) => score(matchEntre(q, 16, [r, 17 - r]), r, 17 - r)),
    score('8-1', 1, 8),
    score('8-2', 4, 5),
    ...apres.map((p) =>
      p.type === 'ScoreTableauSaisi' && p.donnees.tireurA.startsWith('#')
        ? score(p.donnees.match, Number(p.donnees.tireurA.slice(1)), Number(p.donnees.tireurB.slice(1)))
        : p,
    ),
  ];
}
const option = (page: Page, nom: string) => page.locator('label.option').filter({ hasText: nom });
const ouvrirFormule = async (page: Page, adresse: string) => {
  await page.goto(`${adresse}/formule`);
  await expect(page.getByRole('heading', { level: 2, name: 'Formule de l’épreuve' })).toBeVisible({
    timeout: 20_000,
  });
};

test('US-187 CA-1 à CA-3 et CA-5 : bandeau, formule actuelle, écarts, confirmation de l’effet (planche 58)', async ({
  page,
}) => {
  test.setTimeout(150_000);
  await seConnecter(page);
  const adresse = await importerEpreuve(page, auxQuarts());
  await ouvrirFormule(page, adresse);

  // CA-1 : où en est l'épreuve.
  await expect(page.getByRole('status').filter({ hasText: /^Épreuve en cours/ })).toContainText(
    'quarts de finale 2/4, 6 matchs restants au tableau',
  );

  // CA-2 : la formule actuelle et les écarts ; les perdantes des quarts 1 et 2 se rencontrent tout de suite.
  await expect(option(page, 'Jusqu’à la 4e')).toContainText('formule actuelle');
  await expect(option(page, 'Jusqu’à la 8e')).toContainText('+4 matchs');
  await expect(option(page, 'Jusqu’à la 8e')).toContainText('1 à tirer tout de suite');
  await expect(option(page, 'Aucune')).toContainText('−1 match');

  // CA-3 : la confirmation dit l'effet ; « Annuler » ne change rien.
  await page.getByRole('radio', { name: /^Jusqu’à la 8e/ }).check();
  await page.getByRole('checkbox', { name: /^Consolante/ }).check();
  await page.getByRole('button', { name: 'Enregistrer la formule' }).click();
  const confirmation = page.getByRole('alertdialog', { name: 'Confirmer le changement de formule' });
  await expect(confirmation).toContainText('+4 matchs de classement');
  await expect(confirmation).toContainText('+3 matchs de consolante');
  await expect(confirmation).toContainText('3 à tirer tout de suite');
  await expect(confirmation).toContainText('6 → 13');
  await expect(confirmation).toContainText('Pistes libres');
  await confirmation.getByRole('button', { name: 'Annuler' }).click();
  await expect(confirmation).toHaveCount(0);
  await expect(page.getByText('Aucun changement de formule')).toHaveCount(0);

  await page.getByRole('button', { name: 'Enregistrer la formule' }).click();
  await confirmation.getByRole('button', { name: 'Confirmer le changement' }).click();
  await expect(page.locator('section ol li').last()).toContainText('Places tirées jusqu’à la 8e · Consolante activée');

  // CA-5 : les nouveaux matchs sont dans l'étape « Tableau ».
  await ouvrirTableau(page);
  await expect(page.getByRole('tablist', { name: 'Tableaux de l’épreuve' }).getByRole('tab')).toHaveText([
    'Tableau principal6/12',
    'Places 5 à 80/4',
    'Consolante0/3',
  ]);
});

test('US-187 CA-4 : une réduction refusée est désactivée, avec sa raison', async ({ page }) => {
  test.setTimeout(150_000);
  await seConnecter(page);
  const adresse = await importerEpreuve(
    page,
    auxQuarts(
      { type: 'FormuleModifiee', donnees: { placesTirees: 8 } },
      {
        type: 'ScoreTableauSaisi',
        donnees: { match: 'p5-4-1', tireurA: '#5', tireurB: '#8', touchesA: 0, touchesB: 0 },
      },
    ),
  );
  await ouvrirFormule(page, adresse);
  await expect(page.getByRole('radio', { name: /^Jusqu’à la 4e/ })).toBeDisabled();
  await expect(option(page, 'Jusqu’à la 4e')).toContainText(
    'Des matchs de classement qui disparaîtraient sont déjà tirés',
  );
  await expect(page.getByRole('radio', { name: /^Toutes les places/ })).toBeEnabled();
});

test('US-187 hors ligne : confirmer le changement réseau coupé ; il reste au journal du pilote', async ({
  page,
  context,
}) => {
  test.setTimeout(150_000);
  await seConnecter(page);
  const adresse = await importerEpreuve(page, auxQuarts());
  await ouvrirFormule(page, adresse);

  // Le calcul de l'effet et l'écriture se font sans internet, sur le pilote.
  await context.setOffline(true);
  await page.getByRole('radio', { name: /^Jusqu’à la 8e/ }).check();
  await page.getByRole('button', { name: 'Enregistrer la formule' }).click();
  await page.getByRole('button', { name: 'Confirmer le changement' }).click();
  await expect(page.locator('section ol li').last()).toContainText('Places tirées jusqu’à la 8e');
  await expect(page.getByText(/modifications? en attente d’envoi/)).toBeVisible();
  await context.setOffline(false);
  await page.reload();
  await expect(page.getByRole('radio', { name: /^Jusqu’à la 8e/ })).toBeChecked({ timeout: 20_000 });
});
