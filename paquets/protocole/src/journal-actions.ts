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

export type ReponseJournalActions =
  { ok: true; lignes: LigneJournal[]; suite: boolean } | { ok: false; erreur: string };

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
  const { ok, lignes, suite, erreur } = corps as Record<string, unknown>;
  if (ok === false && typeof erreur === 'string') return { ok: false, erreur };
  if (ok !== true || !Array.isArray(lignes) || typeof suite !== 'boolean') return null;
  return { ok: true, lignes: lignes.map(lireLigne).filter((l): l is LigneJournal => l !== null), suite };
}

/** US-205 CA-5 : curseur `?avant=<id>` de `GET /journal` ; null sans curseur valide (première page). */
export function curseurJournal(recherche: string): number | null {
  const avant = Number(new URLSearchParams(recherche).get('avant'));
  return Number.isInteger(avant) && avant > 0 ? avant : null;
}
