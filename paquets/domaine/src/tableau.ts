// Tableau d'une épreuve (US-108) : création, appels sur les pistes, scores, retraits et classement final, tenus par le
// journal de l'épreuve. Les calculs (taille, placement de la FIE, avancement, classement) sont purs ; l'écran affiche.
import {
  type ChoixScore,
  avancementPoules,
  classementDesPoules,
  matchsDePoule,
  MOTIFS_RETRAIT,
  type EtatPoules,
  type MotifRetrait,
  type OrigineSaisie,
} from './poules';

/** Taille maximale d'un tableau (US-108, cas limites). */
export const TAILLE_MAX_TABLEAU = 256;
/** Numéro de piste maximal (US-112, hypothèses). */
export const PISTE_MAX = 99;
/** Identifiant du match pour la 3e place (US-114). */
export const MATCH_TROISIEME = '3e';

/**
 * US-185 : jusqu'à quelle place les tireurs se départagent par des matchs. 2 : aucune (3es ex æquo) ; 4 : match pour la
 * 3e place ; 8, 16… : tableaux de classement ; 'toutes' : jusqu'à la dernière place du tableau.
 */
export type PlacesTirees = number | 'toutes';

/** US-185 CA-1 : les valeurs permises (puissances de 2 de 2 à la taille maximale, ou toutes). */
export function placesTireesValides(valeur: unknown): valeur is PlacesTirees {
  if (valeur === 'toutes') return true;
  if (!Number.isInteger(valeur)) return false;
  const n = valeur as number;
  return n >= 2 && n <= TAILLE_MAX_TABLEAU && (n & (n - 1)) === 0;
}

/** US-185 : ce que la formule demande au tableau en plus de l'élimination directe. */
export interface OptionsTableau {
  placesTirees: PlacesTirees;
  /** US-189 : un tableau à part pour les éliminés du premier tour du tableau principal. */
  consolante?: boolean;
}

/** US-185 CA-2 : un ancien booléen « match pour la 3e place » vaut 4 places tirées (sinon 2). */
export const optionsDe = (options: boolean | OptionsTableau): OptionsTableau =>
  typeof options === 'boolean' ? { placesTirees: options ? 4 : 2 } : options;

/** US-185 : la dernière place tirée pour un tableau de taille `taille`. */
export const dernierePlaceTiree = (placesTirees: PlacesTirees, taille: number): number =>
  placesTirees === 'toutes' ? taille : Math.min(placesTirees, taille);

/** US-186 CA-3 : les valeurs utiles pour un tableau de taille `taille` (« toutes » quand elle dépasse la 4e). */
export function placesTireesUtiles(taille: number): PlacesTirees[] {
  const valeurs: PlacesTirees[] = [2];
  for (let v = 4; v < taille; v *= 2) valeurs.push(v);
  if (taille === 4) valeurs.push(4);
  else if (taille >= 8) valeurs.push('toutes');
  return valeurs;
}

/** Score d'un match du tableau, tel qu'il a été saisi ou réglé par un retrait. */
export interface ResultatTableau {
  match: string;
  tireurA: string;
  tireurB: string;
  touchesA: number;
  touchesB: number;
  vainqueur: string;
  /** Égalité de touches départagée par la priorité. */
  parPriorite: boolean;
  /** Match réglé par l'abandon, le forfait ou l'exclusion d'un tireur (US-113). */
  retrait: { tireurId: string; motif: MotifRetrait } | null;
  /** US-106 : score venu d'un smartphone, accepté par la table. */
  saisie?: OrigineSaisie;
  /** Date d'enregistrement, en millisecondes. */
  date: number;
}

/** Appel d'un match sur une piste (US-112), dans l'ordre des appels. */
export interface AppelMatch {
  match: string;
  piste: number;
  date: number;
}

/** État du tableau d'une épreuve, dans la projection du journal. */
export interface EtatTableau {
  /** Qualifiés dans l'ordre du tableau (rang 1 en tête), après tirage au sort des ex aequo ; null sans tableau. */
  qualifies: string[] | null;
  resultats: ResultatTableau[];
  appels: AppelMatch[];
  /** US-158 CA-6 : l'épreuve a été terminée avant la fin du tableau ; les matchs non réglés sont départagés. */
  finAnticipee?: boolean;
}

export const etatTableauVide = (): EtatTableau => ({ qualifies: null, resultats: [], appels: [] });

export interface DonneesTableauCree {
  qualifies: string[];
  /** US-158 CA-1 : tableau créé avant la fin des poules, sur le classement des matchs tirés. */
  anticipe?: true;
}
export interface DonneesMatchTableauAppele {
  match: string;
  /** null retire la piste du match. */
  piste: number | null;
}
export interface DonneesScoreTableau {
  match: string;
  tireurA: string;
  tireurB: string;
  touchesA: number;
  touchesB: number;
  /** À égalité de touches : le vainqueur désigné par la priorité. */
  parPriorite?: string;
  saisie?: OrigineSaisie;
}
export interface DonneesRetraitTableau {
  match: string;
  tireurId: string;
  motif: MotifRetrait;
}
export interface DonneesAnnulationRetraitTableau {
  match: string;
}
export interface DonneesEpreuveTerminee {
  /** US-158 CA-5 : épreuve terminée avant la fin du tableau. */
  anticipe?: true;
}

export type ErreurTableau =
  | 'POULES_NON_TERMINEES'
  | 'TABLEAU_EXISTE'
  | 'TABLEAU_ABSENT'
  | 'TABLEAU_CREE'
  | 'QUALIFIES_INVALIDES'
  | 'QUALIFIES_INSUFFISANTS'
  | 'TABLEAU_TROP_GRAND'
  | 'MATCH_INCONNU'
  | 'MATCH_NON_PRET'
  | 'MATCH_REGLE'
  | 'MATCH_SUIVANT_REGLE'
  | 'PISTE_INVALIDE'
  | 'SCORE_INVALIDE'
  | 'MOTIF_INVALIDE'
  | 'RETRAIT_ABSENT'
  | 'TROISIEME_PLACE_REGLEE'
  | 'PLACES_DEJA_TIREES'
  | 'CONSOLANTE_TIREE'
  | 'MATCHS_A_REGLER'
  | 'EPREUVE_TERMINEE';

/** CA-2 : la plus petite puissance de 2 qui contient `n` qualifiés (au moins 2). */
export function tailleTableau(n: number): number {
  let taille = 2;
  while (taille < n) taille *= 2;
  return taille;
}

/**
 * CA-3 : rangs des places du premier tour, de haut en bas, selon l'ordre de la FIE. Chaque match oppose les rangs r et
 * T + 1 − r ; les rangs 1 et 2 ne se rencontrent qu'en finale. Tableau de 16 : 1-16, 9-8, 5-12, 13-4, 3-14, 11-6, 7-10,
 * 15-2.
 */
export function placementFIE(taille: number): number[] {
  let places = [1, 2];
  while (places.length < taille) {
    const n = places.length * 2;
    places = places.flatMap((rang, i) => (i % 2 === 0 ? [rang, n + 1 - rang] : [n + 1 - rang, rang]));
  }
  return places.slice(0, taille);
}

/** Identifiant d'un match : taille du tour et numéro dans le tour (1 en haut), ou « 3e ». */
export const idMatch = (tour: number, numero: number) => `${tour}-${numero}`;

