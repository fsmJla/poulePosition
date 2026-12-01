// Formule d'une épreuve (US-028) : valeurs par défaut, réglage des touches et du match pour la 3e place, historique
// des changements, lecture seule hors du PC pilote, réglage hors ligne.
import { expect, test, type Page } from '@playwright/test';
import { seConnecter } from './compte';

/** Nom unique, pour reconnaître l’épreuve de ce test parmi celles du club. */
// US-061 : sous 40 rem, la page d'une épreuve a une barre d'onglets en bas (smartphone-organisateur.spec.ts) ; ce fichier
// teste les réglages depuis la navigation latérale.
test.use({ viewport: { width: 1100, height: 900 } });

const nomUnique = () => `E2E ${crypto.randomUUID().slice(0, 8)}`;

const MOTIF_PAGE_EPREUVE = /\/epreuves\/[0-9a-f-]{36}$/;

/** Crée une épreuve par le formulaire et attend que le serveur l'ait reçue. */
async function creerEpreuve(page: Page, nom: string) {
  // US-045 : toute épreuve est dans une compétition ; ici, une compétition seule créée avec elle (même nom).
  await page.goto('/epreuves/nouvelle?seule');
  await page.getByLabel('Nom de la compétition et de son épreuve').fill(nom);
  await page.getByLabel('Arme').selectOption('sabre');
  await page.getByLabel('Lieu').fill('Salle Bellegrave');
  await page.getByRole('button', { name: 'Créer l’épreuve' }).click();
  await expect(page).toHaveURL(MOTIF_PAGE_EPREUVE);
  // La page n'affiche le compte des envois en attente qu'une fois chargée : attendre le pilote évite un faux « zéro ».
  await expect(page.getByText('Ce PC est le pilote', { exact: true })).toBeVisible();
  await expect(page.getByText(/en attente d’envoi/)).toHaveCount(0, { timeout: 20_000 });
}

const ouvrirFormule = async (page: Page) => {
  await page.getByRole('link', { name: 'Formule', exact: true }).click();
  await expect(page).toHaveURL(/\/epreuves\/[0-9a-f-]{36}\/formule$/);
  await expect(page.getByRole('heading', { level: 2, name: 'Formule de l’épreuve' })).toBeVisible();
};

const enregistrer = (page: Page) => page.getByRole('button', { name: 'Enregistrer la formule' }).click();
/** US-186 : une option de « Places tirées » (« Jusqu’à la 4e » est le match pour la 3e place). */
const places = (page: Page, nom: string) => page.getByRole('radio', { name: new RegExp('^' + nom) });

test('US-028 CA-1 : une nouvelle épreuve a la formule par défaut', async ({ page }) => {
  await seConnecter(page);
  await creerEpreuve(page, nomUnique());

  await expect(page.getByText('Poules en 5 touches, sans élimination · Tableau en 15 touches')).toBeVisible();
  await ouvrirFormule(page);
  await expect(page.getByLabel('Touches en poules')).toHaveValue('5');
  await expect(page.getByLabel('Touches au tableau')).toHaveValue('15');
  // US-186 CA-3 et CA-6 : « Aucune » place tirée par défaut ; plus de case « Match pour la 3e place ».
  await expect(places(page, 'Aucune')).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Match pour la 3e place' })).toHaveCount(0);
  await expect(page.getByText('D’autres formules seront proposées plus tard.')).toBeVisible();
});

test('US-028 CA-2 et CA-6 : régler les touches et la 3e place met la formule à jour, avec son historique', async ({
  page,
}) => {
  await seConnecter(page);
  await creerEpreuve(page, nomUnique());
  await ouvrirFormule(page);
  await expect(page.getByText('Aucun changement de formule')).toBeVisible();

  await page.getByLabel('Touches au tableau').selectOption('10');
  await enregistrer(page);
  await expect(page.getByText('Poules en 5 touches, sans élimination · Tableau en 10 touches')).toBeVisible();

  await page.getByLabel('Touches en poules').fill('4');
  await places(page, 'Jusqu’à la 4e').check();
  await enregistrer(page);
  await expect(
    page.getByText('Poules en 4 touches, sans élimination · Tableau en 10 touches · Match pour la 3e place'),
  ).toBeVisible();

  const historique = page.locator('section ol li');
  await expect(historique).toHaveCount(2);
  await expect(historique.first()).toContainText('Tableau en 10 touches');
  await expect(historique.last()).toContainText('Poules en 4 touches · Places tirées jusqu’à la 4e');
  await expect(page.getByText(/en attente d’envoi/)).toHaveCount(0, { timeout: 20_000 });

  // La formule survit au rechargement : elle vient du journal.
  await page.reload();
  await expect(page.getByLabel('Touches en poules')).toHaveValue('4');
  await expect(places(page, 'Jusqu’à la 4e')).toBeChecked();
});

