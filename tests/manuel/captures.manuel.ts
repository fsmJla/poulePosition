// Captures du manuel (US-210) : un scénario par capture citée dans les chapitres (`![légende](capture:<nom>)`). Lancé
// par `npm run manuel:captures` (playwright.manuel.config.ts), sur le club de démonstration, en mode clair.
// Un seul navigateur pour tous les scénarios, dans l'ordre : il est le PC pilote des épreuves de démonstration, que
// les scénarios suivants reprennent (inscriptions, puis émargement…).
import { expect, test, type Browser, type Locator, type Page } from '@playwright/test';
import {
  capturer,
  connecter,
  creerClubDemonstration,
  creerManifestationBientotPurgee,
  fichierInscription,
  FORMATS,
  MAINTENANT,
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
  /** US-213 : lien de l'écran géant de la salle. */
  lienEcran?: string;
  /** US-215 : le navigateur, pour le téléphone de l'arbitre (contexte à part, sans la session de l'organisatrice). */
  navigateur: Browser;
  /** US-215 : le téléphone de l'arbitre, entré par le QR code. */
  telephone?: Page;
}

interface Scenario {
  nom: string;
  format: Format;
  /**
   * Amène la page à l'écran à capturer (l'administratrice est connectée) ; renvoie, s'il le faut, la partie de la
   * page à capturer seule, ou un autre onglet (page publique) à capturer.
   */
  preparer: (page: Page, etat: Etat) => Promise<Locator | Page | void>;
}

