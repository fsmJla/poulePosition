// US-199 : accepter ou refuser une demande d'accès, sur la page « Comptes » (planche 64, panneau A). Les réponses de
// /acces/demandes sont simulées, comme celles de /comptes ; la chaîne réelle (création du compte, lien de 7 jours,
// e-mails, demande déjà traitée, droits) est couverte par serveur/src/acces.test.ts.
import { expect, test, type Page } from '@playwright/test';
import { ouvrirPageComptes } from './compte';
import { connecterSimule, simuler } from './simulation';

const CAMILLE = {
  id: 'd1',
  nom: 'Camille Martin',
  email: 'camille.martin@gmail.com',
  demandeeLe: Date.UTC(2026, 11, 1, 17, 42),
};
const HUGO = { id: 'd2', nom: 'Hugo Bernard', email: 'hugo.b@outlook.fr', demandeeLe: Date.UTC(2026, 10, 30, 20, 5) };
const ADMIN = {
  id: 'c1',
  email: 'admin@club.fr',
  nom: 'Alice Martin',
  role: 'administrateur',
  actif: true,
  temporaire: false,
  derniereConnexion: Date.UTC(2026, 9, 20, 18, 30),
};

async function ouvrirComptes(page: Page, demandes = [CAMILLE, HUGO]) {
  await simuler(page, '/comptes', 200, { ok: true, comptes: [ADMIN] }, 'GET');
  await connecterSimule(page, 'administrateur');
  await simuler(page, '/acces/demandes', 200, { ok: true, demandes }, 'GET');
  await ouvrirPageComptes(page);
  await expect(page).toHaveURL(/\/comptes$/);
}

const carte = (page: Page) => page.getByRole('region', { name: /Demandes d’accès/ });
const ligne = (page: Page, nom: string) => carte(page).getByRole('row').filter({ hasText: nom });

test('US-199 CA-1 / CA-6 : la carte des demandes est au-dessus de « Nouveau compte », une ligne par demande', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await ouvrirComptes(page);
  await expect(carte(page).getByRole('heading', { level: 2 })).toContainText('Demandes d’accès');
  await expect(carte(page).getByLabel('2 demandes en attente')).toHaveText('2');
  await expect(carte(page)).toContainText('Elles n’ont accès à rien tant que vous ne leur donnez pas de rôle.');
  await expect(ligne(page, 'Camille Martin')).toContainText('camille.martin@gmail.com');
  await expect(ligne(page, 'Camille Martin')).toContainText('01/12/2026');
  await expect(ligne(page, 'Camille Martin').getByRole('combobox', { name: 'Rôle de Camille Martin' })).toHaveValue(
    'organisateur',
  );
  await expect(ligne(page, 'Camille Martin').getByRole('button', { name: 'Accepter' })).toBeVisible();
  const refus = ligne(page, 'Camille Martin').getByRole('button', { name: 'Refuser la demande de Camille Martin' });
  await expect(refus).toHaveAttribute('title', 'Refuser la demande');
  // Planche 64 : la carte des demandes vient avant « Nouveau compte », et les demandes ne sont pas des comptes.
  const titres = await page.getByRole('heading', { level: 2 }).allInnerTexts();
  expect(titres.findIndex((t) => t.startsWith('Demandes d’accès'))).toBeLessThan(titres.indexOf('Nouveau compte'));
  const listeComptes = page.locator('section').filter({ hasText: 'alice' }).last();
  await expect(listeComptes).not.toContainText('Camille Martin');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1280);
});

test('US-199 CA-1 : sans demande en attente, la carte n’apparaît pas', async ({ page }) => {
  await ouvrirComptes(page, []);
  await expect(page.getByRole('heading', { name: 'Nouveau compte' })).toBeVisible();
  await expect(carte(page)).toHaveCount(0);
});

test('US-199 CA-2 : accepter avec un rôle crée le compte, qui rejoint la liste', async ({ page }) => {
  await ouvrirComptes(page);
  let envoye: unknown = null;
  const compte = {
    ...ADMIN,
    id: 'c9',
    email: CAMILLE.email,
    nom: CAMILLE.nom,
    temporaire: true,
    derniereConnexion: null,
  };
  await simuler(page, '/acces/demandes/d1/acceptation', 201, { ok: true, compte }, 'POST', (corps) => (envoye = corps));
  await ligne(page, 'Camille Martin').getByRole('combobox').selectOption('administrateur');
  await ligne(page, 'Camille Martin').getByRole('button', { name: 'Accepter' }).click();
  await expect(carte(page).getByRole('status')).toContainText('Camille Martin a désormais un compte');
  await expect(ligne(page, 'Camille Martin')).toHaveCount(0);
  await expect(carte(page).getByLabel('1 demande en attente')).toHaveText('1');
  expect(envoye).toEqual({ role: 'administrateur' });
  const nouveau = page.getByRole('row').filter({ hasText: 'camille.martin@gmail.com' });
  await expect(nouveau).toContainText('Administrateur');
  await expect(nouveau).toContainText('mot de passe temporaire');
  await expect(nouveau).toContainText('Jamais');
});

test('US-199 CA-3 : refuser se confirme dans la ligne, puis la demande disparaît', async ({ page }) => {
  await ouvrirComptes(page);
  let refusee = false;
  await simuler(page, '/acces/demandes/d2', 200, { ok: true }, 'DELETE', () => (refusee = true));
  await ligne(page, 'Hugo Bernard').getByRole('button', { name: 'Refuser la demande de Hugo Bernard' }).click();
  expect(refusee).toBe(false);
  await ligne(page, 'Hugo Bernard').getByRole('button', { name: 'Annuler' }).click();
  await ligne(page, 'Hugo Bernard').getByRole('button', { name: 'Refuser la demande de Hugo Bernard' }).click();
  await ligne(page, 'Hugo Bernard').getByRole('button', { name: 'Confirmer le refus' }).click();
  await expect(ligne(page, 'Hugo Bernard')).toHaveCount(0);
  expect(refusee).toBe(true);
});

test('US-199 CA-4 : une demande déjà traitée affiche le message et la carte se met à jour', async ({ page }) => {
  await ouvrirComptes(page);
  // La carte doit avoir lu la première liste avant que la simulation suivante ne la remplace.
  await expect(ligne(page, 'Camille Martin')).toBeVisible();
  await simuler(page, '/acces/demandes/d1/acceptation', 404, { ok: false, erreur: 'DEMANDE_TRAITEE' });
  await simuler(page, '/acces/demandes', 200, { ok: true, demandes: [HUGO] }, 'GET');
  await ligne(page, 'Camille Martin').getByRole('button', { name: 'Accepter' }).click();
  await expect(carte(page).getByRole('alert')).toHaveText('Cette demande a déjà été traitée');
  await expect(ligne(page, 'Camille Martin')).toHaveCount(0);
  await expect(ligne(page, 'Hugo Bernard')).toBeVisible();
});
