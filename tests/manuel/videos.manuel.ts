// Tutoriels vidéo du manuel (US-216) : `npm run manuel:videos` (playwright.manuel.config.ts, projet « videos »). Six
// clips de 1 à 2 minutes sur le club de démonstration, sous-titrés en WebVTT, dans app/public/manuel/videos/. Les
// clips se suivent : le premier crée les épreuves que les suivants reprennent. Un même navigateur, enregistré, est le
// PC pilote (un onglet par clip) ; les téléphones des arbitres sont d'autres navigateurs.
import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import {
  connecter,
  creerClubDemonstration,
  fichierInscription,
  TIREUSES_DEMONSTRATION,
  type ClubDemonstration,
} from './demonstration';
import { importerEpreuveJouee } from './epreuve-jouee';
import { TAILLES_VIDEO, Tutoriel } from './tutoriel';

interface Etat {
  club: ClubDemonstration;
  navigateur: Browser;
  /** PC pilote, enregistré : chaque clip est un onglet (une vidéo). */
  pc: BrowserContext;
  /** Adresse de l'épreuve M15 Dames, créée par le premier clip. */
  epreuve?: string;
  /** Lien du QR code des arbitres de M15 Dames. */
  lienArbitres?: string;
  /** Adresse de l'épreuve « Seniors Dames », importée poules jouées et tableau entamé. */
  jouee?: string;
}

const etat = {} as Etat;

test.describe.configure({ mode: 'serial' });

/** Un onglet du PC pilote dont la vidéo est jetée (préparation hors champ). */
async function horsChamp<T>(action: (page: Page) => Promise<T>): Promise<T> {
  const page = await etat.pc.newPage();
  try {
    return await action(page);
  } finally {
    await page.close();
    await page.video()?.delete();
  }
}

/** Le téléphone d'un arbitre : un autre navigateur, au format smartphone, éventuellement filmé. */
async function telephone(filme = false): Promise<BrowserContext> {
  return etat.navigateur.newContext({
    viewport: TAILLES_VIDEO.smartphone,
    hasTouch: true,
    ...(filme && { recordVideo: { dir: 'test-results/videos-manuel/brutes', size: TAILLES_VIDEO.smartphone } }),
  });
}

/** Score d'un match sur le pavé du téléphone : `V` puis les touches du perdant. */
const pave = (arbitre: Page, choix: string) =>
  arbitre.getByRole('group', { name: /^Score de / }).getByRole('button', { name: new RegExp(`^${choix} pour `) });

test.beforeAll(async ({ browser }) => {
  etat.club = await creerClubDemonstration();
  etat.navigateur = browser;
  etat.pc = await browser.newContext({
    viewport: TAILLES_VIDEO.pc,
    recordVideo: { dir: 'test-results/videos-manuel/brutes', size: TAILLES_VIDEO.pc },
  });
  // La connexion n'est pas filmée.
  await horsChamp((page) => connecter(page, false));
});

test.afterAll(async () => {
  await etat.pc?.close();
});

