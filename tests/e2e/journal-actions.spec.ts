// US-206 : journal des actions dans la page « Comptes » (planche 65, panneau B). Le premier test lit le vrai journal du
// serveur local ; les suivants simulent ses pages (50 lignes, puis la suite) et un journal vide.
import { expect, test, type Page, type Route } from '@playwright/test';
import { ouvrirPageComptes, seConnecter } from './compte';
import { connecterSimule, simuler } from './simulation';

const carte = (page: Page) => page.getByRole('region', { name: 'Journal des actions' });

/** Pages du journal simulées : 50 lignes (ids 100 à 51), puis 3 (ids 50 à 48). */
async function simulerJournal(page: Page, vide = false) {
  await simuler(page, '/comptes', 200, { ok: true, comptes: [] }, 'GET');
  const ligne = (id: number) => ({
    id,
    date: Date.UTC(2026, 11, 2, 9, 0) - id * 60_000,
    auteur: id === 49 ? null : 'Julien L',
    action: id === 49 ? 'purgeCompetition' : id === 48 ? 'connexion' : 'compteDesactive',
    cible: id === 49 ? 'Challenge Orpi' : id === 48 ? null : `Compte ${id}`,
  });
  await page.route(/\/journal(\?.*)?$/, async (route: Route) => {
    const origine = (await route.request().headerValue('origin')) ?? '*';
    const cors = {
      'Access-Control-Allow-Origin': origine,
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const avant = new URL(route.request().url()).searchParams.get('avant');
    const ids = vide ? [] : avant ? [50, 49, 48] : Array.from({ length: 50 }, (_, i) => 100 - i);
    return route.fulfill({ headers: cors, json: { ok: true, lignes: ids.map(ligne), suite: !vide && !avant } });
  });
}

test('US-206 CA-1 : le vrai journal montre la connexion de l’administrateur', async ({ page }) => {
  test.skip(Boolean(process.env.BASE_URL), 'Nécessite le compte administrateur du serveur local');
  await seConnecter(page);
  await ouvrirPageComptes(page);
  await expect(carte(page).getByRole('row').filter({ hasText: 'Connexion' }).first()).toBeVisible({ timeout: 20_000 });
});

test('US-206 CA-1 / CA-2 / CA-4 : 50 lignes, puis « Afficher plus » ajoute la suite et disparaît', async ({ page }) => {
  await connecterSimule(page, 'administrateur');
  await simulerJournal(page);
  await ouvrirPageComptes(page);
  await expect(carte(page)).toContainText('Qui a fait quoi sur le club. Chaque action est gardée un an.');
  const lignes = carte(page).locator('tbody tr');
  await expect(lignes).toHaveCount(50);
  await expect(lignes.first()).toContainText('Julien L');
  await expect(lignes.first().locator('strong')).toHaveText('Compte désactivé');
  await expect(lignes.first()).toContainText(': Compte 100');

  await carte(page).getByRole('button', { name: 'Afficher plus' }).click();
  await expect(lignes).toHaveCount(53);
  await expect(lignes.nth(51)).toContainText('Purge automatique');
  await expect(lignes.nth(51)).toContainText('Compétition purgée : Challenge Orpi');
  await expect(lignes.nth(52).locator('td').last()).toHaveText('Connexion');
  await expect(carte(page).getByRole('button', { name: 'Afficher plus' })).toHaveCount(0);
});

test('US-206 CA-3 : un journal vide le dit', async ({ page }) => {
  await connecterSimule(page, 'administrateur');
  await simulerJournal(page, true);
  await ouvrirPageComptes(page);
  await expect(carte(page)).toContainText('Aucune action enregistrée.');
});

/** US-207 : journal simulé qui note les paramètres reçus ; il renvoie une ligne de purge si la purge est filtrée. */
async function simulerJournalFiltre(page: Page, requetes: URLSearchParams[]) {
  await simuler(page, '/comptes', 200, { ok: true, comptes: [] }, 'GET');
  await page.route(/\/journal(\?.*)?$/, async (route: Route) => {
    const origine = (await route.request().headerValue('origin')) ?? '*';
    const cors = {
      'Access-Control-Allow-Origin': origine,
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const parametres = new URL(route.request().url()).searchParams;
    requetes.push(parametres);
    const purge = { id: 2, date: Date.UTC(2026, 11, 2, 9), auteur: null, action: 'purgeCompte', cible: 'Hugo B' };
    const connexion = { id: 1, date: Date.UTC(2026, 11, 1, 9), auteur: 'Julien L', action: 'connexion', cible: null };
    const lignes = parametres.has('du') ? [] : parametres.get('automatique') === '1' ? [purge] : [purge, connexion];
    return route.fulfill({
      headers: cors,
      json: { ok: true, lignes, suite: false, auteurs: ['Camille M', 'Julien L'] },
    });
  });
}

test('US-207 CA-1 à CA-5 : filtrer par auteur, famille et période, puis effacer les filtres', async ({ page }) => {
  const requetes: URLSearchParams[] = [];
  await connecterSimule(page, 'administrateur');
  await simulerJournalFiltre(page, requetes);
  await ouvrirPageComptes(page);
  const lignes = carte(page).locator('tbody tr');
  await expect(lignes).toHaveCount(2);
  await expect(carte(page).getByRole('button', { name: 'Effacer les filtres' })).toHaveCount(0);

  // CA-1 : « Par » liste les auteurs du journal et la purge automatique.
  const par = carte(page).getByLabel('Par', { exact: true });
  await expect(par.locator('option')).toHaveText(['Tous', 'Camille M', 'Julien L', 'Purge automatique']);
  await par.selectOption({ label: 'Purge automatique' });
  await expect(lignes).toHaveCount(1);
  await expect(lignes.first()).toContainText('Compte purgé : Hugo B');
  expect(requetes.at(-1)?.get('automatique')).toBe('1');
  await par.selectOption({ label: 'Julien L' });
  await expect.poll(() => requetes.at(-1)?.get('par')).toBe('Julien L');

  // CA-2 : « Action » par famille.
  await carte(page).getByLabel('Action', { exact: true }).selectOption({ label: 'Comptes' });
  await expect.poll(() => requetes.at(-1)?.get('famille')).toBe('comptes');
  expect(requetes.at(-1)?.get('par')).toBe('Julien L');

  // CA-3 / CA-5 : la période, « Au » compris ; aucun résultat le dit.
  await carte(page).getByLabel('Du', { exact: true }).fill('2026-11-01');
  await carte(page).getByLabel('Au', { exact: true }).fill('2026-11-30');
  await expect.poll(() => requetes.at(-1)?.has('au')).toBe(true);
  const derniere = requetes.at(-1) as URLSearchParams;
  expect(Number(derniere.get('du'))).toBe(new Date(2026, 10, 1).getTime());
  expect(Number(derniere.get('au'))).toBe(new Date(2026, 11, 1).getTime());
  await expect(carte(page)).toContainText('Aucune action ne correspond à ces filtres.');

  // CA-4 : effacer les filtres revient au journal complet.
  await carte(page).getByRole('button', { name: 'Effacer les filtres' }).click();
  await expect(lignes).toHaveCount(2);
  expect([...(requetes.at(-1)?.keys() ?? [])]).toEqual([]);
  await expect(carte(page).getByLabel('Par', { exact: true })).toHaveValue('');
  await expect(carte(page).getByRole('button', { name: 'Effacer les filtres' })).toHaveCount(0);
});
