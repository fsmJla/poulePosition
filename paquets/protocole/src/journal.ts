// Format du journal d'une épreuve (docs/protocole.md, US-021) : enveloppe versionnée des événements, partagée par
// le PC pilote (IndexedDB) et le serveur (réplication, US-022). Un ancien format est migré à la lecture, sans réécrire
// le journal (ADR-0001).
import { MOTIFS_REFUS_SAISIE, type Evenement } from '@poule-position/domaine';
import { aExactementLesChamps, estRattachement, estTexteOuNull } from './validation';

/** Version courante du format des événements. */
export const VERSION_JOURNAL = 1;

/** Passage d'un événement de la version `n` (la clé) à la version `n + 1`. */
export type Migrations = Readonly<Record<number, (ancien: Record<string, unknown>) => Record<string, unknown>>>;

/** Aucune migration tant que le format n'a pas changé. */
export const MIGRATIONS: Migrations = {};

const CHAMPS = ['epreuveId', 'clubId', 'seq', 'version', 'date', 'auteur', 'source', 'type', 'donnees'];

/** Événement lu depuis le stockage ou le réseau, migré vers la version courante ; null s'il est illisible. */
export function lireEvenement(brut: unknown, migrations: Migrations = MIGRATIONS): Evenement | null {
  let objet = aExactementLesChamps(brut, CHAMPS);
  while (objet && typeof objet.version === 'number' && objet.version < VERSION_JOURNAL) {
    const migrer = migrations[objet.version];
    objet = migrer ? aExactementLesChamps(migrer(objet), CHAMPS) : null;
  }
  return objet && estEvenement(objet) ? objet : null;
}

function estEvenement(objet: Record<string, unknown>): objet is Evenement {
  const { epreuveId, clubId, seq, version, date, auteur, source } = objet;
  return (
    [epreuveId, clubId, auteur].every((texte) => typeof texte === 'string' && texte !== '') &&
    Number.isInteger(seq) &&
    (seq as number) >= 1 &&
    version === VERSION_JOURNAL &&
    Number.isFinite(date) &&
    source === 'clavier' &&
    donneesValides(objet.type, objet.donnees)
  );
}

const CHAMPS_EPREUVE = [
  'nom',
  'arme',
  'typeEpreuve',
  'categorie',
  'sexe',
  'date',
  'horaires',
  'lieu',
  'commentaire',
  'rattachement',
];

const estTexte = (valeur: unknown) => typeof valeur === 'string';

/** Forme de chaque champ (US-025) ; les valeurs (arme connue, horaires cohérents…) sont des règles du domaine. */
const FORMES: Record<string, (valeur: unknown) => boolean> = {
  nom: estTexte,
  arme: estTexte,
  typeEpreuve: estTexte,
  categorie: estTexteOuNull,
  sexe: estTexteOuNull,
  date: estTexteOuNull,
  lieu: estTexteOuNull,
  commentaire: estTexteOuNull,
  horaires: (valeur) => {
    const horaires = aExactementLesChamps(valeur, ['appel', 'scratch', 'debutPoules']);
    return horaires !== null && Object.values(horaires).every(estTexteOuNull);
  },
  rattachement: estRattachement,
};

/** Forme de chaque réglage de `FormuleModifiee` (US-028) ; les bornes sont des règles du domaine. */
const FORMES_FORMULE: Record<string, (valeur: unknown) => boolean> = {
  touchesPoules: Number.isInteger,
  touchesTableau: Number.isInteger,
  matchTroisieme: (valeur) => typeof valeur === 'boolean',
  // US-185 : places tirées (un entier ou « toutes ») et touches des matchs de classement (un entier, ou null).
  placesTirees: (valeur) => Number.isInteger(valeur) || valeur === 'toutes',
  touchesClassement: (valeur) => valeur === null || Number.isInteger(valeur),
  // US-189 : la consolante, un booléen.
  consolante: (valeur) => typeof valeur === 'boolean',
  // US-149 : déroulé d'une épreuve par équipes ; les valeurs permises sont une règle du domaine.
  deroule: (valeur) => typeof valeur === 'string',
  // US-161 : temps de match, un objet aux cinq champs ; les bornes sont des règles du domaine.
  temps: (valeur) => {
    const temps = aExactementLesChamps(valeur, ['poules', 'periode', 'periodes', 'repos', 'relais']);
    return (
      temps !== null &&
      Object.entries(temps).every(([champ, v]) => Number.isInteger(v) || (champ === 'periodes' && v === null))
    );
  },
};

