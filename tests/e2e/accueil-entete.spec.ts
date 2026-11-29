// Entête allégé de l'accueil public (US-157) : sous-titre « Escrime », feuille de route en miniature, pastille
// « Se connecter » en haut à droite, à gauche du sélecteur de thème ; icône seule sur écran étroit ; hors ligne. La
// réponse `GET /public` est simulée : seule la présentation est testée ici (les données réelles : accueil-public).
import { expect, test, type Page } from '@playwright/test';
import { seConnecter } from './compte';
import { pdfValide } from './fichiers-types';

const NOM_PDF = `${'a'.repeat(64)}.pdf`;
const PUBLIC = {
  ok: true,
  manifestations: [{ id: 'm1', nom: 'Grand Week-end du SPUC', debut: '2027-03-14', fin: '2027-03-15', lieu: null }],
  competitions: [{ id: 'c1', manifestationId: 'm1', nom: 'Championnats', arme: 'sabre' }],
  epreuves: [
    {
      id: 'e1',
      nom: 'M13 Dames',
      arme: 'sabre',
      categorie: 'M13',
      sexe: 'dames',
      date: '2027-03-14',
      horaires: { appel: null, scratch: null, debutPoules: null },
      lieu: null,
      competitionId: 'c1',
    },
  ],
  fichiers: [
    {
      proprietaire: 'manifestation',
      proprietaireId: 'm1',
      sorte: 'feuilleDeRoute',
      nom: NOM_PDF,
      type: 'pdf',
      taille: 1000,
      ajouteLe: 1,
    },
  ],
};

async function accueilSimule(page: Page) {
  await page.route('**/public', (route) => route.fulfill({ json: PUBLIC }));
  const pdf = pdfValide(2);
  await page.route(`**/fichiers/${NOM_PDF}`, (route) =>
    route.fulfill({ body: pdf.buffer, contentType: 'application/pdf' }),
  );
  await page.goto('/');
  await expect(page.getByRole('article', { name: 'Grand Week-end du SPUC' })).toBeVisible({ timeout: 20_000 });
}

