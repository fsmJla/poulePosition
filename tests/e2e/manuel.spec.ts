// US-208 : manuel utilisateur dans l'application (planche 66, panneau A) : sommaire groupé, chapitres, fil d'Ariane,
// précédent et suivant, ancienne aide « Comment ça s'organise » devenue un chapitre, lecture hors ligne.
import { expect, test, type Page } from '@playwright/test';
import { boutonMenuCompte } from './compte';
import { connecterSimule } from './simulation';

const sommaire = (page: Page) => page.getByRole('navigation', { name: 'Sommaire du manuel' });
const fil = (page: Page) => page.getByRole('navigation', { name: 'Fil d’Ariane' });
const niveaux = async (page: Page) => (await fil(page).getByRole('listitem').allInnerTexts()).map((t) => t.trim());
const etroit = (page: Page) => (page.viewportSize()?.width ?? 1280) < 832;

/** Sur écran étroit, le sommaire est replié : on l'ouvre avant d'y choisir un chapitre. */
async function choisir(page: Page, chapitre: string) {
  if (etroit(page)) await sommaire(page).getByRole('button', { name: 'Sommaire' }).click();
  await sommaire(page).getByRole('link', { name: chapitre, exact: true }).click();
}

test('US-208 CA-1 : « Aide » ouvre le manuel sur « Premiers pas », avec le sommaire groupé', async ({ page }) => {
  await connecterSimule(page, 'organisateur');
  await page.goto('/aide');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Premiers pas');
  expect(await niveaux(page)).toEqual(['Accueil', 'Aide']);
  await expect(page.getByRole('main')).toContainText('Le PC de l’organisateur fait foi');
  if (etroit(page)) await sommaire(page).getByRole('button', { name: 'Sommaire' }).click();
  await expect(sommaire(page).getByRole('list', { name: 'Préparer' })).toBeVisible();
  await expect(sommaire(page).getByRole('link', { name: 'Premiers pas' })).toHaveAttribute('aria-current', 'page');
});