const estBooleen = (valeur: unknown) => typeof valeur === 'boolean';

/** Forme de chaque réglage de `ParametresModifies` (US-032) ; les valeurs permises sont des règles du domaine. */
const FORMES_PARAMETRES: Record<string, (valeur: unknown) => boolean> = {
  arbitreSaisitScores: estBooleen,
  arbitreDeplace: estBooleen,
  tireurSaisitPoule: estBooleen,
  tireurSaisitTableau: estBooleen,
  correctionScore: estTexte,
  prenomInitiale: estBooleen,
  // US-183 : la couleur de l'épreuve (rang dans la palette), ou null pour la couleur automatique.
  couleur: (valeur) => valeur === null || Number.isInteger(valeur),
};

/** US-081 : forme des données des événements d'inscription ; les règles (longueurs, bornes) sont celles du domaine. */
const estEntier = (valeur: unknown) => Number.isInteger(valeur);
const FORMES_TIREUR: Record<string, (valeur: unknown) => boolean> = {
  nom: estTexte,
  prenom: estTexte,
  club: (valeur) => typeof valeur === 'string',
  classement: (valeur) => valeur === null || estEntier(valeur),
  licence: (valeur) => valeur === null || typeof valeur === 'string',
};

function donneesTireurValides(type: unknown, donnees: unknown): boolean {
  if (donnees === null || typeof donnees !== 'object' || Array.isArray(donnees)) return false;
  const objet = donnees as Record<string, unknown>;
  if (!estTexte(objet.tireurId)) return false;
  const autres = Object.keys(objet).filter((nom) => nom !== 'tireurId');
  if (type === 'TireurRetire') return autres.length === 0;
  if (type === 'PresenceModifiee') {
    return (
      estBooleen(objet.present) &&
      autres.every((nom) => nom === 'present' || (nom === 'heure' && estTexte(objet.heure)))
    );
  }
  const champsValides = autres.every((nom) => Object.hasOwn(FORMES_TIREUR, nom) && FORMES_TIREUR[nom]!(objet[nom]));
  if (type === 'TireurModifie') return autres.length > 0 && champsValides;
  // TireurInscrit : nom, prénom et club obligatoires ; classement et licence facultatifs, jamais null.
  return (
    champsValides &&
    ['nom', 'prenom', 'club'].every((nom) => Object.hasOwn(objet, nom)) &&
    objet.classement !== null &&
    objet.licence !== null
  );
}

/** US-085 : forme des données des événements des poules ; les règles sont celles du domaine. */
const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  valeur !== null && typeof valeur === 'object' && !Array.isArray(valeur);
const aSeulement = (objet: Record<string, unknown>, permis: readonly string[]) =>
  Object.keys(objet).every((nom) => permis.includes(nom));
const estPoule = (valeur: unknown) =>
  estObjet(valeur) &&
  aSeulement(valeur, ['numero', 'piste', 'tireurIds']) &&
  estEntier(valeur.numero) &&
  estEntier(valeur.piste) &&
  Array.isArray(valeur.tireurIds) &&
  valeur.tireurIds.every(estTexte);

function donneesPoulesValides(type: unknown, donnees: unknown): boolean {
  if (!estObjet(donnees)) return false;
  if (type === 'PoulesLancees') return Object.keys(donnees).length === 0;
  if (type === 'PoulesComposees') {
    return aSeulement(donnees, ['poules']) && Array.isArray(donnees.poules) && donnees.poules.every(estPoule);
  }
  if (type === 'ScorePouleSaisi') {
    return (
      aSeulement(donnees, [
        'poule',
        'tireurA',
        'tireurB',
        'touchesA',
        'touchesB',
        'auTemps',
        'parPriorite',
        'saisie',
      ]) &&
      (donnees.saisie === undefined || origineSaisieValide(donnees.saisie)) &&
      (donnees.parPriorite === undefined || estTexte(donnees.parPriorite)) &&
      estEntier(donnees.poule) &&
      estTexte(donnees.tireurA) &&
      estTexte(donnees.tireurB) &&
      estEntier(donnees.touchesA) &&
      estEntier(donnees.touchesB) &&
      (donnees.auTemps === undefined || estBooleen(donnees.auTemps))
    );
  }
  if (type === 'TireurRetireDesPoules') {
    return aSeulement(donnees, ['tireurId', 'motif']) && estTexte(donnees.tireurId) && estTexte(donnees.motif);
  }
  return aSeulement(donnees, ['tireurId']) && estTexte(donnees.tireurId);
}

