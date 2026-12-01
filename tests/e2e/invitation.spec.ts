// US-196 : lien d'invitation du club, sur la page « Comptes » (planche 64, panneau A). Les réponses de
// /acces/invitation sont simulées, comme celles de /comptes (comptes.spec.ts) ; la chaîne réelle (tirage, régénération,
// désactivation, droits) est couverte par serveur/src/acces.test.ts.
import { expect, test, type Page } from '@playwright/test';
import { ouvrirPageComptes } from './compte';
import { connecterSimule, JETON_INVITATION, simuler } from './simulation';

const NOUVEAU = 'Zz9x'.repeat(10) + 'ZzA';

async function ouvrirComptes(page: Page) {
  await simuler(page, '/comptes', 200, { ok: true, comptes: [] }, 'GET');
  await connecterSimule(page, 'administrateur');
  await ouvrirPageComptes(page);
  await expect(page).toHaveURL(/\/comptes$/);
}

const bloc = (page: Page) => page.getByRole('group', { name: 'Ou partagez le lien d’invitation' });
const champ = (page: Page) => bloc(page).getByRole('textbox', { name: 'Lien d’invitation' });

test('US-196 CA-1 / CA-2 / CA-6 : le lien du club, sous « Nouveau compte », se copie', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await ouvrirComptes(page);
  const carte = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Nouveau compte' }) });
  await expect(carte.getByRole('group', { name: 'Ou partagez le lien d’invitation' })).toBeVisible();
  const attendu = `${new URL(page.url()).origin}/acces#${JETON_INVITATION}`;
  await expect(champ(page)).toHaveValue(attendu);
  await expect(bloc(page).getByRole('button', { name: 'Autres actions pour le lien d’invitation' })).toBeVisible();

  await bloc(page).getByRole('button', { name: 'Copier le lien' }).click();
  await expect(bloc(page).getByRole('button', { name: 'Lien copié' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(attendu);
});

test('US-196 CA-3 : « Régénérer le lien » remplace le lien', async ({ page }) => {
  await ouvrirComptes(page);
  await expect(champ(page)).toHaveValue(new RegExp(`#${JETON_INVITATION}$`));
  let regenere = false;
  await simuler(page, '/acces/invitation', 200, { ok: true, jeton: NOUVEAU }, 'POST', () => (regenere = true));
  await bloc(page).getByRole('button', { name: 'Autres actions pour le lien d’invitation' }).click();
  await page.getByRole('menuitem', { name: 'Régénérer le lien' }).click();
  await expect(champ(page)).toHaveValue(new RegExp(`#${NOUVEAU}$`));
  expect(regenere).toBe(true);
});

test('US-196 CA-4 : « Désactiver le lien », puis « Créer un lien d’invitation »', async ({ page }) => {
  await ouvrirComptes(page);
  await simuler(page, '/acces/invitation', 200, { ok: true, jeton: null }, 'DELETE');
  await bloc(page).getByRole('button', { name: 'Autres actions pour le lien d’invitation' }).click();
  await page.getByRole('menuitem', { name: 'Désactiver le lien' }).click();
  await expect(bloc(page)).toContainText('Aucun lien d’invitation actif.');
  await expect(champ(page)).toHaveCount(0);

  await simuler(page, '/acces/invitation', 200, { ok: true, jeton: NOUVEAU }, 'POST');
  await bloc(page).getByRole('button', { name: 'Créer un lien d’invitation' }).click();
  await expect(champ(page)).toHaveValue(new RegExp(`#${NOUVEAU}$`));
});

test('US-196 CA-5 : un refus du serveur s’affiche dans le bloc', async ({ page }) => {
  await simuler(page, '/comptes', 200, { ok: true, comptes: [] }, 'GET');
  await connecterSimule(page, 'administrateur');
  await simuler(page, '/acces/invitation', 403, { ok: false, erreur: 'ACCES_REFUSE' }, 'GET');
  await ouvrirPageComptes(page);
  await expect(bloc(page).getByRole('alert')).toHaveText('Réservé aux administrateurs');
});