/** Ligne du classement des poules qualifiée pour le tableau, avec son rang (« = » si ex aequo). */
export interface Qualifie {
  tireurId: string;
  rang: number;
  exaequo: boolean;
}

/** CA-1 : les qualifiés, dans l'ordre du classement après poules ; les tireurs retirés des poules ne le sont pas. */
export function qualifiesDesPoules(poules: EtatPoules, touchesPoules: number): Qualifie[] {
  return classementDesPoules(poules, touchesPoules)
    .filter((ligne) => ligne.retrait === null && ligne.rangGeneral !== null)
    .map(({ tireurId, rangGeneral, exaequo }) => ({ tireurId, rang: rangGeneral!, exaequo }));
}

/** US-158 CA-2 et CA-4 : les matchs de poule restés à tirer, par poule (les poules sans match à tirer sont omises). */
export function matchsNonTiresDesPoules(
  poules: EtatPoules,
  touchesPoules: number,
): { poule: number; nombre: number }[] {
  return poules.poules
    .map((poule) => ({
      poule: poule.numero,
      nombre: matchsDePoule(poules, poule, touchesPoules).filter(({ touches }) => touches === null).length,
    }))
    .filter(({ nombre }) => nombre > 0);
}

/** CA-1 : les poules sont-elles toutes terminées (aucun match à tirer) ? */
export function poulesTerminees(poules: EtatPoules, touchesPoules: number): boolean {
  if (!poules.lancees) return false;
  const { regles, total } = avancementPoules(poules, touchesPoules);
  return total > 0 && regles === total;
}

/**
 * CA-1 : ordre des qualifiés pour le tableau, les ex aequo tirés au sort. `alea` rend un nombre de [0, 1[ (Math.random
 * dans l'application, une suite fixe dans les tests).
 */
export function tirerAuSort(qualifies: readonly Qualifie[], alea: () => number): string[] {
  const ordre: string[] = [];
  let i = 0;
  while (i < qualifies.length) {
    const groupe = qualifies.filter((q) => q.rang === qualifies[i]!.rang).map((q) => q.tireurId);
    for (let j = groupe.length - 1; j > 0; j -= 1) {
      const k = Math.floor(alea() * (j + 1));
      [groupe[j], groupe[k]] = [groupe[k]!, groupe[j]!];
    }
    ordre.push(...groupe);
    i += groupe.length;
  }
  return ordre;
}

/** Une place d'un match : le tireur s'il est connu, sinon le match dont il sortira. */
export interface PlaceTableau {
  tireurId: string | null;
  /** Rang du tireur après poules (1 = premier qualifié), null s'il est inconnu. */
  rang: number | null;
  /** Match dont le tireur sortira (vainqueur, ou perdant pour la 3e place) ; null au premier tour. */
  provenance: string | null;
  /** US-185 : place sans tireur, pour toujours (exempt du tableau, ou perdant d'un match exempt) ; l'adversaire passe. */
  vide?: true;
}

/** US-158 CA-6 : 'nonTire', match resté sans score d'une épreuve terminée avant la fin, départagé par le rang. */
export type EtatMatch = 'exempt' | 'attente' | 'aTirer' | 'regle' | 'nonTire';

/** US-158 : le match est-il décidé (réglé, ou départagé à la fin anticipée) ? */
export const matchDecide = (m: Pick<MatchTableau, 'etat'>) => m.etat === 'regle' || m.etat === 'nonTire';

export interface MatchTableau {
  id: string;
  /** Taille du tour (16 pour le tableau de 16, 2 pour la finale) ; 0 pour la 3e place. */
  tour: number;
  numero: number;
  /**
   * US-185 : meilleure place que le match départage : 1 au tableau principal, 3 pour la 3e place, 5 pour les places 5 à
   * 8… Absent d'un match construit hors de `structureTableau` (vaut 1).
   */
  premiere?: number;
  /** US-189 : match de la consolante (identifiant « c-8-1 »). */
  consolante?: true;
  haut: PlaceTableau;
  bas: PlaceTableau;
  etat: EtatMatch;
  /** Touches du haut et du bas, si le match est réglé. */
  touches: readonly [number, number] | null;
  vainqueur: string | null;
  perdant: string | null;
  parPriorite: boolean;
  retrait: ResultatTableau['retrait'];
  saisie: OrigineSaisie | null;
  /** US-112 : piste appelée, null sinon. */
  piste: number | null;
  /** US-112 CA-3 : la piste est libre pour ce match (premier de sa file) ; faux sinon. */
  enPiste: boolean;
  /** US-112 : heure d'appel effective, en millisecondes (appel, ou fin du match précédent de la piste). */
  appeleA: number | null;
  /** Date du score ou du retrait qui a réglé le match, en millisecondes. */
  regleLe: number | null;
}

export interface TourTableau {
  taille: number;
  matchs: MatchTableau[];
  /** US-185 : meilleure place que le tour départage (1 au tableau principal) ; absent : 1. */
  premiere?: number;
}

export interface StructureTableau {
  taille: number;
  tours: TourTableau[];
  /** US-114 : le match pour la 3e place, si la formule le prévoit et le tableau a des demi-finales. */
  troisieme: MatchTableau | null;
  /**
   * US-185 : tours des tableaux de classement (places 5 à 8, 9 à 16…), dans l'ordre où ils se construisent. Le match
   * pour la 3e place n'y est pas (`troisieme`). Absent d'une structure construite hors de `structureTableau`.
   */
  classements?: TourTableau[];
  /** US-189 : les tours de la consolante, du premier à sa finale ; null sans consolante (ou sans objet). */
  consolante?: TourTableau[] | null;
}

/** US-185 : identifiant d'un match : « 16-3 » au tableau principal, « 3e », « p5-4-1 » pour les places 5 à 8. */
export function idMatchDe(premiere: number, taille: number, numero: number): string {
  if (premiere === 1) return idMatch(taille, numero);
  if (premiere === 3 && taille === 2) return MATCH_TROISIEME;
  return `p${premiere}-${taille}-${numero}`;
}

/**
 * Le tableau complet, tour par tour, avec l'état de chaque match. Les options viennent de la formule (US-028, US-185) ;
 * un booléen est l'ancien « match pour la 3e place ». Retourne null sans tableau.
 *
 * US-185 : chaque tour est le premier tour d'un tableau qui départage les places `premiere` à `premiere + taille − 1`.
 * Ses vainqueurs continuent dans le tour suivant (mêmes premières places), ses perdants dans le tableau des places
 * d'en dessous, s'il est tiré (`premiere + taille / 2` au plus égale à la dernière place tirée). Les perdants de deux
 * matchs voisins se rencontrent ; une place vide rend son adversaire exempt.
 */
