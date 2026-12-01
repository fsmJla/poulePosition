// Consolante (US-190, planches 57 et 59) : la case de la page Formule, l'onglet « Consolante » de l'étape Tableau, son
// classement et son vainqueur au Résumé.
import { expect, test, type Page } from '@playwright/test';
import type { Proposition } from '@poule-position/domaine';
import { seConnecter } from './compte';
import {
  importerEpreuve,
  matchEntre,
  nomDe,
  ordreDesQualifiees,
  ouvrirTableau,
  poulesJouees,
  saisirScoreTableau,
} from './tableau-outils';

const onglets = (page: Page) => page.getByRole('tablist', { name: 'Tableaux de l’épreuve' }).getByRole('tab');
const carte = (page: Page) => page.getByRole('region', { name: 'Saisie du match' });

test('US-190 CA-1, CA-2 et CA-7 : la case « Consolante » de la formule (planche 57)', async ({ page }) => {
  test.setTimeout(120_000);
  await seConnecter(page);
  const adresse = await importerEpreuve(page, poulesJouees());
  await page.goto(`${adresse}/formule`);
  const consolante = page.getByRole('checkbox', { name: /^Consolante pour les éliminés du 1er tour du tableau/ });
  await expect(consolante).toBeVisible({ timeout: 20_000 });

  // CA-1 : ce qu'elle prévoit, et qu'elle ne change pas le classement final.
  const libelle = page.locator('label.consolante');
  await expect(libelle).toContainText('Prévu : 8 éliminés du tableau de 32 · tableau de 8');
  await expect(libelle).toContainText('+7 matchs');
  await expect(libelle).toContainText('Il ne change pas le classement final de l’épreuve.');
  await consolante.check();
  await expect(page.getByText('90 matchs au total : 60 en poules, 23 au tableau, 7 de consolante')).toBeVisible();

  // CA-2 : sans objet quand toutes les places sont tirées.
  await page.getByRole('radio', { name: /^Toutes les places/ }).check();
  await expect(consolante).toBeDisabled();
  await expect(libelle).toContainText('Sans objet : les éliminés du 1er tour tirent déjà leurs places');
  await page.getByRole('radio', { name: /^Aucune/ }).check();
  await expect(consolante).toBeEnabled();

  await page.getByRole('button', { name: 'Enregistrer la formule' }).click();
  await expect(page.locator('section ol li').last()).toContainText('Consolante activée');
  await page.reload();
  await expect(consolante).toBeChecked({ timeout: 20_000 });
});

/** 12 qualifiées, tableau de 16 (rangs 1 à 4 exempts), consolante : les perdantes 9 à 12 du tableau de 16. */
function avecConsolante(): { propositions: Proposition[]; nom: (rang: number) => string } {
  const poules = poulesJouees({ nombre: 12 });
  const q = ordreDesQualifiees(poules);
  const score = (match: string, a: number, b: number): Proposition => ({
    type: 'ScoreTableauSaisi',
    donnees: { match, tireurA: q[a - 1]!, tireurB: q[b - 1]!, touchesA: 15, touchesB: 9 },
  });
  return {
    propositions: [
      ...poules,
      { type: 'FormuleModifiee', donnees: { consolante: true, touchesClassement: 10 } },
      { type: 'TableauCree', donnees: { qualifies: q } },
      ...[5, 6, 7, 8].map((r) => score(matchEntre(q, 16, [r, 17 - r]), r, 17 - r)),
    ],
    nom: (rang) => nomDe(q[rang - 1]!),
  };
}

test('US-190 CA-3 à CA-5 et CA-7 : l’onglet « Consolante », sa saisie et son classement (planche 59)', async ({
  page,
}) => {
  test.setTimeout(150_000);
  await seConnecter(page);
  const { propositions, nom } = avecConsolante();
  await importerEpreuve(page, propositions);
  await ouvrirTableau(page);

  // CA-3 : l'onglet, avec son avancement.
  await expect(onglets(page)).toHaveText(['Tableau principal4/11', 'Consolante0/3']);
  await onglets(page).last().click();
  const tours = page.getByRole('group', { name: 'Tours de la consolante' }).getByRole('button');
  await expect(tours).toHaveText(['Demies0/2', 'Finale', 'Classement de la consolanteprovisoire']);
  await expect(page.getByRole('heading', { name: 'Consolante : éliminés du tableau de 16' })).toBeVisible();

  // CA-4 : la carte du premier match (9 contre 12), en 10 touches.
  await expect(carte(page).getByRole('heading', { name: 'Consolante · Demi-finales · match 1' })).toBeVisible();
  await expect(carte(page)).toContainText(nom(9));
  await expect(carte(page)).toContainText(nom(12));
  await saisirScoreTableau(page, 10, 3, 10);
  await expect(onglets(page).last()).toHaveText('Consolante1/3');

  // CA-5 : son classement, provisoire.
  await tours.last().click();
  await expect(page.getByRole('heading', { name: /^Classement de la consolante · / })).toBeVisible();
  const lignes = page.locator('table tbody tr');
  await expect(lignes).toHaveCount(4);
  // La perdante de la demie 1 attend la fin des demies pour avoir sa place.
  await expect(lignes.filter({ hasText: nom(12) })).toContainText('Place à venir');
});

test('US-190 CA-6 : le vainqueur de la consolante au Résumé d’une épreuve terminée', async ({ page }) => {
  test.setTimeout(150_000);
  await seConnecter(page);
  const { propositions, nom } = avecConsolante();
  // Fin anticipée : les matchs restants se départagent par le rang (la 9e gagne la consolante).
  await importerEpreuve(page, [...propositions, { type: 'EpreuveTerminee', donnees: { anticipe: true } }]);
  await expect(page.getByText(`Vainqueur de la consolante : ${nom(9)}`)).toBeVisible({ timeout: 20_000 });
});