test('US-028 CA-2 : des touches hors bornes sont refusées', async ({ page }) => {
  await seConnecter(page);
  await creerEpreuve(page, nomUnique());
  await ouvrirFormule(page);

  await page.getByLabel('Touches en poules').fill('12');
  await enregistrer(page);
  await expect(page.getByText('Les poules se jouent en 3 à 10 touches')).toBeVisible();
  await expect(page.getByText('Aucun changement de formule')).toBeVisible();
});

test('US-028 : un autre PC voit la formule en lecture seule', async ({ page, browser, baseURL }) => {
  await seConnecter(page);
  await creerEpreuve(page, nomUnique());
  const adresse = new URL(page.url()).pathname;

  const autrePc = await browser.newContext({ baseURL });
  try {
    const autre = await autrePc.newPage();
    await seConnecter(autre);
    await autre.goto(`${adresse}/formule`);
    await expect(autre.getByText('Lecture seule : cette épreuve est pilotée par un autre PC')).toBeVisible({
      timeout: 20_000,
    });
    await expect(autre.getByLabel('Touches en poules')).toBeDisabled();
    await expect(places(autre, 'Jusqu’à la 4e')).toBeDisabled();
    await expect(autre.getByRole('button', { name: 'Enregistrer la formule' })).toHaveCount(0);
  } finally {
    await autrePc.close();
  }
});

test('US-028 hors ligne : régler la formule réseau coupé, puis l’envoyer au retour du réseau', async ({
  page,
  context,
}) => {
  await seConnecter(page);
  await creerEpreuve(page, nomUnique());

  await context.setOffline(true);
  await ouvrirFormule(page);
  await places(page, 'Jusqu’à la 4e').check();
  await enregistrer(page);

  await expect(
    page.getByText('Poules en 5 touches, sans élimination · Tableau en 15 touches · Match pour la 3e place'),
  ).toBeVisible();
  await expect(page.getByText('1 modification en attente d’envoi')).toBeVisible();

  await context.setOffline(false);
  await expect(page.getByText(/en attente d’envoi/)).toHaveCount(0, { timeout: 20_000 });
});

test('US-161 CA-1 et CA-2 : les temps de match par défaut, puis réglés, avec l’historique ; hors bornes refusés', async ({
  page,
}) => {
  await seConnecter(page);
  await creerEpreuve(page, nomUnique());
  await ouvrirFormule(page);

  // CA-1 : les temps du règlement FIE ; les périodes suivent les touches du tableau.
  await expect(page.getByLabel('Durée d’un match de poule')).toHaveValue('3');
  await expect(page.getByLabel('Durée d’une période au tableau')).toHaveValue('3');
  await expect(page.getByLabel('Nombre de périodes au tableau')).toHaveValue('');
  await expect(page.getByRole('option', { name: 'Selon les touches (3)' })).toBeAttached();
  await page.getByLabel('Touches au tableau').selectOption('10');
  await expect(page.getByRole('option', { name: 'Selon les touches (2)' })).toBeAttached();
  await expect(page.getByLabel('Repos entre les périodes')).toHaveValue('1');

  // CA-2 : hors bornes, refusé sous les temps.
  await page.getByLabel('Durée d’un match de poule').fill('12');
  await enregistrer(page);
  await expect(page.getByText('Les durées vont de 1 à 9 min')).toBeVisible();
  await expect(page.getByText('Aucun changement de formule')).toBeVisible();

  // CA-2 : réglés, enregistrés dans le journal et l'historique.
  await page.getByLabel('Durée d’un match de poule').fill('2');
  await page.getByLabel('Durée d’une période au tableau').fill('2');
  await page.getByLabel('Nombre de périodes au tableau').selectOption('2');
  await page.getByLabel('Repos entre les périodes').fill('0');
  await enregistrer(page);
  await expect(page.locator('section ol li').last()).toContainText(
    'Temps : poules 2 min, tableau 2 × 2 min (repos 0 min), relais 3 min',
  );
  await page.reload();
  await expect(page.getByLabel('Durée d’un match de poule')).toHaveValue('2');
  await expect(page.getByLabel('Nombre de périodes au tableau')).toHaveValue('2');
});