/** Les données sans un champ facultatif, pour vérifier les autres champs exactement. */
const sansLeChamp = (objet: Record<string, unknown>, champ: string) =>
  Object.fromEntries(Object.entries(objet).filter(([nom]) => nom !== champ));

const TYPES_POULES = [
  'PoulesComposees',
  'PoulesLancees',
  'ScorePouleSaisi',
  'TireurRetireDesPoules',
  'RetraitDesPoulesAnnule',
];

/** US-158 : le champ facultatif `anticipe` vaut `true` quand il est présent. */
const anticipeValide = (donnees: Record<string, unknown>) =>
  donnees.anticipe === undefined || donnees.anticipe === true;

/** US-108 : forme des données des événements du tableau ; les règles sont celles du domaine. */
function donneesTableauValides(type: unknown, donnees: unknown): boolean {
  if (!estObjet(donnees)) return false;
  switch (type) {
    case 'TableauCree':
      return (
        aSeulement(donnees, ['qualifies', 'anticipe']) &&
        Array.isArray(donnees.qualifies) &&
        donnees.qualifies.every(estTexte) &&
        anticipeValide(donnees)
      );
    case 'EpreuveTerminee':
      return aSeulement(donnees, ['anticipe']) && anticipeValide(donnees);
    case 'MatchTableauAppele':
      return (
        aSeulement(donnees, ['match', 'piste']) &&
        estTexte(donnees.match) &&
        (donnees.piste === null || estEntier(donnees.piste))
      );
    case 'ScoreTableauSaisi':
      return (
        aSeulement(donnees, ['match', 'tireurA', 'tireurB', 'touchesA', 'touchesB', 'parPriorite', 'saisie']) &&
        estTexte(donnees.match) &&
        estTexte(donnees.tireurA) &&
        estTexte(donnees.tireurB) &&
        estEntier(donnees.touchesA) &&
        estEntier(donnees.touchesB) &&
        (donnees.parPriorite === undefined || estTexte(donnees.parPriorite)) &&
        (donnees.saisie === undefined || origineSaisieValide(donnees.saisie))
      );
    case 'TireurRetireDuTableau':
      return (
        aSeulement(donnees, ['match', 'tireurId', 'motif']) &&
        estTexte(donnees.match) &&
        estTexte(donnees.tireurId) &&
        estTexte(donnees.motif)
      );
    case 'RetraitDuTableauAnnule':
      return aSeulement(donnees, ['match']) && estTexte(donnees.match);
    default:
      return Object.keys(donnees).length === 0;
  }
}

const TYPES_TABLEAU = [
  'TableauCree',
  'MatchTableauAppele',
  'ScoreTableauSaisi',
  'TireurRetireDuTableau',
  'RetraitDuTableauAnnule',
  'EpreuveTerminee',
];

const TYPES_TIREUR = ['TireurInscrit', 'TireurModifie', 'TireurRetire', 'PresenceModifiee'];

const TYPES_EQUIPE = ['EquipeCreee', 'EquipeModifiee', 'EquipeSupprimee', 'RangsEquipesModifies'];
const estListeDeTextes = (valeur: unknown) => Array.isArray(valeur) && valeur.every(estTexte);

/** US-145 : forme des données des événements d'équipes ; les règles (taille, doublons…) sont celles du domaine. */
function donneesEquipeValides(type: unknown, donnees: unknown): boolean {
  if (!estObjet(donnees)) return false;
  if (type === 'RangsEquipesModifies') {
    return (
      aSeulement(donnees, ['ordre']) &&
      'ordre' in donnees &&
      (donnees.ordre === null || estListeDeTextes(donnees.ordre))
    );
  }
  if (!estTexte(donnees.equipeId)) return false;
  if (type === 'EquipeSupprimee') return aSeulement(donnees, ['equipeId']);
  const remplacantValide =
    donnees.remplacant === undefined || donnees.remplacant === null || estTexte(donnees.remplacant);
  if (type === 'EquipeCreee') {
    return (
      aExactementLesChamps(donnees, ['equipeId', 'nom', 'titulaires', 'remplacant', 'tirage']) !== null &&
      estTexte(donnees.nom) &&
      estListeDeTextes(donnees.titulaires) &&
      remplacantValide &&
      Number.isFinite(donnees.tirage)
    );
  }
  return (
    aSeulement(donnees, ['equipeId', 'nom', 'titulaires', 'remplacant']) &&
    (donnees.nom === undefined || estTexte(donnees.nom)) &&
    (donnees.titulaires === undefined || estListeDeTextes(donnees.titulaires)) &&
    remplacantValide
  );
}

