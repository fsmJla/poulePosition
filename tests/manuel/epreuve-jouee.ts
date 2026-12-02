// Épreuve « Seniors Dames » d'épée du club de démonstration (US-212) : 18 tireuses inventées, 3 poules de 6 jouées,
// tableau de 32 entamé. Son journal est fabriqué ici avec les règles du domaine, puis importé (fichier `.poule.json`,
// US-035) : ce navigateur en devient le pilote, sans saisir 45 matchs par l'interface.
import { expect, type Page } from '@playwright/test';
import {
  ordreDesMatchs,
  qualifiesDesPoules,
  structureTableau,
  tirerAuSort,
  type EtatPoules,
  type Proposition,
} from '@poule-position/domaine';
import { FORMAT_SAUVEGARDE, VERSION_JOURNAL, VERSION_SAUVEGARDE } from '@poule-position/protocole';
import { MAINTENANT, TIREUSES_DEMONSTRATION } from './demonstration';

const TIREUSES: readonly (readonly [string, string, string])[] = [
  ...TIREUSES_DEMONSTRATION,
  ['TESSIER', 'Ambre', 'AS Vallon'],
  ['URBAIN', 'Lucie', 'Lames du Lac'],
];

const ID = (i: number) => `d${i + 1}`;

/** Inscription, présence, poules de 6 en serpentin, lancement et tous les matchs de poule (le mieux classé gagne). */
function poulesJouees(): Proposition[] {
  const ids = TIREUSES.map((_, i) => ID(i));
  const poules: string[][] = [[], [], []];
  ids.forEach((id, i) => {
    const tour = Math.floor(i / 3);
    const rang = i % 3;
    poules[tour % 2 === 0 ? rang : 2 - rang]!.push(id);
  });
  const propositions: Proposition[] = [];
  TIREUSES.forEach(([nom, prenom, club], i) => {
    propositions.push(
      { type: 'TireurInscrit', donnees: { tireurId: ID(i), nom, prenom, club, classement: i + 1 } },
      { type: 'PresenceModifiee', donnees: { tireurId: ID(i), present: true, heure: '08:30' } },
    );
  });
  propositions.push(
    {
      type: 'PoulesComposees',
      donnees: { poules: poules.map((tireurIds, p) => ({ numero: p + 1, piste: p + 1, tireurIds })) },
    },
    { type: 'PoulesLancees', donnees: {} },
  );
  poules.forEach((tireurIds, p) => {
    const perdante = [3, 2, 4][p] as number;
    for (const [i, j] of ordreDesMatchs(tireurIds.length)) {
      const gagneA = i < j;
      propositions.push({
        type: 'ScorePouleSaisi',
        donnees: {
          poule: p + 1,
          tireurA: tireurIds[i - 1]!,
          tireurB: tireurIds[j - 1]!,
          touchesA: gagneA ? 5 : perdante,
          touchesB: gagneA ? perdante : 5,
        },
      });
    }
  });
  return propositions;
}

/** Tableau créé, premier tour joué, puis la moitié du tableau de 16 (la mieux classée gagne 15 à 9). */
function tableauEntame(poules: Proposition[]): Proposition[] {
  const etat: EtatPoules = { poules: [], lancees: false, scores: [], retraits: [] };
  for (const p of poules) {
    if (p.type === 'PoulesComposees') etat.poules = p.donnees.poules;
    if (p.type === 'PoulesLancees') etat.lancees = true;
    if (p.type === 'ScorePouleSaisi') etat.scores.push({ ...p.donnees, auTemps: false });
  }
  const qualifies = tirerAuSort(qualifiesDesPoules(etat, 5), () => 0.99);
  const propositions: Proposition[] = [{ type: 'TableauCree', donnees: { qualifies } }];
  const resultats: { match: string; tireurA: string; tireurB: string; touchesA: number; touchesB: number }[] = [];
  for (const [tour, combien] of [
    [0, Infinity],
    [1, 4],
  ] as const) {
    const structure = structureTableau({ qualifies, resultats, appels: [] }, false);
    const matchs = (structure?.tours[tour]?.matchs ?? []).filter(
      (m) => m.haut.tireurId != null && m.bas.tireurId != null && !m.haut.vide && !m.bas.vide,
    );
    for (const match of matchs.slice(0, combien)) {
      const [haut, bas] = [match.haut, match.bas];
      const hautGagne = (haut.rang ?? 99) < (bas.rang ?? 99);
      const score = {
        match: match.id,
        tireurA: haut.tireurId!,
        tireurB: bas.tireurId!,
        touchesA: hautGagne ? 15 : 9,
        touchesB: hautGagne ? 9 : 15,
      };
      resultats.push(score);
      propositions.push({ type: 'ScoreTableauSaisi', donnees: score });
    }
  }
  return propositions;
}

