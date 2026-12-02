// Captures du manuel (US-210) : un scénario par capture citée dans les chapitres (`![légende](capture:<nom>)`). Lancé
// par `npm run manuel:captures` (playwright.manuel.config.ts), sur le club de démonstration, en mode clair.
// Un seul navigateur pour tous les scénarios, dans l'ordre : il est le PC pilote des épreuves de démonstration, que
// les scénarios suivants reprennent (inscriptions, puis émargement…).
import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  capturer,
  connecter,
  creerClubDemonstration,
  fichierInscription,
  FORMATS,
  TIREUSES_DEMONSTRATION,
  type ClubDemonstration,
  type Format,
} from './demonstration';
import { importerEpreuveJouee } from './epreuve-jouee';

interface Etat {
  club: ClubDemonstration;
  /** Adresse de l'épreuve M15 Dames, une fois créée. */
  epreuve?: string;
  /** US-212 : adresse de l'épreuve « Seniors Dames », importée poules jouées et tableau entamé. */
  jouee?: string;
}

interface Scenario {
  nom: string;
  format: Format;
  /**
   * Amène la page à l'écran à capturer (l'administratrice est connectée) ; renvoie, s'il le faut, la partie de la
   * page à capturer seule.
   */
  preparer: (page: Page, etat: Etat) => Promise<Locator | void>;
}

/** Ouvre une adresse sans recharger l'application, comme un lien interne (la session reste ouverte). */
async function aller(page: Page, chemin: string) {
  const cible = chemin.startsWith('http') ? new URL(chemin).pathname : chemin;
  await page.evaluate((vers) => {
    history.pushState(null, '', vers);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, cible);
}

/** Une entrée par capture du manuel, dans l'ordre ; le nom est celui cité par les chapitres. */
const SCENARIOS: Scenario[] = [
  {
    nom: 'accueil-organisateur',
    format: 'pc',
    preparer: async (page) => {
      await aller(page, '/organisateur');
      await expect(page.getByText('Week-end des Championnats').first()).toBeVisible({ timeout: 20_000 });
    },
  },
  {
    nom: 'creer',
    format: 'pc',
    preparer: async (page) => {
      await aller(page, '/creer');
      await expect(page.getByRole('heading', { level: 1, name: 'Que voulez-vous créer ?' })).toBeVisible();
    },
  },
  {
    nom: 'grille-epreuves',
    format: 'pc',
    preparer: async (page, { club }) => {
      await aller(page, `/competitions/${club.sabreJeunes}/epreuves`);
      await expect(page.getByRole('heading', { level: 1, name: 'Ajouter des épreuves' })).toBeVisible();
      for (const epreuve of ['M15 Dames', 'M15 Hommes']) {
        await page.getByRole('button', { name: epreuve, exact: true }).click();
      }
      await expect(page.getByRole('button', { name: 'Créer les 2 épreuves' })).toBeEnabled();
    },
  },
  {
    nom: 'inscriptions',
    format: 'pc',
    preparer: async (page, etat) => {
      // Créées, les épreuves ramènent à l'accueil : on y déplie « Sabre jeunes » pour ouvrir les M15 Dames.
      await page.getByRole('button', { name: 'Créer les 2 épreuves' }).click();
      await expect(page).toHaveURL(/\/organisateur$/, { timeout: 20_000 });
      await page.getByRole('button', { name: /^Sabre jeunes Sabre · 2 épreuves/ }).click();
      await page
        .getByRole('link', { name: /M15 Dames/ })
        .first()
        .click();
      await expect(page).toHaveURL(/\/epreuves\/[0-9a-f-]{36}$/);
      etat.epreuve = page.url();
      // Le journal de l'épreuve arrive sur ce PC, qui en devient le pilote, avant qu'on y inscrive les tireuses.
      await expect(page.getByText('Ce PC est le pilote')).toBeVisible({ timeout: 20_000 });
      await page
        .getByRole('navigation', { name: 'Étapes de l’épreuve' })
        .getByRole('link', { name: 'Inscriptions' })
        .click();
      await expect(page.getByRole('heading', { level: 2, name: 'Inscriptions' })).toBeVisible({ timeout: 20_000 });
      await page.getByLabel('Fichier d’inscription (XML Engarde / BellePoule)').setInputFiles(fichierInscription());
      await page.getByRole('dialog').getByRole('button', { name: 'Importer 16 tireurs' }).click();
      await expect(page.getByRole('region', { name: 'Liste des inscrits' }).locator('tbody tr')).toHaveCount(16);
    },
  },
  {
    nom: 'emargement',
    format: 'pc',
    preparer: async (page, etat) => {
      await aller(page, `${etat.epreuve}/emargement`);
      for (const [nom, prenom] of TIREUSES_DEMONSTRATION.slice(0, 13)) {
        const ligne = page.getByRole('checkbox', { name: `Présent : ${nom} ${prenom}` });
        await ligne.click();
        await expect(ligne).toHaveAttribute('aria-checked', 'true');
      }
      await expect(page.getByText('13 présents sur 16')).toBeVisible();
    },
  },
  {
    nom: 'poules-constituer',
    format: 'pc',
    preparer: async (page) => {
      await page.getByRole('button', { name: 'Constituer les poules' }).first().click();
      await expect(page.getByText('Recommandé').first()).toBeVisible({ timeout: 20_000 });
    },
  },
  {
    nom: 'acces-qr',
    format: 'pc',
    preparer: async (page, etat) => {
      await aller(page, `${etat.epreuve}/parametres`);
      const titre = page.getByRole('heading', { name: 'Accès par QR code' });
      await expect(titre).toBeVisible({ timeout: 20_000 });
      const section = page.locator('section').filter({ has: titre }).first();
      await expect(section.getByRole('img').first()).toBeVisible({ timeout: 20_000 });
      return section;
    },
  },
  {
    nom: 'poules-jouees',
    format: 'pc',
    preparer: async (page, etat) => {
      await aller(page, '/organisateur');
      await expect(page.getByText('Week-end des Championnats').first()).toBeVisible({ timeout: 20_000 });
      etat.jouee = await importerEpreuveJouee(page, etat.club.epee);
      await aller(page, `${etat.jouee}/poules`);
      await expect(page.getByRole('heading', { level: 2, name: 'Poules' })).toBeVisible({ timeout: 20_000 });
    },
  },
  {
    nom: 'tableau',
    format: 'pc',
    preparer: async (page, etat) => {
      await aller(page, `${etat.jouee}/tableau`);
      await expect(page.getByRole('heading', { level: 2, name: 'Tableau' })).toBeVisible({ timeout: 20_000 });
    },
  },
  {
    nom: 'impressions',
    format: 'pc',
    preparer: async (page, etat) => {
      await aller(page, `${etat.jouee}/impressions`);
      await expect(page.getByRole('heading', { level: 2, name: 'Impressions' })).toBeVisible({ timeout: 20_000 });
    },
  },
];

test.describe.configure({ mode: 'serial' });

let page: Page;
const etat = {} as Etat;

test.beforeAll(async ({ browser }) => {
  etat.club = await creerClubDemonstration();
  page = await browser.newPage();
  await connecter(page);
});

test.afterAll(async () => {
  await page?.close();
});

for (const { nom, format, preparer } of SCENARIOS) {
  test(`capture ${nom} (${format})`, async () => {
    await page.setViewportSize(FORMATS[format]);
    const cible = await preparer(page, etat);
    await capturer(page, nom, cible ?? undefined);
  });
}
