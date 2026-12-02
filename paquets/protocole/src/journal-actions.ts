// Journal des actions du club (US-205, US-206, docs/protocole.md §9 ter) : qui a fait quoi, gardé un an. Le serveur
// enregistre une ligne quand une action réussit ; un administrateur les lit par pages, de la plus récente à la plus
// ancienne. Aucun mot de passe, jeton ni adresse IP.

export const ACTIONS_JOURNAL = [
  'connexion',
  'compteCree',
  'compteModifie',
  'compteDesactive',
  'compteReactive',
  'compteSupprime',
  'motDePasseReinitialise',
  'demandeAcceptee',
  'demandeRefusee',
  'invitationRegeneree',
  'invitationDesactivee',
  'epreuveSupprimee',
  'competitionSupprimee',
  'manifestationSupprimee',
  'manifestationArchivee',
  'manifestationDesarchivee',
  'priseDeMain',
  'purgeManifestation',
  'purgeCompetition',
  'purgeEpreuve',
  'purgeCompte',
] as const;

export type ActionJournal = (typeof ACTIONS_JOURNAL)[number];

/** US-207 : familles d'actions du filtre « Action » ; chaque action est dans exactement une famille. */
export const FAMILLES_JOURNAL = {
  connexions: ['connexion', 'priseDeMain'],
  comptes: [
    'compteCree',
    'compteModifie',
    'compteDesactive',
    'compteReactive',
    'compteSupprime',
    'motDePasseReinitialise',
  ],
  acces: ['demandeAcceptee', 'demandeRefusee', 'invitationRegeneree', 'invitationDesactivee'],
  suppressions: ['epreuveSupprimee', 'competitionSupprimee', 'manifestationSupprimee'],
  archivage: ['manifestationArchivee', 'manifestationDesarchivee'],
  purge: ['purgeManifestation', 'purgeCompetition', 'purgeEpreuve', 'purgeCompte'],
} as const satisfies Record<string, readonly ActionJournal[]>;

export type FamilleJournal = keyof typeof FAMILLES_JOURNAL;

/**
 * US-207 : filtres du journal, appliqués par le serveur sur toute l'année. `par` : un nom d'auteur, ou null pour la
 * purge automatique ; absent, tous les auteurs. `du` (inclus) et `au` (exclu) sont des instants en millisecondes.
 */
export interface FiltreJournal {
  par?: string | null;
  famille?: FamilleJournal;
  du?: number;
  au?: number;
}

/** US-205 CA-5 : lignes par page. */
export const TAILLE_PAGE_JOURNAL = 50;

export interface LigneJournal {
  /** Croissant : sert de curseur (`avant`) pour la page suivante. */
  id: number;
  date: number;
  /** Nom du compte auteur au moment de l'action ; null pour la purge automatique. */
  auteur: string | null;
  action: ActionJournal;
  /** Ce sur quoi porte l'action (nom d'un compte, d'une épreuve…) ; null si rien. */
  cible: string | null;
}

/** `auteurs` (US-207) : noms des auteurs présents dans le journal, pour le filtre « Par ». */
export type ReponseJournalActions =
  { ok: true; lignes: LigneJournal[]; suite: boolean; auteurs: string[] } | { ok: false; erreur: string };

const estTexteOuNull = (valeur: unknown) => valeur === null || typeof valeur === 'string';

function lireLigne(valeur: unknown): LigneJournal | null {
  if (valeur === null || typeof valeur !== 'object') return null;
  const { id, date, auteur, action, cible } = valeur as Record<string, unknown>;
  if (typeof id !== 'number' || typeof date !== 'number' || !estTexteOuNull(auteur) || !estTexteOuNull(cible)) {
    return null;
  }
  if (!(ACTIONS_JOURNAL as readonly unknown[]).includes(action)) return null;
  return { id, date, auteur: auteur as string | null, action: action as ActionJournal, cible: cible as string | null };
}

/** US-206 : réponse de `GET /journal` ; une ligne illisible (action inconnue d'une version future) est ignorée. */
export function analyserReponseJournalActions(corps: unknown): ReponseJournalActions | null {
  if (corps === null || typeof corps !== 'object') return null;
  const { ok, lignes, suite, auteurs, erreur } = corps as Record<string, unknown>;
  if (ok === false && typeof erreur === 'string') return { ok: false, erreur };
  if (ok !== true || !Array.isArray(lignes) || typeof suite !== 'boolean') return null;
  return {
    ok: true,
    lignes: lignes.map(lireLigne).filter((l): l is LigneJournal => l !== null),
    suite,
    auteurs: Array.isArray(auteurs) ? auteurs.filter((a): a is string => typeof a === 'string') : [],
  };
}

/** US-205 CA-5 : curseur `?avant=<id>` de `GET /journal` ; null sans curseur valide (première page). */
export function curseurJournal(recherche: string): number | null {
  const avant = Number(new URLSearchParams(recherche).get('avant'));
  return Number.isInteger(avant) && avant > 0 ? avant : null;
}

const estInstant = (valeur: number) => Number.isInteger(valeur) && valeur >= 0;

/** US-207 : paramètres de `GET /journal` pour une page (curseur `avant`) et des filtres ; '' sans aucun. */
export function requeteJournal(avant: number | undefined, filtre: FiltreJournal = {}): string {
  const parametres = new URLSearchParams();
  if (avant) parametres.set('avant', String(avant));
  if (filtre.par === null) parametres.set('automatique', '1');
  else if (filtre.par) parametres.set('par', filtre.par);
  if (filtre.famille) parametres.set('famille', filtre.famille);
  if (filtre.du !== undefined) parametres.set('du', String(filtre.du));
  if (filtre.au !== undefined) parametres.set('au', String(filtre.au));
  const texte = parametres.toString();
  return texte ? `?${texte}` : '';
}

/** US-207 : filtres lus dans les paramètres de `GET /journal` ; un paramètre invalide est ignoré. */
export function lireFiltreJournal(recherche: string): FiltreJournal {
  const parametres = new URLSearchParams(recherche);
  const filtre: FiltreJournal = {};
  const par = parametres.get('par');
  if (parametres.get('automatique') === '1') filtre.par = null;
  else if (par) filtre.par = par;
  const famille = parametres.get('famille');
  if (famille && Object.hasOwn(FAMILLES_JOURNAL, famille)) filtre.famille = famille as FamilleJournal;
  for (const borne of ['du', 'au'] as const) {
    const texte = parametres.get(borne);
    const valeur = Number(texte);
    if (texte && estInstant(valeur)) filtre[borne] = valeur;
  }
  return filtre;
}