export function structureTableau(etat: EtatTableau, options: boolean | OptionsTableau): StructureTableau | null {
  const { qualifies } = etat;
  if (!qualifies) return null;
  const taille = tailleTableau(qualifies.length);
  const derniere = dernierePlaceTiree(optionsDe(options).placesTirees, taille);
  const rangDe = (id: string | null) => (id === null ? null : qualifies.indexOf(id) + 1);
  const place = (tireurId: string | null, provenance: string | null, vide = false): PlaceTableau => ({
    tireurId,
    rang: rangDe(tireurId),
    provenance,
    ...(vide ? { vide: true as const } : {}),
  });
  const resultat = (id: string, a: string | null, b: string | null) =>
    etat.resultats.find((r) => r.match === id && a !== null && b !== null && memePaire(r, a, b)) ?? null;
  const departager = etat.finAnticipee === true;

  const tours: TourTableau[] = [];
  const classements: TourTableau[] = [];
  let troisieme: MatchTableau | null = null;
  const premierTour = placementFIE(taille).map((rang) =>
    rang <= qualifies.length ? place(qualifies[rang - 1]!, null) : place(null, null, true),
  );
  const file: { premiere: number; taille: number; places: PlaceTableau[] }[] = [
    { premiere: 1, taille, places: premierTour },
  ];
  while (file.length > 0) {
    const { premiere, taille: tour, places } = file.shift()!;
    const troisiemePlace = premiere === 3 && tour === 2;
    // US-158 CA-7 : une demi-finale exempte (trois qualifiés) n'a pas de perdant, donc pas de match pour la 3e place.
    if (troisiemePlace && places.some((p) => p.vide)) continue;
    const matchs: MatchTableau[] = [];
    for (let numero = 1; numero <= tour / 2; numero += 1) {
      const [p1, p2] = [places[2 * numero - 2]!, places[2 * numero - 1]!];
      // Au premier tour, le meilleur rang est en haut ; ensuite, le vainqueur du match du haut.
      const debut = premiere === 1 && tour === taille;
      const [haut, bas] = debut && (p1.rang ?? Infinity) > (p2.rang ?? Infinity) ? [p2, p1] : [p1, p2];
      const exempt = Boolean(haut.vide || bas.vide);
      const id = idMatchDe(premiere, tour, numero);
      const match = construireMatch(id, troisiemePlace ? 0 : tour, numero, haut, bas, exempt, resultat, departager);
      matchs.push({ ...match, premiere });
    }
    if (troisiemePlace) troisieme = matchs[0]!;
    else (premiere === 1 ? tours : classements).push({ taille: tour, matchs, premiere });
    if (tour === 2) continue;
    file.push({
      premiere,
      taille: tour / 2,
      places: matchs.map((m) => place(m.vainqueur, m.id, Boolean(m.haut.vide && m.bas.vide))),
    });
    if (premiere + tour / 2 <= derniere) {
      file.push({
        premiere: premiere + tour / 2,
        taille: tour / 2,
        places: matchs.map((m) => place(m.perdant, m.id, m.etat === 'exempt')),
      });
    }
  }
  // US-189 : la consolante reçoit les perdants du premier tour du tableau principal, sauf s'ils tirent déjà leurs
  // places (tableau des places d'en dessous tiré) ; elle se fixe quand ce tour est entièrement décidé.
  let consolante: TourTableau[] | null = null;
  const versPlaces = 1 + taille / 2 <= derniere;
  if (optionsDe(options).consolante && taille > 2 && !versPlaces) {
    const jouables = tours[0]!.matchs.filter((m) => m.etat !== 'exempt');
    const decides = jouables.every(matchDecide);
    const entrants = decides
      ? jouables
          .filter((m) => m.retrait?.tireurId !== m.perdant)
          .map((m) => place(m.perdant, m.id))
          .sort((a, b) => a.rang! - b.rang!)
      : null;
    const nombre = entrants ? entrants.length : jouables.length;
    if (nombre >= 2) {
      consolante = [];
      const tailleConsolante = tailleTableau(nombre);
      let places = placementFIE(tailleConsolante).map((rang) =>
        rang > nombre ? place(null, null, true) : entrants ? entrants[rang - 1]! : place(null, null),
      );
      for (let tour = tailleConsolante; tour >= 2; tour /= 2) {
        const matchs: MatchTableau[] = [];
        for (let numero = 1; numero <= tour / 2; numero += 1) {
          const [p1, p2] = [places[2 * numero - 2]!, places[2 * numero - 1]!];
          const debut = tour === tailleConsolante;
          const [haut, bas] = debut && (p1.rang ?? Infinity) > (p2.rang ?? Infinity) ? [p2, p1] : [p1, p2];
          const id = `c-${tour}-${numero}`;
          const match = construireMatch(
            id,
            tour,
            numero,
            haut,
            bas,
            Boolean(haut.vide || bas.vide),
            resultat,
            departager,
          );
          matchs.push({ ...match, consolante: true });
        }
        consolante.push({ taille: tour, matchs });
        places = matchs.map((m) => place(m.vainqueur, m.id, Boolean(m.haut.vide && m.bas.vide)));
      }
    }
  }
  const structure = { taille, tours, troisieme, classements, consolante };
  appliquerAppels(structure, etat.appels);
  return structure;
}

/** US-188 : la première place, la taille du tour et le numéro d'un identifiant de match (« 16-3 », « 3e », « p5-4-1 »). */
export function lireIdMatch(id: string): { premiere: number; taille: number; numero: number; consolante?: true } {
  if (id === MATCH_TROISIEME) return { premiere: 3, taille: 2, numero: 1 };
  // US-190 : un match de la consolante (« c-4-1 »).
  const consolante = /^c-([0-9]+)-([0-9]+)$/.exec(id);
  if (consolante) return { premiere: 1, taille: +consolante[1]!, numero: +consolante[2]!, consolante: true };
  const classement = /^p([0-9]+)-([0-9]+)-([0-9]+)$/.exec(id);
  if (classement) return { premiere: +classement[1]!, taille: +classement[2]!, numero: +classement[3]! };
  const [taille, numero] = id.split('-').map(Number);
  return { premiere: 1, taille: taille || 0, numero: numero || 0 };
}

/**
 * US-188 : d'où vient le tireur d'une place pas encore connue : le tour et le numéro du match qui le donnera, et s'il en
 * sortira perdant (il change alors de places : 3e place, tableaux de classement). Null au premier tour.
 */
export function origineDe(
  match: Pick<MatchTableau, 'premiere' | 'consolante'>,
  place: Pick<PlaceTableau, 'provenance'>,
): { taille: number; numero: number; perdant: boolean } | null {
  if (!place.provenance) return null;
  const source = lireIdMatch(place.provenance);
  // US-190 : un entrant de la consolante est un perdant du tableau principal.
  const versConsolante = Boolean(match.consolante) && !source.consolante;
  return {
    taille: source.taille,
    numero: source.numero,
    perdant: versConsolante || source.premiere !== (match.premiere ?? 1),
  };
}

/** US-188 : avancement d'un tableau de classement : matchs réglés sur matchs à tirer (exempts exclus). */
export function avancementGroupe(groupe: GroupeClassement): { regles: number; total: number } {
  const matchs = groupe.tours.flatMap((t) => t.matchs).filter((m) => m.etat !== 'exempt');
  return { regles: matchs.filter(matchDecide).length, total: matchs.length };
}

/** US-188 : un tableau de classement tel qu'il s'affiche : ses places et ses tours, du plus grand au plus petit. */
export interface GroupeClassement {
  premiere: number;
  derniere: number;
  tours: TourTableau[];
}