/** Le club et le compte de la session courante (lus dans IndexedDB). */
async function session(page: Page): Promise<{ clubId: string; email: string }> {
  return page.evaluate(async () => {
    const base = await new Promise<IDBDatabase>((ok, ko) => {
      const ouverture = indexedDB.open('poulePosition');
      ouverture.onsuccess = () => ok(ouverture.result);
      ouverture.onerror = () => ko(ouverture.error);
    });
    const lue = await new Promise<{ compte: { clubId: string; email: string } }>((ok) => {
      const lecture = base.transaction('session').objectStore('session').get('courante');
      lecture.onsuccess = () => ok(lecture.result);
    });
    base.close();
    return { clubId: lue.compte.clubId, email: lue.compte.email };
  });
}

/** Fichier de sauvegarde de l'épreuve « Seniors Dames », pour ce club, ce compte et cette compétition. */
export function sauvegardeEpreuveJouee(clubId: string, email: string, competitionId: string, epreuveId: string) {
  const poules = poulesJouees();
  const propositions: Proposition[] = [
    {
      type: 'EpreuveCreee',
      donnees: {
        nom: 'Seniors Dames',
        arme: 'epee',
        typeEpreuve: 'individuelle',
        categorie: 'Senior',
        sexe: 'dames',
        date: '2027-03-14',
        horaires: { appel: '09:00', scratch: '09:30', debutPoules: '10:00' },
        lieu: 'Salle d’armes du Bourg',
        commentaire: null,
        rattachement: { competitionId },
      },
    },
    ...poules,
    ...tableauEntame(poules),
  ];
  const debut = MAINTENANT.getTime() - 3_600_000;
  const journal = propositions.map((p, i) => ({
    epreuveId,
    clubId,
    seq: i + 1,
    version: VERSION_JOURNAL,
    date: debut + i * 1000,
    auteur: email,
    source: 'clavier',
    ...p,
  }));
  return {
    format: FORMAT_SAUVEGARDE,
    version: VERSION_SAUVEGARDE,
    exporteLe: MAINTENANT.getTime(),
    epreuveId,
    clubId,
    journal,
    competition: null,
    manifestation: null,
    fichiers: [],
  };
}

/** Importe l'épreuve « Seniors Dames » dans la compétition `competitionId` ; renvoie son adresse. Page : l'accueil. */
export async function importerEpreuveJouee(page: Page, competitionId: string): Promise<string> {
  const { clubId, email } = await session(page);
  const epreuveId = crypto.randomUUID();
  const sauvegarde = sauvegardeEpreuveJouee(clubId, email, competitionId, epreuveId);
  await page.locator('input[data-import]').setInputFiles({
    name: 'seniors-dames.poule.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(sauvegarde), 'utf-8'),
  });
  await page.getByRole('dialog').getByRole('button', { name: 'Importer', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/epreuves/${epreuveId}$`), { timeout: 20_000 });
  // Une épreuve reprise d'un fichier n'envoie rien avant que ce PC prenne la main (US-035) : le direct en a besoin.
  await page.getByRole('button', { name: 'Prendre la main et envoyer' }).click({ timeout: 20_000 });
  await expect(page.getByText('Main prise : les modifications de cet appareil sont envoyées.')).toBeVisible({
    timeout: 30_000,
  });
  return page.url();
}