test('tutoriel creer-competition (pc)', async () => {
  const t = await Tutoriel.ouvrir(etat.pc);
  const page = t.page;
  await t.titre('Créer une compétition et inscrire', 'Des épreuves dans une compétition, puis leurs tireurs');
  await t.etape('L’accueil liste les manifestations du club et leurs compétitions.', async () => {
    await page.goto('/organisateur');
    await expect(page.getByText('Week-end des Championnats').first()).toBeVisible({ timeout: 20_000 });
  });
  await t.etape('« + Épreuves » ouvre la grille des épreuves d’une compétition.', async () => {
    await page.getByRole('link', { name: 'Ajouter des épreuves à Sabre jeunes' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Ajouter des épreuves' })).toBeVisible();
  });
  await t.etape('Cochez les épreuves : une ligne par catégorie, une colonne par sexe.', async () => {
    await page.getByRole('button', { name: 'M15 Dames', exact: true }).click();
    await page.getByRole('button', { name: 'M15 Hommes', exact: true }).click();
  });
  await t.etape('Les réglages communs valent pour tout le lot : type, touches, heure d’appel.', async () => {
    await page.getByLabel('Type').hover();
  });
  await t.etape('Validez : les épreuves sont créées d’un coup.', async () => {
    await page.getByRole('button', { name: 'Créer les 2 épreuves' }).click();
    await expect(page).toHaveURL(/\/organisateur$/, { timeout: 20_000 });
  });
  await t.etape('Ouvrez une épreuve depuis l’accueil.', async () => {
    await page.getByRole('button', { name: /^Sabre jeunes Sabre · 2 épreuves/ }).click();
    await page
      .getByRole('link', { name: /M15 Dames/ })
      .first()
      .click();
    await expect(page.getByText('Ce PC est le pilote')).toBeVisible({ timeout: 20_000 });
    etat.epreuve = page.url();
  });
  await t.etape('L’étape « Inscriptions » reçoit les tireurs.', async () => {
    await page
      .getByRole('navigation', { name: 'Étapes de l’épreuve' })
      .getByRole('link', { name: 'Inscriptions' })
      .click();
    await expect(page.getByRole('heading', { level: 2, name: 'Inscriptions' })).toBeVisible({ timeout: 20_000 });
  });
  await t.etape('« Importer un fichier… » reprend le fichier d’inscription de la Fédération.', async () => {
    await page.getByLabel('Fichier d’inscription (XML Engarde / BellePoule)').setInputFiles(fichierInscription());
    await expect(page.getByRole('dialog')).toBeVisible();
  });
  await t.etape('Vérifiez, puis importez : les tireurs sont inscrits, triés par classement.', async () => {
    await page.getByRole('dialog').getByRole('button', { name: 'Importer 16 tireurs' }).click();
    await expect(page.getByRole('region', { name: 'Liste des inscrits' }).locator('tbody tr')).toHaveCount(16);
  });
  await t.enregistrer('creer-competition');
});

test('tutoriel emargement-poules (pc)', async () => {
  const t = await Tutoriel.ouvrir(etat.pc);
  const page = t.page;
  const pointer = async (debut: number, fin: number) => {
    for (const [nom, prenom] of TIREUSES_DEMONSTRATION.slice(debut, fin)) {
      const ligne = page.getByRole('checkbox', { name: `Présent : ${nom} ${prenom}` });
      await ligne.click();
      await expect(ligne).toHaveAttribute('aria-checked', 'true');
    }
  };
  await t.titre('De l’émargement aux poules', 'Pointer les présents, puis constituer et lancer les poules');
  await t.etape('Le jour de l’épreuve, l’étape « Émargement » liste les inscrits.', async () => {
    await page.goto(`${etat.epreuve}/emargement`);
    await expect(page.getByText('0 présent sur 16')).toBeVisible({ timeout: 20_000 });
  });
  await t.etape('Cliquez la ligne d’un tireur présent : il est pointé, avec l’heure.', () => pointer(0, 3));
  await t.etape('Recliquez pour le remettre absent ; les absents ne sont pas placés en poule.', () => pointer(3, 13));
  await t.etape('Tout le monde est pointé : « Constituer les poules ».', async () => {
    await page.getByRole('button', { name: 'Constituer les poules' }).first().click();
    await expect(page.getByText('Recommandé').first()).toBeVisible({ timeout: 20_000 });
  });
  await t.etape('Le nombre de poules recommandé et la répartition automatique conviennent.', async () => {
    await page.getByText('Recommandé').first().hover();
  });
  await t.etape('Les tireurs sont répartis en serpentin, clubs séparés.', async () => {
    await page.getByRole('button', { name: 'Répartir les poules' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Poules' })).toBeVisible();
  });
  await t.etape('« Lancer les poules » fige la composition et ouvre la saisie des scores.', async () => {
    await page.getByRole('button', { name: 'Lancer les poules' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Lancer les poules' }).click();
    await expect(page.getByRole('heading', { level: 3, name: /^Feuille de la poule 1/ })).toBeVisible();
  });
  await t.enregistrer('emargement-poules');
});

test('tutoriel saisie-table (pc)', async () => {
  const t = await Tutoriel.ouvrir(etat.pc);
  const page = t.page;
  const contexte = await telephone();
  try {
    await t.titre('La saisie sur smartphone', 'Les QR codes des arbitres, puis les scores reçus par la table');
    await t.etape('Les QR codes de l’épreuve sont dans l’étape « Paramètres ».', async () => {
      await page.goto(`${etat.epreuve}/parametres`);
      const acces = page.getByRole('region', { name: 'Accès par QR code' });
      await expect(acces.getByLabel('Lien des arbitres')).toHaveText(/#j=/, { timeout: 20_000 });
      etat.lienArbitres = (await acces.getByLabel('Lien des arbitres').textContent()) as string;
      await acces.scrollIntoViewIfNeeded();
    });
    await t.etape('Un QR code par rôle : affichez-le près des pistes, ou imprimez-le.', async () => {
      await page.getByRole('button', { name: 'Imprimer les QR codes' }).hover();
    });
    await t.etape('Sur la page des poules, les saisies des smartphones arrivent à droite.', async () => {
      await page.goto(`${etat.epreuve}/poules`);
      await expect(page.getByText('Saisies reçues des smartphones')).toBeVisible({ timeout: 20_000 });
    });
    const arbitre = await contexte.newPage();
    await arbitre.goto(etat.lienArbitres as string);
    await arbitre.getByLabel('Votre nom').fill('Paul Girard');
    await arbitre.getByRole('radio', { name: /^Piste 1/ }).check();
    await arbitre.getByRole('button', { name: 'Commencer' }).click();
    await arbitre.getByRole('button', { name: 'Saisir le score' }).first().click({ timeout: 30_000 });
    await t.etape('L’arbitre de la piste 1 envoie un score depuis son téléphone…', async () => {
      await pave(arbitre, 'V').click();
      await pave(arbitre, '2').click();
      await arbitre.getByRole('button', { name: 'Envoyer à la table' }).click();
      await expect(arbitre.getByText(/^Enregistré par la table à /)).toBeVisible({ timeout: 20_000 });
    });
    await t.etape(
      '… la table l’enregistre : il s’inscrit dans la feuille de la poule.',
      async () => {
        await expect(page.getByText(/arbitre Paul Girard/).first()).toBeVisible({ timeout: 20_000 });
      },
      4000,
    );
  } finally {
    await contexte.close();
  }
  await t.enregistrer('saisie-table');
});

test('tutoriel guide-arbitre (smartphone)', async () => {
  // La table doit être connectée pour que le téléphone saisisse : la page des poules reste ouverte, hors champ.
  const table = await etat.pc.newPage();
  await table.goto(`${etat.epreuve}/poules`);
  await expect(table.getByText('Saisies reçues des smartphones')).toBeVisible({ timeout: 20_000 });
  const contexte = await telephone(true);
  try {
    const t = await Tutoriel.ouvrir(contexte);
    const arbitre = t.page;
    await t.titre('L’arbitre sur son téléphone', 'Entrer par le QR code, saisir un score');
    await t.etape('Le QR code des arbitres ouvre l’accès arbitre, sans compte.', async () => {
      await arbitre.goto(etat.lienArbitres as string);
      await expect(arbitre.getByLabel('Votre nom')).toBeVisible({ timeout: 30_000 });
    });
    await t.etape('Donnez votre nom et choisissez votre piste.', async () => {
      await arbitre.getByLabel('Votre nom').fill('Léa Morin');
      await arbitre.getByRole('radio', { name: /^Piste 2/ }).check();
    });
    await t.etape('« Commencer » : les matchs de la piste s’affichent.', async () => {
      await arbitre.getByRole('button', { name: 'Commencer' }).click();
      await expect(arbitre.getByRole('button', { name: 'Saisir le score' }).first()).toBeVisible({ timeout: 30_000 });
    });
    await t.etape('« Saisir le score » ouvre le match en cours.', async () => {
      await arbitre.getByRole('button', { name: 'Saisir le score' }).first().click();
    });
    await t.etape('Touchez V pour le vainqueur, puis les touches du perdant.', async () => {
      await pave(arbitre, 'V').click();
      await pave(arbitre, '3').click();
    });
    await t.etape('« Envoyer à la table » : la table enregistre le score et le confirme.', async () => {
      await arbitre.getByRole('button', { name: 'Envoyer à la table' }).click();
      await expect(arbitre.getByText(/^Enregistré par la table à /)).toBeVisible({ timeout: 20_000 });
    });
    await t.etape(
      'Revenez aux matchs de la piste ; « ? » ouvre le guide de l’arbitre.',
      async () => {
        await arbitre.getByRole('button', { name: 'Retour aux matchs' }).click();
        await arbitre.getByRole('button', { name: 'Guide de l’arbitre' }).click();
        await expect(arbitre.getByRole('dialog', { name: 'Guide de l’arbitre' })).toBeVisible();
      },
      4000,
    );
    await t.etape('« Retour à la saisie » referme le guide.', async () => {
      await arbitre.getByRole('button', { name: '‹ Retour à la saisie' }).click();
    });
    await t.enregistrer('guide-arbitre');
  } finally {
    await contexte.close();
    await table.close();
    await table.video()?.delete();
  }
});

test('tutoriel tableau (pc)', async () => {
  etat.jouee = await horsChamp(async (page) => {
    await page.goto('/organisateur');
    await expect(page.getByText('Week-end des Championnats').first()).toBeVisible({ timeout: 20_000 });
    return importerEpreuveJouee(page, etat.club.epee);
  });
  const t = await Tutoriel.ouvrir(etat.pc);
  const page = t.page;
  const carte = page.getByRole('region', { name: 'Saisie du match' });
  const score = (valeur: string) =>
    carte.getByRole('group', { name: /^Score de / }).getByRole('button', { name: new RegExp(`^${valeur} pour `) });
  await t.titre('Le tableau', 'Des poules au classement final');
  await t.etape('Après les poules, l’étape « Tableau » : ici, le tableau de 32 est terminé.', async () => {
    await page.goto(`${etat.jouee}/tableau`);
    await expect(page.getByRole('heading', { level: 2, name: 'Tableau' })).toBeVisible({ timeout: 20_000 });
  });
  await t.etape('Le match à tirer s’ouvre dans sa carte de saisie, avec ses deux tireurs.', async () => {
    await expect(carte).toBeVisible();
  });
  await t.etape('Touchez le score de chaque tireur : V pour le vainqueur, puis les touches du perdant.', async () => {
    await score('V').click();
    await score('11').click();
  });
  await t.etape('Le vainqueur avance aussitôt ; le match suivant se propose.', async () => {
    await score('V').click();
    await score('7').click();
  });
  await t.etape(
    '« Classement final » donne le classement, provisoire jusqu’à la fin de l’épreuve.',
    async () => {
      await page.getByRole('button', { name: /^Classement final/ }).click();
    },
    4000,
  );
  await t.enregistrer('tableau');
});

test('tutoriel ecran-direct (pc)', async () => {
  const t = await Tutoriel.ouvrir(etat.pc);
  const page = t.page;
  const publication = page.getByRole('region', { name: 'Publication' });
  await t.titre('Écran géant et direct', 'Publier l’épreuve, puis l’afficher dans la salle');
  await t.etape('Le résumé de l’épreuve : elle n’est pas encore publiée.', async () => {
    await page.goto(etat.jouee as string);
    await expect(page.getByText('Ce PC est le pilote')).toBeVisible({ timeout: 20_000 });
  });
  await t.etape('« Publier » : le public peut la suivre en direct, sur son téléphone.', async () => {
    await publication.getByRole('button', { name: 'Publier' }).click();
    await expect(publication.getByText('Publiée')).toBeVisible({ timeout: 20_000 });
  });
  await t.etape('Les écrans de la salle se règlent dans l’onglet « Écrans » de la manifestation.', async () => {
    await page.goto(`/manifestations/${etat.club.manifestation}/ecrans`);
    await expect(page.getByRole('button', { name: 'Ajouter un écran' })).toBeVisible({ timeout: 20_000 });
  });
  const fenetre = page.getByRole('dialog', { name: 'Nouvel écran' });
  await t.etape('« Ajouter un écran », puis cochez les épreuves qu’il affiche.', async () => {
    await page.getByRole('button', { name: 'Ajouter un écran' }).click();
    await fenetre.getByRole('checkbox', { name: /Seniors Dames/ }).check();
  });
  const ecran = page.getByRole('article', { name: 'Écran de la salle' });
  await t.etape('Enregistrez : l’écran a son lien, à ouvrir sur la TV de la salle.', async () => {
    await fenetre.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(ecran.locator('code')).toBeVisible({ timeout: 20_000 });
  });
  const lien = (await ecran.locator('code').textContent()) as string;
  await t.etape(
    'Sur la TV, l’écran fait défiler seul les vues de l’épreuve.',
    async () => {
      await page.goto(lien);
      await expect(page.getByText('Seniors Dames').first()).toBeVisible({ timeout: 30_000 });
    },
    6000,
  );
  await t.enregistrer('ecran-direct');
});
