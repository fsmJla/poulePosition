// US-200 : page publique « Confidentialité et mentions légales », liée depuis les pages publiques où l'on saisit ou
// publie des données personnelles.
import { expect, test } from '@playwright/test';
import { JETON_INVITATION } from './simulation';

const SMARTPHONE = { width: 390, height: 844 };
const LIEN = 'Confidentialité et mentions légales';

test('US-200 CA-1 / CA-2 / CA-3 : la page nomme le responsable, les données, leurs durées et les droits', async ({
  page,
}) => {
  await page.setViewportSize(SMARTPHONE);
  await page.goto('/confidentialite');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(LIEN);
  await expect(page.getByText(/^Julien Lameyre, à titre personnel/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'poule.position.escrime@gmail.com' }).first()).toHaveAttribute(
    'href',
    'mailto:poule.position.escrime@gmail.com',
  );
  // US-205 CA-6 : le journal des actions est décrit.
  for (const titre of ['Tireurs', 'Comptes des organisateurs', 'Demandes d’accès', 'Journal des actions', 'Sécurité']) {
    await expect(page.getByRole('heading', { level: 3, name: titre })).toBeVisible();
  }
  await expect(page.getByText('Un an au plus après la compétition.')).toBeVisible();
  // US-204 CA-5 : les comptes désactivés sont supprimés au bout d’un an.
  await expect(page.getByText(/un an après sa désactivation, il est supprimé/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'www.cnil.fr' })).toHaveAttribute('href', /cnil\.fr/);
  await expect(page.getByRole('heading', { level: 2, name: 'Mentions légales' })).toBeVisible();
  await expect(page.getByText(/Vercel Inc\./)).toBeVisible();
  await expect(page.getByText(/Cloudflare, Inc\./)).toBeVisible();
  // Sans défilement horizontal sur un smartphone.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(SMARTPHONE.width);
});

test('US-200 CA-4 : la connexion, la demande d’accès, l’accueil et la page des spectateurs mènent à la page', async ({
  page,
}) => {
  for (const adresse of ['/connexion', `/acces#${JETON_INVITATION}`, '/']) {
    await page.goto(adresse);
    await page.getByRole('link', { name: LIEN }).click();
    await expect(page).toHaveURL(/\/confidentialite$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(LIEN);
  }
  await page.goto('/direct/inconnue');
  await expect(page.getByRole('link', { name: LIEN })).toHaveAttribute('href', '/confidentialite');
});

test('US-200 hors ligne : la page s’ouvre sans internet', async ({ page, context }) => {
  await page.goto('/connexion');
  await context.setOffline(true);
  await page.getByRole('link', { name: LIEN }).click();
  await expect(page.getByRole('heading', { name: 'Vos droits' })).toBeVisible();
  await context.setOffline(false);
});