/** Ouvre un autre onglet du même navigateur (même stockage), à la date figée et à cette taille. */
async function ouvrirOnglet(page: Page, taille: { width: number; height: number }): Promise<Page> {
  const onglet = await page.context().newPage();
  await onglet.clock.setFixedTime(MAINTENANT);
  await onglet.setViewportSize(taille);
  return onglet;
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
  {
    nom: 'comptes',
    format: 'pc',
    preparer: async (page) => {
      await aller(page, '/comptes');
      await expect(page.getByRole('cell', { name: 'Hugo Bernard', exact: true })).toBeVisible({ timeout: 20_000 });
    },
  },
  {
    nom: 'journal-actions',
    format: 'pc',
    preparer: async (page) => {
      const carte = page.getByRole('region', { name: 'Journal des actions' });
      await expect(carte.locator('tbody tr').first()).toBeVisible({ timeout: 20_000 });
      // Une capture de la carte entière : on la raccourcit aux premières lignes en filtrant sur l'administratrice.
      await carte.getByLabel('Par', { exact: true }).selectOption({ label: 'Claire Martin' });
      await expect(carte.getByRole('button', { name: /Effacer les filtres/ })).toBeVisible();
      return carte;
    },
  },
  {
    nom: 'bandeau-purge',
    format: 'pc',
    preparer: async (page, etat) => {
      await creerManifestationBientotPurgee(etat.club.jeton);
      await aller(page, '/organisateur');
      await expect(page.getByText('1 compétition sera purgée d’ici 30 jours.')).toBeVisible({ timeout: 30_000 });
      await page.getByRole('button', { name: 'Voir' }).click();
      await expect(page.getByText('Tournoi de printemps').first()).toBeVisible();
    },
  },
  {
    nom: 'arbitre-matchs',
    format: 'smartphone',
    preparer: async (page, etat) => {
      // Les poules des M15 Dames sont lancées sur le PC pilote ; l'arbitre entre par le lien de son QR code.
      await page.setViewportSize(FORMATS.pc);
      await aller(page, `${etat.epreuve}/poules`);
      await page.getByRole('button', { name: 'Répartir les poules' }).click({ timeout: 20_000 });
      await page.getByRole('button', { name: 'Lancer les poules' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Lancer les poules' }).click();
      await expect(page.getByRole('heading', { level: 3, name: /^Feuille de la poule 1/ })).toBeVisible();
      await aller(page, `${etat.epreuve}/parametres`);
      const lien = page.getByRole('region', { name: 'Accès par QR code' }).getByLabel('Lien des arbitres');
      await expect(lien).toHaveText(/#j=/, { timeout: 20_000 });
      const contexte = await etat.navigateur.newContext({ viewport: FORMATS.smartphone, hasTouch: true });
      const telephone = await contexte.newPage();
      await telephone.clock.setFixedTime(MAINTENANT);
      await telephone.goto((await lien.textContent()) as string);
      await telephone.getByLabel('Votre nom').fill('Paul Girard');
      await telephone.getByRole('radio', { name: /^Piste 1/ }).check();
      await telephone.getByRole('button', { name: 'Commencer' }).click();
      await expect(telephone.getByRole('button', { name: 'Saisir le score' }).first()).toBeVisible({ timeout: 30_000 });
      etat.telephone = telephone;
      return telephone;
    },
  },
  {
    nom: 'arbitre-saisie',
    format: 'smartphone',
    preparer: async (page, etat) => {
      const telephone = etat.telephone as Page;
      await telephone.getByRole('button', { name: 'Saisir le score' }).first().click();
      await expect(telephone.getByRole('button', { name: 'Envoyer à la table' })).toBeVisible({ timeout: 20_000 });
      return telephone;
    },
  },
  {
    nom: 'resume-epreuve',
    format: 'pc',
    preparer: async (page, etat) => {
      await aller(page, etat.jouee as string);
      await expect(page.getByText('Ce PC est le pilote')).toBeVisible({ timeout: 20_000 });
      await page.getByRole('button', { name: /^Autres actions pour .*Seniors Dames/ }).click();
      await expect(page.getByRole('menuitem', { name: /Exporter/ })).toBeVisible();
    },
  },
  {
    nom: 'direct',
    format: 'smartphone',
    preparer: async (page, etat) => {
      await page.keyboard.press('Escape');
      await page.getByRole('region', { name: 'Publication' }).getByRole('button', { name: 'Publier' }).click();
      await expect(page.getByRole('region', { name: 'Publication' }).getByText('Publiée')).toBeVisible({
        timeout: 20_000,
      });
      // Les pastilles d'attente n'apparaissent qu'après 3 s (US-090) : on attend que tout soit parti.
      await page.waitForTimeout(3_500);
      await expect(page.getByText(/en attente d’envoi/)).toHaveCount(0, { timeout: 30_000 });
      // La page publique du direct, ouverte par un spectateur sur son téléphone, dès que le serveur la sert.
      const spectateur = await ouvrirOnglet(page, FORMATS.smartphone);
      const adresse = `/direct/${new URL(etat.jouee as string).pathname.split('/').at(-1)}`;
      await expect(async () => {
        await spectateur.goto(adresse);
        await expect(spectateur.getByText('En direct', { exact: true })).toBeVisible({ timeout: 5_000 });
      }).toPass({ timeout: 90_000 });
      return spectateur;
    },
  },
  {
    nom: 'ecrans',
    format: 'pc',
    preparer: async (page, etat) => {
      await aller(page, `/manifestations/${etat.club.manifestation}/ecrans`);
      await page.getByRole('button', { name: 'Ajouter un écran' }).click();
      const fenetre = page.getByRole('dialog', { name: 'Nouvel écran' });
      await fenetre.getByRole('checkbox', { name: /Seniors Dames/ }).check();
      await fenetre.getByRole('button', { name: 'Enregistrer' }).click();
      const ecran = page.getByRole('article', { name: 'Écran de la salle' });
      await expect(ecran.locator('code')).toBeVisible({ timeout: 20_000 });
      etat.lienEcran = (await ecran.locator('code').textContent()) ?? '';
    },
  },
  {
    nom: 'ecran-geant',
    format: 'pc',
    preparer: async (page, etat) => {
      const tele = await ouvrirOnglet(page, { width: 1280, height: 720 });
      await tele.goto(etat.lienEcran as string);
      await expect(tele.getByText('Seniors Dames').first()).toBeVisible({ timeout: 30_000 });
      return tele;
    },
  },
];

test.describe.configure({ mode: 'serial' });

let page: Page;
const etat = {} as Etat;

test.beforeAll(async ({ browser }) => {
  etat.club = await creerClubDemonstration();
  etat.navigateur = browser;
  // Un contexte à soi : les pages publiques (direct, écran géant) s'ouvrent dans d'autres onglets du même navigateur.
  page = await (await browser.newContext()).newPage();
  await connecter(page);
});

test.afterAll(async () => {
  await etat.telephone?.context().close();
  await page?.context().close();
});

for (const { nom, format, preparer } of SCENARIOS) {
  test(`capture ${nom} (${format})`, async () => {
    await page.setViewportSize(FORMATS[format]);
    const cible = await preparer(page, etat);
    if (cible && 'goto' in cible) {
      // Un autre onglet (page publique) : capturé entier, puis refermé, sauf le téléphone de l'arbitre, qui sert encore.
      await capturer(cible, nom);
      if (cible !== etat.telephone) await cible.close();
    } else await capturer(page, nom, cible ?? undefined);
  });
}