test('US-157 CA-1 à CA-3 : « Escrime », miniature de la feuille de route et pastille « Se connecter » en haut à droite', async ({
  page,
}, essai) => {
  test.skip(essai.project.name !== 'pc', 'Écran large : projet « pc »');
  await accueilSimule(page);
  // CA-1 : le sous-titre de l'accueil public.
  await expect(page.locator('main .sous-titre')).toHaveText('Escrime');
  await expect(page.getByText('Gestion de compétitions d’escrime')).toHaveCount(0);
  // CA-2 : la miniature (première page du PDF, à la taille de l'affiche) ouvre la feuille de route dans un nouvel onglet ; nom accessible et infobulle.
  const info = page.getByRole('link', { name: 'Feuille de route : Grand Week-end du SPUC' });
  await expect(info).toHaveAttribute('title', 'Feuille de route : Grand Week-end du SPUC');
  await expect(info).toHaveAttribute('target', '_blank');
  await expect(info).toHaveAttribute('href', new RegExp(`/fichiers/${NOM_PDF}$`));
  await expect(info.locator('canvas')).toBeVisible({ timeout: 20_000 });
  await expect(info).toHaveText('');
  const boite = (await info.locator('canvas').boundingBox())!;
  expect(Math.max(boite.width, boite.height)).toBeGreaterThan(100);
  expect(Math.max(boite.width, boite.height)).toBeLessThanOrEqual(112);
  // CA-3 : plus de lien sous le sous-titre ; la pastille est dans la barre, à gauche du thème, et mène à la connexion.
  await expect(page.locator('main').getByRole('link', { name: 'Se connecter' })).toHaveCount(0);
  const pastille = page.getByRole('link', { name: 'Se connecter' });
  await expect(pastille).toHaveText('Se connecter');
  await expect(pastille.locator('svg[data-icone="personnes"]')).toHaveCount(1);
  const theme = page.getByRole('group', { name: 'Thème' });
  const [p, t] = [(await pastille.boundingBox())!, (await theme.boundingBox())!];
  expect(p.x + p.width).toBeLessThanOrEqual(t.x);
  expect(Math.abs(p.y + p.height / 2 - (t.y + t.height / 2))).toBeLessThan(4);
  await page.screenshot({ path: 'test-results/accueil-entete.png' });
  await pastille.click();
  await expect(page).toHaveURL(/\/connexion$/);
  // La page de connexion garde son sous-titre et n'a pas de pastille.
  await expect(page.getByText('Gestion de compétitions d’escrime').first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Se connecter' })).toHaveCount(0);
});

test('US-157 CA-5 : sur écran étroit, l’icône seule, avec son nom et son infobulle', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await accueilSimule(page);
  const pastille = page.getByRole('link', { name: 'Se connecter' });
  await expect(pastille).toHaveAttribute('title', 'Se connecter');
  const boite = (await pastille.boundingBox())!;
  expect(boite.width).toBeLessThanOrEqual(46);
  expect(boite.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('US-157 CA-4 et hors ligne : connectée, la pastille mène à l’accueil de l’organisateur, aussi sans réseau', async ({
  page,
  context,
}) => {
  test.setTimeout(90_000);
  await seConnecter(page);
  await page.goto('/');
  await context.setOffline(true);
  const pastille = page.getByRole('link', { name: "Accueil de l'organisateur" });
  await expect(pastille).toBeVisible();
  await pastille.click();
  await expect(page).toHaveURL(/\/organisateur$/);
  await context.setOffline(false);
});

test('US-171 CA-1 et CA-2 : la pastille « Se connecter » sur toutes les pages publiques, sauf la connexion', async ({
  page,
}) => {
  for (const chemin of ['/direct/inconnue', '/mot-de-passe-oublie', '/reinitialisation']) {
    await page.goto(chemin);
    const pastille = page.getByRole('link', { name: 'Se connecter' });
    await expect(pastille).toBeVisible({ timeout: 20_000 });
    const [p, t] = [(await pastille.boundingBox())!, (await page.getByRole('group', { name: 'Thème' }).boundingBox())!];
    expect(p.x + p.width).toBeLessThanOrEqual(t.x);
  }
  await page.getByRole('link', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/\/connexion$/);
  await expect(page.getByRole('link', { name: 'Se connecter' })).toHaveCount(0);
});

const NOM_LOGO = `${'b'.repeat(64)}.png`;
const PNG_LOGO = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);
/** US-175 : la même page publique, avec le logo du club organisateur joint à la manifestation. */
const AVEC_LOGO = {
  ...PUBLIC,
  fichiers: [
    ...PUBLIC.fichiers,
    {
      proprietaire: 'manifestation',
      proprietaireId: 'm1',
      sorte: 'logo',
      nom: NOM_LOGO,
      type: 'png',
      taille: 70,
      ajouteLe: 1,
    },
  ],
};

test('US-175 CA-1 et CA-2 : le logo du club devant le nom de la manifestation, et dans l’en-tête du suivi en direct', async ({
  page,
}) => {
  await page.route('**/public', (route) => route.fulfill({ json: AVEC_LOGO }));
  await page.route('**/public/epreuves/e1', (route) =>
    route.fulfill({ json: { ok: true, epreuve: PUBLIC.epreuves[0] } }),
  );
  await page.route(`**/fichiers/${NOM_LOGO}`, (route) => route.fulfill({ body: PNG_LOGO, contentType: 'image/png' }));
  await page.goto('/');
  const manifestation = page.getByRole('article', { name: 'Grand Week-end du SPUC' });
  await expect(manifestation.locator('header img.logo-club')).toBeVisible({ timeout: 20_000 });
  // Le logo est devant le nom.
  const logo = (await manifestation.locator('header img.logo-club').boundingBox())!;
  const nom = (await manifestation.getByRole('heading', { name: 'Grand Week-end du SPUC' }).boundingBox())!;
  expect(logo.x + logo.width).toBeLessThanOrEqual(nom.x);
  // CA-2 : le suivi en direct de l'épreuve reprend le logo de sa manifestation.
  await page.goto('/direct/e1');
  await expect(page.getByRole('heading', { level: 2, name: 'M13 Dames' })).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.titre-epreuve img.logo-club')).toBeVisible();
});

test('US-175 CA-3 : sans logo, les pages publiques restent celles d’avant', async ({ page }) => {
  await accueilSimule(page);
  await expect(page.locator('img.logo-club')).toHaveCount(0);
});