/** US-185 et US-188 : les tours de classement regroupés par tableau (places 5 à 8, 9 à 16…), dans l'ordre des places. */
export function groupesDeClassement(structure: StructureTableau): GroupeClassement[] {
  const groupes: GroupeClassement[] = [];
  for (let n = 4; n < structure.taille; n *= 2) {
    const premiere = n + 1;
    const derniere = 2 * n;
    const toursDuGroupe = (structure.classements ?? [])
      .filter((t) => t.premiere! >= premiere && t.premiere! <= derniere)
      .sort((a, b) => b.taille - a.taille || a.premiere! - b.premiere!);
    if (toursDuGroupe.length > 0) groupes.push({ premiere, derniere, tours: toursDuGroupe });
  }
  return groupes;
}

function construireMatch(
  id: string,
  tour: number,
  numero: number,
  haut: PlaceTableau,
  bas: PlaceTableau,
  exempt: boolean,
  resultat: (id: string, a: string | null, b: string | null) => ResultatTableau | null,
  departager = false,
): MatchTableau {
  const base = {
    id,
    tour,
    numero,
    haut,
    bas,
    touches: null,
    vainqueur: null,
    perdant: null,
    parPriorite: false,
    retrait: null,
    saisie: null,
    piste: null,
    enPiste: false,
    appeleA: null,
    regleLe: null,
  };
  if (exempt) {
    const qualifie = haut.tireurId ?? bas.tireurId;
    return { ...base, etat: 'exempt', vainqueur: qualifie };
  }
  if (haut.tireurId === null || bas.tireurId === null) return { ...base, etat: 'attente' };
  const r = resultat(id, haut.tireurId, bas.tireurId);
  if (!r && departager) {
    // US-158 CA-6 : le mieux classé après poules passe, sans score.
    const [vainqueur, perdant] = haut.rang! <= bas.rang! ? [haut, bas] : [bas, haut];
    return { ...base, etat: 'nonTire', vainqueur: vainqueur.tireurId, perdant: perdant.tireurId };
  }
  if (!r) return { ...base, etat: 'aTirer' };
  const touches =
    r.tireurA === haut.tireurId ? ([r.touchesA, r.touchesB] as const) : ([r.touchesB, r.touchesA] as const);
  return {
    ...base,
    etat: 'regle',
    touches,
    vainqueur: r.vainqueur,
    perdant: r.vainqueur === haut.tireurId ? bas.tireurId : haut.tireurId,
    parPriorite: r.parPriorite,
    retrait: r.retrait,
    saisie: r.saisie ?? null,
    regleLe: r.date,
  };
}

const memePaire = (r: Pick<ResultatTableau, 'tireurA' | 'tireurB'>, a: string, b: string) =>
  (r.tireurA === a && r.tireurB === b) || (r.tireurA === b && r.tireurB === a);

/**
 * US-110 : les deux places d'un match dans l'ordre d'affichage de la planche 11 : le meilleur rang en haut quand les deux
 * tireurs sont connus, sinon l'ordre du tableau ; les touches suivent.
 */
export function placesAffichees(match: Pick<MatchTableau, 'haut' | 'bas' | 'touches'>): {
  places: readonly [PlaceTableau, PlaceTableau];
  touches: readonly [number, number] | null;
} {
  const inverse = match.haut.rang !== null && match.bas.rang !== null && match.haut.rang > match.bas.rang;
  if (!inverse) return { places: [match.haut, match.bas], touches: match.touches };
  return {
    places: [match.bas, match.haut],
    touches: match.touches ? [match.touches[1], match.touches[0]] : null,
  };
}

/** Tous les matchs du tableau, tour par tour, puis la 3e place, puis les tableaux de classement (US-185). */
export function tousLesMatchs(structure: StructureTableau): MatchTableau[] {
  const matchs = structure.tours.flatMap((t) => t.matchs);
  const classements = (structure.classements ?? []).flatMap((t) => t.matchs);
  const consolante = (structure.consolante ?? []).flatMap((t) => t.matchs);
  return [...matchs, ...(structure.troisieme ? [structure.troisieme] : []), ...classements, ...consolante];
}

/** US-185 : le match est-il un match de classement (3e place comprise), tiré avec les touches de classement ? */
export const estMatchDeClassement = (match: Pick<MatchTableau, 'premiere'>) => (match.premiere ?? 1) > 1;

/** US-112 CA-3 : pistes et files ; le premier match non réglé de la file d'une piste est « en piste ». */
function appliquerAppels(structure: StructureTableau, appels: readonly AppelMatch[]) {
  const parId = new Map(tousLesMatchs(structure).map((m) => [m.id, m]));
  const finDuPrecedent = new Map<number, number>();
  const occupee = new Set<number>();
  // Dans l'ordre des appels, chaque piste sert ses matchs l'un après l'autre.
  for (const { match: id, piste, date } of appels) {
    const match = parId.get(id);
    if (!match || match.etat === 'exempt' || match.etat === 'attente') continue;
    match.piste = piste;
    match.appeleA = date;
    if (match.etat === 'nonTire') continue;
    if (match.etat === 'regle') {
      finDuPrecedent.set(piste, Math.max(finDuPrecedent.get(piste) ?? 0, match.regleLe ?? 0));
      continue;
    }
    if (occupee.has(piste)) continue;
    occupee.add(piste);
    match.enPiste = true;
    match.appeleA = Math.max(date, finDuPrecedent.get(piste) ?? 0);
  }
}

/** Le match d'identifiant `id`, ou null. */
export function matchDuTableau(structure: StructureTableau, id: string): MatchTableau | null {
  return tousLesMatchs(structure).find((m) => m.id === id) ?? null;
}

/** Les matchs qui reçoivent le vainqueur (ou le perdant) de `id` : le tour suivant, et la 3e place pour une demie. */
export function matchsSuivants(structure: StructureTableau, id: string): MatchTableau[] {
  return tousLesMatchs(structure).filter((m) => m.haut.provenance === id || m.bas.provenance === id);
}

/** Avancement d'un tour : matchs réglés sur matchs à tirer (les exempts ne comptent pas). */
export function avancementTour(tour: TourTableau): { regles: number; total: number } {
  const matchs = tour.matchs.filter((m) => m.etat !== 'exempt');
  return { regles: matchs.filter((m) => m.etat === 'regle').length, total: matchs.length };
}

/** CA-11 : tous les matchs du tableau sont-ils réglés (3e place comprise) ? */
export function tableauTermine(structure: StructureTableau): boolean {
  return tousLesMatchs(structure).every((m) => matchDecide(m) || m.etat === 'exempt');
}

/** Le contrôle d'un score du tableau : les touches, et le vainqueur désigné à égalité (US-111, US-106). */
export type ControleScoreTableau =
  | { ok: true; vainqueur: 'A' | 'B'; auTemps: boolean }
  | { ok: false; raison: 'HORS_BORNES' | 'PRIORITE_MANQUANTE' | 'PRIORITE_EN_TROP' };

/**
 * CA-6 : touches de 0 à `touches` ; une égalité exige un vainqueur par priorité, qui n'existe pas sans égalité. Un
 * vainqueur qui n'atteint pas `touches` gagne au temps.
 */
export function controleScoreTableau(
  touchesA: number,
  touchesB: number,
  touches: number,
  priorite: 'A' | 'B' | null,
): ControleScoreTableau {
  const bornees = [touchesA, touchesB].every((t) => Number.isInteger(t) && t >= 0 && t <= touches);
  if (!bornees) return { ok: false, raison: 'HORS_BORNES' };
  if (touchesA === touchesB) {
    if (!priorite) return { ok: false, raison: 'PRIORITE_MANQUANTE' };
    return { ok: true, vainqueur: priorite, auTemps: touchesA < touches };
  }
  if (priorite) return { ok: false, raison: 'PRIORITE_EN_TROP' };
  const vainqueur = touchesA > touchesB ? 'A' : 'B';
  return { ok: true, vainqueur, auTemps: Math.max(touchesA, touchesB) < touches };
}