/**
 * Forme des données : tous les champs pour `EpreuveCreee` ; pour `EpreuveModifiee` (US-027) et
 * `FormuleModifiee` (US-028), un ou plusieurs champs parmi les leurs, ceux qui ont changé.
 */
/** US-099 : origine d'un score venu d'un smartphone. */
function origineSaisieValide(brut: unknown): boolean {
  const origine = aExactementLesChamps(brut, ['id', 'par']);
  return (
    origine !== null &&
    typeof origine.id === 'string' &&
    origine.id.length > 0 &&
    origine.id.length <= 64 &&
    typeof origine.par === 'string' &&
    origine.par.length <= 120
  );
}

function donneesValides(type: unknown, donnees: unknown): boolean {
  if (type === 'PiloteChange') {
    const pilote = aExactementLesChamps(donnees, ['ancienAppareil', 'nouvelAppareil']);
    return pilote !== null && Object.values(pilote).every(estTexte);
  }
  if (TYPES_TIREUR.includes(type as string)) return donneesTireurValides(type, donnees);
  if (TYPES_POULES.includes(type as string)) return donneesPoulesValides(type, donnees);
  if (TYPES_TABLEAU.includes(type as string)) return donneesTableauValides(type, donnees);
  if (TYPES_EQUIPE.includes(type as string)) return donneesEquipeValides(type, donnees);
  if (type === 'EpreuveArchivee' || type === 'EpreuveDesarchivee') return aExactementLesChamps(donnees, []) !== null;
  if (type === 'AppareilExclu') {
    const exclusion = aExactementLesChamps(donnees, ['appareilId', 'exclu']);
    return exclusion !== null && estTexte(exclusion.appareilId) && typeof exclusion.exclu === 'boolean';
  }
  if (type === 'SaisieRefusee') {
    // US-106 : un refus d'une saisie du tableau porte aussi le match.
    const avecMatch = estObjet(donnees) && 'match' in donnees;
    if (avecMatch && !estTexte(donnees.match)) return false;
    const refus = aExactementLesChamps(avecMatch ? sansLeChamp(donnees, 'match') : donnees, [
      'saisie',
      'poule',
      'tireurA',
      'tireurB',
      'touchesA',
      'touchesB',
      'motif',
    ]);
    return (
      refus !== null &&
      origineSaisieValide(refus.saisie) &&
      estEntier(refus.poule) &&
      estTexte(refus.tireurA) &&
      estTexte(refus.tireurB) &&
      estEntier(refus.touchesA) &&
      estEntier(refus.touchesB) &&
      (MOTIFS_REFUS_SAISIE as readonly unknown[]).includes(refus.motif)
    );
  }
  if (type === 'JetonQrDefini') {
    const jeton = aExactementLesChamps(donnees, ['role', 'empreinte']);
    return jeton !== null && estTexte(jeton.role) && estTexte(jeton.empreinte);
  }
  if (type === 'PublicationModifiee') {
    const publication = aExactementLesChamps(donnees, ['publiee']);
    return publication !== null && estBooleen(publication.publiee);
  }
  const modifications = ['EpreuveModifiee', 'FormuleModifiee', 'ParametresModifies'];
  if (type !== 'EpreuveCreee' && !modifications.includes(type as string)) return false;
  if (donnees === null || typeof donnees !== 'object' || Array.isArray(donnees)) return false;
  const noms = Object.keys(donnees);
  const attendus = type === 'EpreuveCreee' ? noms.length === CHAMPS_EPREUVE.length : noms.length > 0;
  const formes =
    type === 'FormuleModifiee' ? FORMES_FORMULE : type === 'ParametresModifies' ? FORMES_PARAMETRES : FORMES;
  return (
    attendus &&
    noms.every((nom) => Object.hasOwn(formes, nom) && formes[nom]!((donnees as Record<string, unknown>)[nom]))
  );
}
