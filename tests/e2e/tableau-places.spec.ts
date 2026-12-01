// Tableaux de classement dans l'étape « Tableau » (US-188, planche 59) : onglets des tableaux, tours des places 5 à 8,
// saisie avec les touches de classement, classement final aux places tirées.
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

/**
 * 12 qualifiées : tableau de 16 (rangs 1 à 4 exempts), le meilleur rang gagne ; places tirées jusqu'à la 8e, en 10
 * touches. `quarts` : les quarts réglés (1 et 2 par défaut).
 */
function epreuve(quarts = 2): { propositions: Proposition[]; nom: (rang: number) => string; q: string[] } {
  const poules = poulesJouees({ nombre: 12 });
  const q = ordreDesQualifiees(poules);
  const score = (match: string, a: number, b: number, ta = 15, tb = 9): Proposition => ({
    type: 'ScoreTableauSaisi',
    donnees: { match, tireurA: q[a - 1]!, tireurB: q[b - 1]!, touchesA: ta, touchesB: tb },
  });
  const t16 = [5, 6, 7, 8].map((r) => score(matchEntre(q, 16, [r, 17 - r]), r, 17 - r));
  const lesQuarts = [score('8-1', 1, 8), score('8-2', 4, 5), score('8-3', 3, 6), score('8-4', 2, 7)].slice(0, quarts);
  return {
    propositions: [
      ...poules,
      { type: 'FormuleModifiee', donnees: { placesTirees: 8, touchesClassement: 10 } },
      { type: 'TableauCree', donnees: { qualifies: q } },
      ...t16,
      ...lesQuarts,
    ],
    nom: (rang) => nomDe(q[rang - 1]!),
    q,
  };
}

test('US-188 CA-1, CA-2, CA-4 et CA-8 : l’onglet « Places 5 à 8 », ses tours et sa saisie (planche 59)', async ({
  page,
}, info) => {
  test.setTimeout(150_000);
  if (info.project.name === 'pc') await page.setViewportSize({ width: 1360, height: 1120 });
  await seConnecter(page);
  const { propositions, nom } = epreuve();
  await importerEpreuve(page, propositions);
  await ouvrirTableau(page);

  // CA-1 : les onglets, avec leur avancement ; le sous-titre dit les places tirées.
  await expect(page.getByText('Tableau de 16 · 12 qualifiés, 4 exempts · places tirées jusqu’à la 8e')).toBeVisible();
  await expect(onglets(page)).toHaveText(['Tableau principal6/12', 'Places 5 à 80/4']);
  await expect(onglets(page).first()).toHaveAttribute('aria-selected', 'true');
  await onglets(page).last().click();
  await expect(onglets(page).last()).toHaveAttribute('aria-selected', 'true');

  // CA-2 : ses tours, et l'arbre avec les perdantes encore inconnues.
  const tours = page.getByRole('group', { name: 'Tours des places 5 à 8' }).getByRole('button');
  await expect(tours).toHaveText(['Places 5 à 80/2', 'Places 5 et 6', 'Places 7 et 8']);
  await expect(page.getByRole('heading', { name: 'Places 5 à 8 : perdants des quarts de finale' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Perdant du quart 3 contre Perdant du quart 4/ })).toBeVisible();

  // CA-4 : la carte du premier match, en 10 touches ; la saisie règle le match.
  await expect(carte(page).getByRole('heading', { name: 'Places 5 à 8 · match 1' })).toBeVisible();
  await expect(carte(page)).toContainText(nom(8));
  await expect(carte(page)).toContainText(nom(5));
  await saisirScoreTableau(page, 10, 6, 10);
  await expect(onglets(page).last()).toHaveText('Places 5 à 81/4');
  await expect(tours.first()).toHaveText('Places 5 à 81/2');

  if (info.project.name === 'pc') {
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: 'test-results/tableau-planche-59.png', fullPage: true });
  }
});

test('US-188 CA-3, CA-5 et CA-6 : la 3e place reste au tableau principal ; le classement final aux places tirées', async ({
  page,
}) => {
  test.setTimeout(150_000);
  await seConnecter(page);
  const { propositions, nom, q } = epreuve(4);
  const score = (match: string, a: number, b: number): Proposition => ({
    type: 'ScoreTableauSaisi',
    donnees: { match, tireurA: q[a - 1]!, tireurB: q[b - 1]!, touchesA: 10, touchesB: 4 },
  });
  // Demies 1-4, 2-3 ; finale 1-2 ; 3e place 3-4 ; places 5 à 8 : 5 bat 8, 6 bat 7, 5 bat 6, 7 bat 8.
  await importerEpreuve(page, [
    ...propositions,
    { type: 'ScoreTableauSaisi', donnees: { match: '4-1', tireurA: q[0]!, tireurB: q[3]!, touchesA: 15, touchesB: 9 } },
    { type: 'ScoreTableauSaisi', donnees: { match: '4-2', tireurA: q[1]!, tireurB: q[2]!, touchesA: 15, touchesB: 9 } },
    score('3e', 3, 4),
    score('p5-4-1', 5, 8),
    score('p5-4-2', 6, 7),
    score('p7-2-1', 7, 8),
  ]);
  await ouvrirTableau(page);

  // CA-3 : la pilule « 3e place » du tableau principal.
  const pilules = page.getByRole('group', { name: 'Tours du tableau' }).getByRole('button');
  await expect(pilules.filter({ hasText: /^3e place/ })).toHaveText('3e placeterminé');

  // CA-6 : il reste la finale et la 5e place : pas de « Terminer l'épreuve ».
  await expect(page.getByRole('button', { name: 'Terminer l’épreuve' })).toHaveCount(0);

  // CA-5 : le classement final provisoire ; la 7e place vient de son match.
  await pilules.last().click();
  const lignes = page.locator('table tbody tr');
  const septieme = lignes.filter({ hasText: nom(7) });
  await expect(septieme.locator('td').first()).toHaveText('7');
  await expect(septieme).toContainText('Places 7 et 8');
});