/**
 * US-117 CA-2 et CA-4 : le score de deux boutons choisis sur le PC (0 à N−1, ou « V » = N touches). Deux « V » sont
 * refusés ; une égalité ou une victoire au temps se règlent ensuite par `controleScoreTableau`.
 */
export function scoreTableauDesBoutons(
  a: ChoixScore,
  b: ChoixScore,
  touches: number,
): { ok: true; touchesA: number; touchesB: number } | { ok: false; raison: 'DEUX_VAINQUEURS' } {
  if (a === 'V' && b === 'V') return { ok: false, raison: 'DEUX_VAINQUEURS' };
  return { ok: true, touchesA: a === 'V' ? touches : a, touchesB: b === 'V' ? touches : b };
}

/** Contexte des vérifications : l'état des poules, du tableau et la formule en vigueur. */
export interface ContexteTableau {
  poules: EtatPoules;
  tableau: EtatTableau;
  touchesPoules: number;
  touchesTableau: number;
  matchTroisieme: boolean;
  terminee: boolean;
  /** US-151 : en tableau direct (par équipes), les qualifiés rangés ; null quand le tableau suit les poules. */
  direct?: Qualifie[] | null;
  /** US-185 : places tirées de la formule ; absent : d'après `matchTroisieme`. */
  placesTirees?: PlacesTirees;
  /** US-185 CA-3 : touches des matchs de classement ; absent ou null : celles du tableau. */
  touchesClassement?: number | null;
  /** US-189 : la formule ouvre une consolante. */
  consolante?: boolean;
}

/** US-185 : les options du tableau que la formule du contexte demande. */
export const optionsDuContexte = (contexte: ContexteTableau): OptionsTableau => ({
  placesTirees: contexte.placesTirees ?? (contexte.matchTroisieme ? 4 : 2),
  consolante: contexte.consolante ?? false,
});

/** US-185 CA-3 : les touches d'un match : celles de classement pour un match de classement, sinon celles du tableau. */
export const touchesDuMatch = (
  contexte: Pick<ContexteTableau, 'touchesTableau' | 'touchesClassement'>,
  match: Pick<MatchTableau, 'premiere' | 'consolante'>,
): number =>
  // US-189 CA-4 : la consolante se tire aussi avec les touches de classement.
  estMatchDeClassement(match) || match.consolante
    ? (contexte.touchesClassement ?? contexte.touchesTableau)
    : contexte.touchesTableau;

/** US-151 : les qualifiés du tableau : le rang des équipes en tableau direct, sinon le classement des poules. */
const qualifiesDuContexte = (contexte: ContexteTableau): Qualifie[] =>
  contexte.direct ?? qualifiesDesPoules(contexte.poules, contexte.touchesPoules);

/** US-151 : le tableau peut-il se créer ? En tableau direct, sans poules ; sinon, une fois les poules terminées. */
const pretPourLeTableau = (contexte: ContexteTableau): boolean =>
  Boolean(contexte.direct) || poulesTerminees(contexte.poules, contexte.touchesPoules);

/** CA-2 : la création du tableau est-elle recevable ? */
export function verifierCreationTableau(
  contexte: ContexteTableau,
  { qualifies, anticipe }: DonneesTableauCree,
): ErreurTableau | null {
  if (contexte.terminee) return 'EPREUVE_TERMINEE';
  if (contexte.tableau.qualifies) return 'TABLEAU_EXISTE';
  // US-158 CA-1 : créé par anticipation, il suffit que les poules soient lancées.
  const anticipable = anticipe === true && contexte.poules.lancees;
  if (!pretPourLeTableau(contexte) && !anticipable) return 'POULES_NON_TERMINEES';
  const attendus = qualifiesDuContexte(contexte);
  if (attendus.length < 2) return 'QUALIFIES_INSUFFISANTS';
  if (attendus.length > TAILLE_MAX_TABLEAU) return 'TABLEAU_TROP_GRAND';
  if (!Array.isArray(qualifies) || qualifies.length !== attendus.length) return 'QUALIFIES_INVALIDES';
  if (new Set(qualifies).size !== qualifies.length) return 'QUALIFIES_INVALIDES';
  const rang = new Map(attendus.map((q) => [q.tireurId, q.rang]));
  if (qualifies.some((id) => !rang.has(id))) return 'QUALIFIES_INVALIDES';
  // L'ordre respecte le classement : seuls les ex aequo peuvent changer de place entre eux.
  for (let i = 1; i < qualifies.length; i += 1) {
    if (rang.get(qualifies[i - 1]!)! > rang.get(qualifies[i]!)!) return 'QUALIFIES_INVALIDES';
  }
  return null;
}

/**
 * US-109 CA-6 et US-115 CA-6 : où en est le tableau pour le bandeau « Prochaine étape » : à créer (poules terminées, au
 * moins 2 qualifiés), à terminer (tous les matchs réglés, ou un seul qualifié), sinon null.
 */
export function situationDuTableau(contexte: ContexteTableau): 'aCreer' | 'aTerminer' | null {
  if (contexte.terminee || !pretPourLeTableau(contexte)) return null;
  const structure = structureTableau(contexte.tableau, optionsDuContexte(contexte));
  if (structure) return tableauTermine(structure) ? 'aTerminer' : null;
  // US-151 : en tableau direct, rien à proposer tant qu'il n'y a pas deux équipes complètes.
  if (contexte.direct) return contexte.direct.length >= 2 ? 'aCreer' : null;
  return qualifiesDuContexte(contexte).length >= 2 ? 'aCreer' : 'aTerminer';
}

/** CA-4 : une fois le tableau créé, les poules sont figées. */
export const verifierPoulesFigees = (tableau: EtatTableau): ErreurTableau | null =>
  tableau.qualifies ? 'TABLEAU_CREE' : null;

function preambule(contexte: ContexteTableau): { structure: StructureTableau } | ErreurTableau {
  if (contexte.terminee) return 'EPREUVE_TERMINEE';
  const structure = structureTableau(contexte.tableau, optionsDuContexte(contexte));
  return structure ? { structure } : 'TABLEAU_ABSENT';
}

/** CA-7 : un match réglé ne se corrige que tant que les matchs qui en dépendent ne sont pas réglés. */
function suivantRegle(structure: StructureTableau, id: string): boolean {
  if (matchsSuivants(structure, id).some((m) => m.etat === 'regle')) return true;
  // US-189 : la consolante est placée d'après tous les perdants du premier tour ; un de ses matchs réglé les fige.
  const premierTour = structure.tours[0]?.matchs.some((m) => m.id === id) ?? false;
  return premierTour && (structure.consolante ?? []).some((t) => t.matchs.some((m) => m.etat === 'regle'));
}