test('US-208 CA-2 : un chapitre a son adresse, son fil d’Ariane, et mène au précédent et au suivant', async ({
  page,
}) => {
  await connecterSimule(page, 'organisateur');
  await page.goto('/aide');
  await choisir(page, 'Comment ça s’organise');
  await expect(page).toHaveURL(/\/aide\/organisation$/);
  expect(await niveaux(page)).toEqual(['Accueil', 'Aide', 'Comment ça s’organise']);
  await expect(fil(page).locator('[aria-current="page"]')).toHaveText('Comment ça s’organise');
  // Sur écran étroit, choisir un chapitre referme le sommaire.
  if (etroit(page)) {
    await expect(sommaire(page).getByRole('button', { name: 'Sommaire' })).toHaveAttribute('aria-expanded', 'false');
  }

  const voisins = page.getByRole('navigation', { name: 'Chapitres voisins' });
  await voisins.getByRole('link', { name: 'Chapitre précédent : Premiers pas' }).click();
  await expect(page).toHaveURL(/\/aide\/premiers-pas$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Premiers pas');
  // Un lien interne du chapitre mène à un autre chapitre.
  await page.getByRole('article').getByRole('link', { name: 'Comment ça s’organise', exact: true }).click();
  await expect(page).toHaveURL(/\/aide\/organisation$/);
  await fil(page).getByRole('link', { name: 'Aide' }).click();
  await expect(page).toHaveURL(/\/aide$/);
});

test('US-208 CA-3 : « Comment ça s’organise » est un chapitre ; l’ancienne adresse y mène', async ({ page }) => {
  await connecterSimule(page, 'organisateur');
  await page.goto('/creer/aide');
  await expect(page).toHaveURL(/\/aide\/organisation$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Comment ça s’organise');
  await expect(page.getByRole('article')).toContainText('La manifestation');
  await expect(page.getByRole('article')).toContainText('Week-end des Championnats');
});

test('US-208 cas limite : un chapitre inconnu le dit', async ({ page }) => {
  await connecterSimule(page, 'organisateur');
  await page.goto('/aide/chapitre-inconnu');
  await expect(page.getByRole('alert')).toHaveText('Ce chapitre n’existe pas. Choisissez-en un dans le sommaire.');
  await expect(sommaire(page)).toBeVisible();
});

test('US-208 CA-4 : sur smartphone, le sommaire se replie au-dessus et la page ne défile pas en largeur', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await connecterSimule(page, 'organisateur');
  await page.goto('/aide/organisation');
  const bascule = sommaire(page).getByRole('button', { name: 'Sommaire' });
  await expect(bascule).toHaveAttribute('aria-expanded', 'false');
  await expect(sommaire(page).getByRole('link', { name: 'Premiers pas' })).toBeHidden();
  await bascule.click();
  await expect(sommaire(page).getByRole('link', { name: 'Premiers pas' })).toBeVisible();
  const largeurs = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(largeurs[0]).toBeLessThanOrEqual(largeurs[1] as number);
});

test('US-208 hors ligne : le manuel se lit sans réseau @reel', async ({ page, context }) => {
  await connecterSimule(page, 'organisateur');
  await page.goto('/aide');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Premiers pas');
  await context.setOffline(true);
  await choisir(page, 'Comment ça s’organise');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Comment ça s’organise');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Comment ça s’organise');
  // US-210 : les captures sont précachées, elles aussi.
  await choisir(page, 'Premiers pas');
  const capture = page.getByRole('img', { name: /L’accueil de l’organisateur/ });
  await expect(capture).toBeVisible();
  await expect.poll(() => capture.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await context.setOffline(false);
});

/** US-209 : « Aide » de l'entête, ou du menu de compte sur écran étroit. */
async function ouvrirAide(page: Page) {
  if (etroit(page) && (page.viewportSize()?.width ?? 1280) < 640) {
    await boutonMenuCompte(page).click();
    await page.locator('#menu-compte').getByRole('link', { name: 'Aide', exact: true }).click();
  } else {
    await page.getByRole('banner').getByRole('link', { name: 'Aide', exact: true }).click();
  }
}

test('US-209 CA-1 / CA-3 : « Aide » ouvre le chapitre de l’écran, et le retour ramène à l’écran', async ({ page }) => {
  await connecterSimule(page, 'organisateur');
  await page.goto('/creer');
  await ouvrirAide(page);
  await expect(page).toHaveURL(/\/aide\/creer-competition$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Créer une compétition');
  await page.goBack();
  await expect(page).toHaveURL(/\/creer$/);
});

test('US-209 CA-2 : depuis un écran sans chapitre dédié, « Aide » ouvre « Premiers pas »', async ({ page }) => {
  await connecterSimule(page, 'organisateur');
  await expect(page).toHaveURL(/\/organisateur$/);
  await ouvrirAide(page);
  await expect(page).toHaveURL(/\/aide\/premiers-pas$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Premiers pas');
});

test('US-217 CA-1 / CA-2 : le tutoriel du chapitre, avec son aperçu et ses sous-titres français par défaut', async ({
  page,
}) => {
  await connecterSimule(page, 'organisateur');
  await page.goto('/aide/tableau');
  const tutoriel = page.getByRole('figure').filter({ has: page.locator('video') });
  await expect(tutoriel).toContainText('Tutoriel vidéo : saisir les matchs du tableau (25 s, sous-titré)');
  const video = tutoriel.locator('video');
  await expect(video).toHaveAttribute('poster', '/manuel/captures/tableau.webp');
  await expect(video).toHaveAttribute('controls', '');
  await expect(video).not.toHaveAttribute('autoplay', /.*/);
  await expect(video.locator('source')).toHaveAttribute('src', '/manuel/videos/tableau.webm');
  const piste = video.locator('track');
  await expect(piste).toHaveAttribute('srclang', 'fr');
  await expect(piste).toHaveAttribute('default', '');
  await expect(piste).toHaveAttribute('src', '/manuel/videos/tableau.vtt');
  // Les fichiers sont servis : la vidéo et ses sous-titres.
  const [webm, vtt] = await Promise.all([
    page.request.get('/manuel/videos/tableau.webm'),
    page.request.get('/manuel/videos/tableau.vtt'),
  ]);
  expect(webm.ok()).toBe(true);
  expect(await vtt.text()).toMatch(/^WEBVTT/);
});

test('US-217 CA-3 : sans internet, un message remplace le lecteur ; le texte reste lisible @reel', async ({
  page,
  context,
}) => {
  await connecterSimule(page, 'organisateur');
  await page.goto('/aide/tableau');
  await expect(page.locator('video')).toBeVisible();
  await context.setOffline(true);
  const message = page.getByRole('note');
  await expect(message).toContainText('Tutoriel vidéo disponible avec internet.');
  await expect(message).toContainText('Le texte et les captures de ce chapitre restent lisibles hors ligne.');
  await expect(page.locator('video')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tableau');
  // Au retour du réseau, le lecteur revient.
  await context.setOffline(false);
  await expect(page.locator('video')).toBeVisible();
});
