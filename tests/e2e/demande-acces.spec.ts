// US-197 : demander un accès par le lien d'invitation, puis confirmer son e-mail (planche 64, panneaux B, C et D).
// Les réponses du serveur sont simulées (page.route) : le lien de confirmation part par e-mail, que le test ne peut pas
// lire. La chaîne réelle (invitation, e-mails, usage unique, limites) est couverte par serveur/src/acces.test.ts.
import { expect, test, type Page } from '@playwright/test';
import { ouvrirPageComptes, seConnecter } from './compte';
import { JETON_INVITATION, simuler } from './simulation';

const JETON_CONFIRMATION = 'Cc3d'.repeat(10) + 'CcA';
const SMARTPHONE = { width: 390, height: 844 };

async function remplir(page: Page) {
  await page.getByLabel('Nom').fill(' Camille Martin ');
  await page.getByLabel('E-mail').fill('Camille.Martin@Gmail.com');
}

test('US-197 CA-1 / CA-3 / CA-8 : le lien d’invitation ouvre « Demander un accès », puis « Vérifiez votre boîte mail »', async ({
  page,
}) => {
  await page.setViewportSize(SMARTPHONE);
  let envoye: unknown = null;
  await simuler(page, '/acces/demande', 200, { ok: true }, 'POST', (corps) => (envoye = corps));
  await page.goto(`/acces#${JETON_INVITATION}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Demander un accès');
  await expect(page.getByText('Indiquez votre nom et votre e-mail.')).toBeVisible();
  const bouton = page.getByRole('button', { name: 'Recevoir le lien de confirmation' });
  await expect(bouton).toBeDisabled();
  await expect(page.getByText('Déjà un compte ?')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Se connecter' }).last()).toHaveAttribute('href', '/connexion');
  // Planche 64 : sans défilement horizontal sur un smartphone.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(SMARTPHONE.width);

  await remplir(page);
  await bouton.click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vérifiez votre boîte mail');
  await expect(page.getByRole('status')).toContainText('valable 1 heure');
  expect(envoye).toEqual({ invitation: JETON_INVITATION, nom: 'Camille Martin', email: 'camille.martin@gmail.com' });
});

test('US-197 CA-2 : un lien d’invitation invalide est signalé', async ({ page }) => {
  await page.goto('/acces');
  await expect(page.getByRole('alert')).toHaveText(
    'Ce lien d’invitation n’est plus valable : demandez-en un nouveau à un administrateur du club.',
  );
  await expect(page.getByLabel('E-mail')).toHaveCount(0);

  await simuler(page, '/acces/demande', 400, { ok: false, erreur: 'INVITATION_INVALIDE' });
  // Seul le fragment change : la page ne se recharge pas, elle relit le jeton.
  await page.goto(`/acces#${JETON_INVITATION}`);
  await remplir(page);
  await page.getByRole('button', { name: 'Recevoir le lien de confirmation' }).click();
  await expect(page.getByRole('alert')).toContainText('Ce lien d’invitation n’est plus valable');
});

test('US-197 CA-5 / CA-8 : la confirmation montre la demande, et seul le bouton confirme', async ({ page }) => {
  await page.setViewportSize(SMARTPHONE);
  let confirmee = false;
  await simuler(page, '/acces/confirmation/apercu', 200, { ok: true, nom: 'Camille Martin', email: 'c@gmail.com' });
  await simuler(page, '/acces/confirmation', 200, { ok: true }, 'POST', () => (confirmee = true));
  await page.goto(`/acces/confirmation#${JETON_CONFIRMATION}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Confirmer ma demande');
  await expect(page.getByText('Camille Martin · c@gmail.com')).toBeVisible();
  expect(confirmee).toBe(false);

  await page.getByRole('button', { name: 'Confirmer mon adresse e-mail' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Demande transmise');
  await expect(page.getByRole('status')).toContainText('choisir votre mot de passe');
  expect(confirmee).toBe(true);
  // Le jeton ne reste pas dans l'adresse.
  expect(new URL(page.url()).hash).toBe('');
});

test('US-197 CA-6 : un lien de confirmation expiré ou déjà utilisé invite à refaire une demande', async ({ page }) => {
  await simuler(page, '/acces/confirmation/apercu', 400, { ok: false, erreur: 'LIEN_INVALIDE' });
  await page.goto(`/acces/confirmation#${JETON_CONFIRMATION}`);
  await expect(page.getByRole('alert')).toHaveText(
    'Ce lien n’est plus valable : refaites une demande avec le lien d’invitation.',
  );
  await expect(page.getByRole('button', { name: 'Confirmer mon adresse e-mail' })).toHaveCount(0);
});

test('US-197 hors ligne : la demande est grisée avec « Nécessite une connexion internet »', async ({
  page,
  context,
}) => {
  await page.goto(`/acces#${JETON_INVITATION}`);
  await remplir(page);
  await context.setOffline(true);
  await expect(page.getByRole('alert')).toHaveText('Nécessite une connexion internet');
  await expect(page.getByRole('button', { name: 'Recevoir le lien de confirmation' })).toBeDisabled();
  await context.setOffline(false);
});

test('US-197 CA-1 / CA-3 : le vrai lien d’invitation, copié depuis « Comptes », permet de demander un accès', async ({
  page,
  browser,
}) => {
  // Le compte E2E de la preview est un organisateur : la page « Comptes » y est refusée.
  test.skip(Boolean(process.env.BASE_URL), 'Nécessite le compte administrateur du serveur local');
  await seConnecter(page);
  await ouvrirPageComptes(page);
  const champ = page.getByRole('textbox', { name: 'Lien d’invitation' });
  await expect(champ).toHaveValue(/\/acces#[A-Za-z0-9_-]{43}$/);
  const lien = await champ.inputValue();

  // Un visiteur sans compte, dans un autre navigateur.
  const visiteur = await (await browser.newContext()).newPage();
  await visiteur.goto(lien);
  await visiteur.getByLabel('Nom').fill('Camille Réelle');
  await visiteur.getByLabel('E-mail').fill(`camille-${Date.now()}@club.fr`);
  await visiteur.getByRole('button', { name: 'Recevoir le lien de confirmation' }).click();
  await expect(visiteur.getByRole('heading', { level: 1 })).toHaveText('Vérifiez votre boîte mail');
  await visiteur.context().close();
});
