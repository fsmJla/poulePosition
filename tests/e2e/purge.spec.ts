// US-203 : annonce de la purge à un an sur l'accueil (planche 65, panneau A). Les listes du club sont simulées : une
// manifestation dont la date de purge tombe dans 10 jours, une autre dans un an (pas annoncée). La purge réelle est
// couverte par serveur/src/purge.test.ts.
import { expect, test, type Page, type Route } from '@playwright/test';
import { seConnecter } from './compte';
import { connecterSimule } from './simulation';

const jourIso = (date: Date) => date.toLocaleDateString('sv-SE');
const jourFr = (iso: string) => iso.split('-').reverse().join('/');

/** Fin de la manifestation : il y a un an moins 10 jours ; elle sera purgée dans 10 jours. */
function finProche(): string {
  const date = new Date();
  date.setFullYear(date.getFullYear() - 1);
  date.setDate(date.getDate() + 10);
  return jourIso(date);
}

const manifestation = (id: string, nom: string, fin: string) => ({
  id,
  nom,
  debut: fin,
  fin,
  lieu: null,
  commentaire: null,
  version: 1,
  modifieeLe: 1_700_000_000_000,
  modifieePar: 'Admin',
});

const ANCIENNE = manifestation('m-ancienne', 'Challenge Lambart', finProche());
const RECENTE = manifestation('m-recente', 'Grand Week-end', jourIso(new Date()));
const COMPETITION = {
  id: 'c-ancienne',
  manifestationId: 'm-ancienne',
  nom: 'Épée',
  arme: 'epee',
  commentaire: null,
  version: 1,
  modifieeLe: 1_700_000_000_000,
  modifieePar: 'Admin',
};

/** Listes du club simulées ; `purgee` retire l'ancienne manifestation (après « Purger maintenant »). */
async function simulerClub(page: Page, enCours = false) {
  const etat = { purgee: false, suppressions: [] as string[] };
  const repondre = (corps: () => object) => async (route: Route) => {
    if (route.request().resourceType() !== 'fetch') return route.continue();
    const origine = (await route.request().headerValue('origin')) ?? '*';
    const cors = {
      'Access-Control-Allow-Origin': origine,
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE',
    };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (route.request().method() === 'DELETE') {
      etat.suppressions.push(new URL(route.request().url()).pathname);
      if (enCours) {
        const refus = { ok: false, erreur: 'EPREUVE_EN_COURS', enCours: ['M13'] };
        return route.fulfill({ status: 409, headers: cors, json: refus });
      }
      etat.purgee = true;
      return route.fulfill({ headers: cors, json: { ok: true, termine: true, supprimees: 0, restantes: 0 } });
    }
    return route.fulfill({ headers: cors, json: corps() });
  };
  await page.route(
    '**/epreuves',
    repondre(() => ({ ok: true, epreuves: [], supprimees: [] })),
  );
  await page.route(
    '**/manifestations',
    repondre(() => ({ ok: true, manifestations: etat.purgee ? [RECENTE] : [ANCIENNE, RECENTE] })),
  );
  await page.route(
    '**/competitions',
    repondre(() => ({ ok: true, competitions: etat.purgee ? [] : [COMPETITION] })),
  );
  await page.route(
    '**/manifestations/m-ancienne?contenu=1',
    repondre(() => ({ ok: true })),
  );
  return etat;
}

const bandeau = (page: Page) => page.getByRole('region', { name: 'Compétitions bientôt purgées' });

test('US-203 CA-1 / CA-2 / CA-3 : le bandeau annonce la purge, son détail ouvre l’élément, l’administrateur purge', async ({
  page,
}) => {
  await seConnecter(page);
  const etat = await simulerClub(page);
  await page.goto('/organisateur');
  await expect(bandeau(page)).toContainText('1 compétition sera purgée d’ici 30 jours.', { timeout: 20_000 });
  await expect(bandeau(page).getByRole('table')).toHaveCount(0);

  await bandeau(page).getByRole('button', { name: 'Voir' }).click();
  const ligne = bandeau(page).getByRole('row', { name: /Challenge Lambart/ });
  await expect(ligne).toContainText('manifestation, 1 compétition, aucune épreuve');
  const fin = ANCIENNE.fin;
  const purge = new Date(`${fin}T12:00:00Z`);
  purge.setUTCFullYear(purge.getUTCFullYear() + 1);
  await expect(ligne).toContainText(jourFr(fin));
  await expect(ligne).toContainText(jourFr(purge.toISOString().slice(0, 10)));
  // La manifestation récente n'est pas annoncée.
  await expect(bandeau(page).getByRole('row', { name: /Grand Week-end/ })).toHaveCount(0);
  await expect(ligne.getByRole('link', { name: 'Ouvrir Challenge Lambart pour exporter' })).toHaveAttribute(
    'href',
    '/manifestations/m-ancienne',
  );

  await bandeau(page).getByRole('button', { name: 'Purger maintenant' }).click();
  await expect(bandeau(page)).toContainText('Effacer définitivement cette compétition et son contenu ?');
  await bandeau(page).getByRole('button', { name: 'Purger', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Élément purgé.' })).toBeVisible();
  await expect(bandeau(page)).toHaveCount(0);
  expect(etat.suppressions).toEqual(['/manifestations/m-ancienne']);
});

test('US-203 CA-3 : un organisateur voit le bandeau sans « Purger maintenant »', async ({ page }) => {
  await simulerClub(page);
  await connecterSimule(page, 'organisateur');
  await bandeau(page).getByRole('button', { name: 'Voir' }).click();
  await expect(bandeau(page).getByRole('row', { name: /Challenge Lambart/ })).toBeVisible();
  await expect(bandeau(page).getByRole('button', { name: 'Purger maintenant' })).toHaveCount(0);
});

test('US-203 hors ligne : le bandeau reste, « Purger maintenant » est grisé', async ({ page, context }) => {
  await seConnecter(page);
  await simulerClub(page);
  await page.goto('/organisateur');
  await bandeau(page).getByRole('button', { name: 'Voir' }).click({ timeout: 20_000 });
  await context.setOffline(true);
  await expect(bandeau(page).getByRole('button', { name: 'Purger maintenant' })).toBeDisabled();
  await expect(bandeau(page)).toContainText('Nécessite une connexion internet');
  await context.setOffline(false);
});

test('US-203 CA-4 : une épreuve en cours bloque la purge immédiate, le message le dit', async ({ page }) => {
  await seConnecter(page);
  await simulerClub(page, true);
  await page.goto('/organisateur');
  await bandeau(page).getByRole('button', { name: 'Voir' }).click({ timeout: 20_000 });
  await bandeau(page).getByRole('button', { name: 'Purger maintenant' }).click();
  await bandeau(page).getByRole('button', { name: 'Purger', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Purge incomplète' })).toContainText(
    'Une épreuve en cours bloque la purge immédiate',
  );
  await expect(bandeau(page)).toBeVisible();
});