/** CA-5 : appeler un match sur une piste, ou lui retirer sa piste. */
export function verifierAppel(contexte: ContexteTableau, { match, piste }: DonneesMatchTableauAppele) {
  const debut = preambule(contexte);
  if (typeof debut === 'string') return debut;
  const m = matchDuTableau(debut.structure, match);
  if (!m || m.etat === 'exempt') return 'MATCH_INCONNU';
  if (m.etat === 'attente') return 'MATCH_NON_PRET';
  if (m.etat === 'regle') return 'MATCH_REGLE';
  if (piste !== null && !(Number.isInteger(piste) && piste >= 1 && piste <= PISTE_MAX)) return 'PISTE_INVALIDE';
  return null;
}

/** CA-6 et CA-7 : saisir ou corriger le score d'un match du tableau. */
export function verifierScoreTableau(contexte: ContexteTableau, donnees: DonneesScoreTableau): ErreurTableau | null {
  const debut = preambule(contexte);
  if (typeof debut === 'string') return debut;
  const m = matchDuTableau(debut.structure, donnees.match);
  if (!m || m.etat === 'exempt') return 'MATCH_INCONNU';
  if (m.etat === 'attente') return 'MATCH_NON_PRET';
  const { tireurA, tireurB, touchesA, touchesB, parPriorite } = donnees;
  if (tireurA === tireurB || !memePaire({ tireurA, tireurB }, m.haut.tireurId!, m.bas.tireurId!)) {
    return 'MATCH_INCONNU';
  }
  if (m.etat === 'regle') {
    if (m.retrait) return 'MATCH_REGLE';
    if (suivantRegle(debut.structure, m.id)) return 'MATCH_SUIVANT_REGLE';
  }
  if (parPriorite !== undefined && parPriorite !== tireurA && parPriorite !== tireurB) return 'SCORE_INVALIDE';
  const priorite = parPriorite === undefined ? null : parPriorite === tireurA ? 'A' : 'B';
  return controleScoreTableau(touchesA, touchesB, touchesDuMatch(contexte, m), priorite).ok ? null : 'SCORE_INVALIDE';
}

/** CA-8 : retirer un tireur d'un match du tableau. */
export function verifierRetraitTableau(contexte: ContexteTableau, { match, tireurId, motif }: DonneesRetraitTableau) {
  const debut = preambule(contexte);
  if (typeof debut === 'string') return debut;
  if (!(MOTIFS_RETRAIT as readonly string[]).includes(motif)) return 'MOTIF_INVALIDE';
  const m = matchDuTableau(debut.structure, match);
  if (!m || m.etat === 'exempt') return 'MATCH_INCONNU';
  if (m.etat === 'attente') return 'MATCH_NON_PRET';
  if (m.etat === 'regle') return 'MATCH_REGLE';
  return m.haut.tireurId === tireurId || m.bas.tireurId === tireurId ? null : 'MATCH_INCONNU';
}

/** CA-8 : annuler un retrait, aux mêmes conditions qu'une correction. */
export function verifierAnnulationRetraitTableau(
  contexte: ContexteTableau,
  { match }: DonneesAnnulationRetraitTableau,
) {
  const debut = preambule(contexte);
  if (typeof debut === 'string') return debut;
  const m = matchDuTableau(debut.structure, match);
  if (!m || !m.retrait) return 'RETRAIT_ABSENT';
  return suivantRegle(debut.structure, m.id) ? 'MATCH_SUIVANT_REGLE' : null;
}

/** CA-9 : désactiver le match pour la 3e place n'est plus possible une fois ce match réglé. */
export function verifierDesactivationTroisieme(tableau: EtatTableau): ErreurTableau | null {
  return tableau.resultats.some((r) => r.match === MATCH_TROISIEME) ? 'TROISIEME_PLACE_REGLEE' : null;
}

/** US-185 : les matchs à tirer (hors exempts) d'une structure, par identifiant. */
const matchsJouables = (structure: StructureTableau | null) =>
  new Map((structure ? tousLesMatchs(structure) : []).filter((m) => m.etat !== 'exempt').map((m) => [m.id, m]));

/**
 * US-185 CA-8 : réduire les places tirées (ou retirer la 3e place) n'est possible que si aucun des matchs qui
 * disparaissent n'est réglé. Seule la 3e place en cause : l'ancien refus d'US-108 CA-9.
 */
export function verifierChangementPlaces(
  tableau: EtatTableau,
  avant: boolean | OptionsTableau,
  apres: boolean | OptionsTableau,
): ErreurTableau | null {
  const nouveaux = matchsJouables(structureTableau(tableau, apres));
  const perdus = [...matchsJouables(structureTableau(tableau, avant)).values()].filter(
    (m) => !nouveaux.has(m.id) && m.etat === 'regle',
  );
  if (perdus.length === 0) return null;
  if (perdus.every((m) => m.consolante)) return 'CONSOLANTE_TIREE';
  return perdus.every((m) => m.id === MATCH_TROISIEME) ? 'TROISIEME_PLACE_REGLEE' : 'PLACES_DEJA_TIREES';
}

/** US-185 CA-8 : la plus petite valeur de places tirées encore permise, vu les matchs de classement déjà réglés. */
export function placesTireesMinimales(tableau: EtatTableau, actuelles: OptionsTableau): PlacesTirees {
  const taille = tableau.qualifies ? tailleTableau(tableau.qualifies.length) : 2;
  return placesTireesUtiles(taille).find((p) => !verifierChangementPlaces(tableau, actuelles, { placesTirees: p }))!;
}

/** US-185 CA-10 et US-187 : l'effet d'un changement d'options sur les matchs du tableau. */
export interface EffetChangement {
  /** Matchs à tirer qui apparaissent, et ceux d'entre eux dont les deux tireurs sont déjà connus. */
  ajoutes: number;
  aTirerTout: number;
  /** Matchs qui disparaissent. */
  retires: number;
  /** US-187 : la part de la consolante dans les matchs ajoutés et retirés. */
  ajoutesConsolante: number;
  retiresConsolante: number;
  /** Matchs pas encore décidés, avant et après le changement. */
  restantsAvant: number;
  restantsApres: number;
}

const restants = (matchs: Map<string, MatchTableau>) => [...matchs.values()].filter((m) => !matchDecide(m)).length;

/** US-185 CA-10 : ce que change le passage des options `avant` aux options `apres`. */
export function effetChangement(
  tableau: EtatTableau,
  avant: boolean | OptionsTableau,
  apres: boolean | OptionsTableau,
): EffetChangement {
  const a = matchsJouables(structureTableau(tableau, avant));
  const b = matchsJouables(structureTableau(tableau, apres));
  const ajoutes = [...b.values()].filter((m) => !a.has(m.id));
  const retires = [...a.values()].filter((m) => !b.has(m.id));
  return {
    ajoutes: ajoutes.length,
    aTirerTout: ajoutes.filter((m) => m.etat === 'aTirer').length,
    retires: retires.length,
    ajoutesConsolante: ajoutes.filter((m) => m.consolante).length,
    retiresConsolante: retires.filter((m) => m.consolante).length,
    restantsAvant: restants(a),
    restantsApres: restants(b),
  };
}

/** US-185 CA-10 : un tableau fictif de `nombre` qualifiés, pour compter les matchs avant la création du tableau. */
export const tableauPrevu = (nombre: number): EtatTableau => ({
  qualifies: Array.from({ length: nombre }, (_, i) => `prevu-${i + 1}`),
  resultats: [],
  appels: [],
});

/** US-186 CA-2 : nombre de matchs à tirer d'une structure (tableau principal, 3e place, classements). */
export function nombreDeMatchs(structure: StructureTableau): {
  tableau: number;
  classement: number;
  consolante: number;
} {
  const jouables = tousLesMatchs(structure).filter((m) => m.etat !== 'exempt');
  const consolante = jouables.filter((m) => m.consolante).length;
  const classement = jouables.filter((m) => !m.consolante && estMatchDeClassement(m)).length;
  return { tableau: jouables.length - classement - consolante, classement, consolante };
}

/**
 * US-189 CA-2 et US-190 CA-1 : la consolante prévue : ses entrants (les éliminés du premier tour, ou leur nombre avant
 * qu'il soit joué) et la taille de son tableau ; null si elle est sans objet (moins de 2 entrants, ou des places tirées
 * qui couvrent déjà ce tour).
 */
export function consolantePrevue(
  tableau: EtatTableau,
  options: OptionsTableau,
): { entrants: number; taille: number; premierTour: number } | null {
  const structure = structureTableau(tableau, { ...options, consolante: true });
  if (!structure?.consolante) return null;
  const premier = structure.consolante[0]!;
  const entrants = premier.matchs.flatMap((m) => [m.haut, m.bas]).filter((p) => !p.vide).length;
  return { entrants, taille: premier.taille, premierTour: structure.tours[0]!.taille };
}

/** US-189 CA-5 : une ligne du classement de la consolante. */
export interface LigneClassementConsolante {
  tireurId: string;
  /** Place ; null tant qu'elle n'est pas acquise. */
  place: number | null;
  exaequo: boolean;
  /** Taille du tour de la consolante où il a été éliminé (1 : vainqueur), null s'il est en lice. */
  elimineAu: number | null;
  /** Rang après poules. */
  rang: number;
}

/**
 * US-189 CA-5 : classement de la consolante : 1er, 2e, 3es ex æquo, puis les éliminés de chaque tour par rang après
 * poules, une fois le tour terminé. Il ne compte pas dans le classement final.
 */
export function classementConsolante(structure: StructureTableau): LigneClassementConsolante[] {
  const tours = structure.consolante ?? [];
  const lignes = new Map<string, LigneClassementConsolante>();
  for (const p of tours[0]?.matchs.flatMap((m) => [m.haut, m.bas]) ?? []) {
    if (p.tireurId)
      lignes.set(p.tireurId, { tireurId: p.tireurId, place: null, exaequo: false, elimineAu: null, rang: p.rang! });
  }
  for (const tour of tours) {
    const termine = tour.matchs.every((m) => matchDecide(m) || m.etat === 'exempt');
    const perdants = tour.matchs
      .filter(matchDecide)
      .map((m) => lignes.get(m.perdant!)!)
      .sort((a, b) => a.rang - b.rang);
    for (const l of perdants) l.elimineAu = tour.taille;
    if (tour.taille === 2) {
      const [finale] = tour.matchs;
      if (finale && matchDecide(finale)) {
        const vainqueur = lignes.get(finale.vainqueur!)!;
        vainqueur.place = 1;
        vainqueur.elimineAu = 1;
        lignes.get(finale.perdant!)!.place = 2;
      }
      continue;
    }
    if (!termine) continue;
    perdants.forEach((l, i) => {
      l.place = tour.taille === 4 ? 3 : tour.taille / 2 + 1 + i;
      l.exaequo = tour.taille === 4 && perdants.length > 1;
    });
  }
  const ordre = (l: LigneClassementConsolante) => l.place ?? (l.elimineAu === null ? 0 : l.elimineAu / 2 + 0.5);
  return [...lignes.values()].sort((a, b) => ordre(a) - ordre(b) || a.rang - b.rang);
}

/** CA-11 : terminer l'épreuve, une fois tous les matchs réglés (ou les poules terminées avec un seul qualifié). */
export function verifierFinEpreuve(
  contexte: ContexteTableau,
  { anticipe }: DonneesEpreuveTerminee = {},
): ErreurTableau | null {
  if (contexte.terminee) return 'EPREUVE_TERMINEE';
  const structure = structureTableau(contexte.tableau, optionsDuContexte(contexte));
  // US-158 CA-5 : par anticipation, dès que le tableau existe.
  if (anticipe === true) return structure ? null : 'TABLEAU_ABSENT';
  if (structure) return tableauTermine(structure) ? null : 'MATCHS_A_REGLER';
  const seul = pretPourLeTableau(contexte) && qualifiesDuContexte(contexte).length <= 1;
  return seul ? null : 'MATCHS_A_REGLER';
}

/** Le tableau après un score saisi (correction comprise) : il remplace le résultat du même match. */
export function resultatsApresScore(
  resultats: readonly ResultatTableau[],
  donnees: DonneesScoreTableau,
  date: number,
): ResultatTableau[] {
  const { match, tireurA, tireurB, touchesA, touchesB, parPriorite, saisie } = donnees;
  const vainqueur = parPriorite ?? (touchesA > touchesB ? tireurA : tireurB);
  const resultat: ResultatTableau = {
    match,
    tireurA,
    tireurB,
    touchesA,
    touchesB,
    vainqueur,
    parPriorite: parPriorite !== undefined,
    retrait: null,
    date,
    ...(saisie ? { saisie } : {}),
  };
  return [...resultats.filter((r) => r.match !== match), resultat];
}

/** Le tableau après un retrait : le match est réglé en faveur de l'adversaire, sans touches enregistrées. */
export function resultatsApresRetrait(
  etat: EtatTableau,
  { match, tireurId, motif }: DonneesRetraitTableau,
  options: boolean | OptionsTableau,
  date: number,
): ResultatTableau[] {
  const m = matchDuTableau(structureTableau(etat, options)!, match)!;
  const adversaire = m.haut.tireurId === tireurId ? m.bas.tireurId! : m.haut.tireurId!;
  const resultat: ResultatTableau = {
    match,
    tireurA: tireurId,
    tireurB: adversaire,
    touchesA: 0,
    touchesB: 0,
    vainqueur: adversaire,
    parPriorite: false,
    retrait: { tireurId, motif },
    date,
  };
  return [...etat.resultats.filter((r) => r.match !== match), resultat];
}

/** L'appel d'un match remplace le précédent et prend place en fin de file ; `piste: null` le retire. */
export function appelsApres(appels: readonly AppelMatch[], { match, piste }: DonneesMatchTableauAppele, date: number) {
  const autres = appels.filter((a) => a.match !== match);
  return piste === null ? autres : [...autres, { match, piste, date }];
}

/** US-112 CA-1 : la plus petite piste libre parmi `pistes`, ou, toutes occupées, celle occupée depuis le plus longtemps. */
export function pisteProposee(
  structure: StructureTableau,
  pistes: readonly number[],
): { piste: number; occupee: boolean } | null {
  if (pistes.length === 0) return null;
  const occupation = new Map<number, number>();
  for (const m of tousLesMatchs(structure)) {
    if (m.piste === null || m.etat === 'regle') continue;
    occupation.set(m.piste, Math.min(occupation.get(m.piste) ?? Infinity, m.appeleA ?? Infinity));
  }
  const libre = [...pistes].sort((a, b) => a - b).find((p) => !occupation.has(p));
  if (libre !== undefined) return { piste: libre, occupee: false };
  const [premiere] = [...pistes].sort((a, b) => occupation.get(a)! - occupation.get(b)! || a - b);
  return { piste: premiere!, occupee: true };
}

/** Une ligne du classement final (CA-10). */
export interface LigneClassementFinal {
  tireurId: string;
  /** Place ; null pour un tireur encore en lice, exclu ou non qualifié. */
  place: number | null;
  exaequo: boolean;
  /** Taille du tour où il a été éliminé (2 = finale, 1 = vainqueur), null s'il est en lice ou non qualifié. */
  elimineAu: number | null;
  /** Rang après poules (ordre du tableau), null pour un non-qualifié. */
  rang: number | null;
  /** 'elimine' : éliminé dans un tour pas encore terminé, sa place n'est pas encore connue. */
  etat: 'classe' | 'elimine' | 'enLice' | 'exclusion' | 'nonQualifie';
  /** Motif du retrait pendant le tableau (abandon, forfait) ou des poules. */
  retrait: MotifRetrait | null;
  /** US-185 : le match de classement qui a donné sa place (premiere place et taille du tour), s'il y en a un. */
  tourDeClassement?: { premiere: number; taille: number };
}

/**
 * CA-10 : classement final. 1er, 2e, puis 3e et 4e (match pour la 3e place) ou deux 3es ; les autres éliminés d'un même
 * tour prennent les places suivantes dans l'ordre de leur rang après poules, une fois le tour terminé. Un exclu n'est
 * pas classé ; les tireurs retirés des poules sont en fin, « non qualifiés ».
 *
 * US-185 CA-6 : avec des places tirées, chaque match d'un tour de deux (finale d'un tableau de classement) donne deux
 * places ; les perdants d'un tour dont le tableau des places d'en dessous n'est pas tiré prennent ces places par rang.
 */
export function classementFinal(
  poules: EtatPoules,
  tableau: EtatTableau,
  touchesPoules: number,
  options: boolean | OptionsTableau,
  /** US-151 : en tableau direct, les équipes rangées (sans tableau encore créé). */
  direct: readonly Qualifie[] | null = null,
): LigneClassementFinal[] {
  const lignesPoules = classementDesPoules(poules, touchesPoules);
  const nonQualifies: LigneClassementFinal[] = lignesPoules
    .filter((l) => l.retrait !== null)
    .map((l) => ({
      tireurId: l.tireurId,
      place: null,
      exaequo: false,
      elimineAu: null,
      rang: null,
      etat: 'nonQualifie',
      retrait: l.retrait,
    }));
  const structure = structureTableau(tableau, options);
  if (!structure) {
    // Sans tableau : le seul qualifié, s'il y en a un et que les poules sont terminées, est 1er.
    const qualifies = direct ?? qualifiesDesPoules(poules, touchesPoules);
    const termine = (direct !== null || poulesTerminees(poules, touchesPoules)) && qualifies.length === 1;
    const lignes: LigneClassementFinal[] = qualifies.map((q) => ({
      tireurId: q.tireurId,
      place: termine ? 1 : null,
      exaequo: false,
      elimineAu: termine ? 1 : null,
      rang: q.rang,
      etat: termine ? 'classe' : 'enLice',
      retrait: null,
    }));
    return [...lignes, ...nonQualifies];
  }
  const qualifies = tableau.qualifies!;
  const rang = (id: string) => qualifies.indexOf(id) + 1;
  const exclus: LigneClassementFinal[] = [];
  const classes: LigneClassementFinal[] = [];
  const places = new Map<string, LigneClassementFinal>();
  const ligne = (tireurId: string, elimineAu: number | null, retrait: MotifRetrait | null): LigneClassementFinal => ({
    tireurId,
    place: null,
    exaequo: false,
    elimineAu,
    rang: rang(tireurId),
    etat: 'enLice',
    retrait,
  });
  for (const id of qualifies) places.set(id, ligne(id, null, null));

  const tours: TourTableau[] = [
    ...structure.tours,
    ...(structure.troisieme ? [{ taille: 2, matchs: [structure.troisieme], premiere: 3 }] : []),
    ...(structure.classements ?? []),
  ];
  const existe = new Set(tours.map((t) => `${t.premiere ?? 1}/${t.taille}`));
  const exclusion = (m: MatchTableau, id: string) => m.retrait?.tireurId === id && m.retrait.motif === 'exclusion';
  const classer = (l: LigneClassementFinal, place: number, tour: TourTableau) => {
    if (l.etat === 'exclusion') return;
    l.place = place;
    l.etat = 'classe';
    if ((tour.premiere ?? 1) > 1) l.tourDeClassement = { premiere: tour.premiere!, taille: tour.taille };
  };
  for (const tour of tours) {
    const premiere = tour.premiere ?? 1;
    const principal = premiere === 1;
    const termine = tour.matchs.every((m) => matchDecide(m) || m.etat === 'exempt');
    const decides = tour.matchs.filter(matchDecide);
    for (const m of decides) {
      const l = places.get(m.perdant!)!;
      // Au tableau principal, le tour d'élimination et le motif ; partout, une exclusion écarte du classement.
      if (principal) {
        l.elimineAu = tour.taille;
        l.retrait = m.retrait?.tireurId === m.perdant ? m.retrait.motif : null;
        l.etat = 'elimine';
      }
      if (exclusion(m, m.perdant!)) {
        l.etat = 'exclusion';
        l.retrait = 'exclusion';
      }
    }
    // Un tour de deux (finale d'un tableau) : le vainqueur prend la première place, le perdant la suivante.
    if (tour.taille === 2) {
      const [m] = tour.matchs;
      if (m && matchDecide(m)) {
        const vainqueur = places.get(m.vainqueur!)!;
        if (principal) vainqueur.elimineAu = 1;
        classer(vainqueur, premiere, tour);
        classer(places.get(m.perdant!)!, premiere + 1, tour);
      } else if (m?.etat === 'exempt' && m.vainqueur) {
        classer(places.get(m.vainqueur)!, premiere, tour);
      }
      continue;
    }
    // Les perdants continuent dans le tableau des places d'en dessous, s'il est tiré.
    if (existe.has(`${premiere + tour.taille / 2}/${tour.taille / 2}`) || !termine) continue;
    const aClasser = decides
      .map((m) => places.get(m.perdant!)!)
      .filter((l) => l.etat !== 'exclusion')
      .sort((a, b) => a.rang! - b.rang!);
    // Demi-finales sans match pour la 3e place : 3es ex aequo.
    if (principal && tour.taille === 4) {
      for (const l of aClasser) {
        classer(l, 3, tour);
        l.exaequo = aClasser.length > 1;
      }
      continue;
    }
    aClasser.forEach((l, i) => classer(l, premiere + tour.taille / 2 + i, tour));
  }
  for (const l of places.values()) (l.etat === 'exclusion' ? exclus : classes).push(l);
  // Un tireur sans place se range à la meilleure place qu'il peut encore obtenir : en lice, devant ; éliminé dans un
  // tour en cours, avec ce tour (US-115 CA-4).
  const ordre = (l: LigneClassementFinal) => l.place ?? (l.etat === 'enLice' ? 0 : (l.elimineAu ?? Infinity) / 2 + 0.5);
  classes.sort((a, b) => ordre(a) - ordre(b) || a.rang! - b.rang!);
  exclus.sort((a, b) => a.rang! - b.rang!);
  return [...classes, ...exclus, ...nonQualifies];
}
