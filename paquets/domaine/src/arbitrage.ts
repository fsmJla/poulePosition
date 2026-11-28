// Mode arbitrage d'un match sur smartphone (US-162 à US-167) : le score touche après touche et le chronomètre, en
// fonctions pures. Le temps est passé en argument (`maintenant`, en millisecondes) : l'état ne lit jamais l'horloge. Le
// tireur 0 est le tireurA du match (le premier appelé), le tireur 1 le tireurB. Rien de cet état n'est envoyé à la
// table : seul le score final l'est, par la saisie existante (`scoreAEnvoyer`).
import type { Arme } from './epreuve';

/** Ce que le contexte du match impose (formule US-161, arme, phase). */
export interface ReglesArbitrage {
  touches: number;
  /** Épée : le coup double existe (US-162 CA-5). */
  coupDouble: boolean;
  /** Durée d'une période (ou d'un match de poule), en millisecondes. */
  dureeMs: number;
  periodes: number;
}

export type IndexTireur = 0 | 1;

/** Comment le match s'est terminé. */
export type ModeFin = 'touches' | 'temps';

export interface FinArbitrage {
  vainqueur: IndexTireur;
  mode: ModeFin;
}

export type PhaseArbitrage = 'combat' | 'egalite' | 'fin';

export interface EtatArbitrage {
  scores: [number, number];
  periode: number;
  /** Temps restant de la période, arrêté à `marcheDepuis` s'il tourne. */
  resteMs: number;
  /** Instant où le chrono a été lancé (« Allez »), null s'il est arrêté (« Halte »). */
  marcheDepuis: number | null;
  phase: PhaseArbitrage;
  fin: FinArbitrage | null;
}

/** US-162 CA-2 : les règles d'un match, d'après l'arme, ses touches et le temps de sa phase (minutes, US-161). */
export function reglesArbitrage(
  arme: Arme,
  touches: number,
  temps: { minutes: number; periodes: number },
): ReglesArbitrage {
  return { touches, coupDouble: arme === 'epee', dureeMs: temps.minutes * 60_000, periodes: temps.periodes };
}

export function nouvelArbitrage(regles: ReglesArbitrage): EtatArbitrage {
  return { scores: [0, 0], periode: 1, resteMs: regles.dureeMs, marcheDepuis: null, phase: 'combat', fin: null };
}

/** US-162 CA-4 : temps restant de la période à `maintenant`. */
export function tempsRestant(etat: EtatArbitrage, maintenant: number): number {
  if (etat.marcheDepuis === null) return etat.resteMs;
  return Math.max(0, etat.resteMs - Math.max(0, maintenant - etat.marcheDepuis));
}

/** « Halte » : le chrono s'arrête, le temps écoulé est retenu. */
export function arreter(etat: EtatArbitrage, maintenant: number): EtatArbitrage {
  if (etat.marcheDepuis === null) return etat;
  return { ...etat, resteMs: tempsRestant(etat, maintenant), marcheDepuis: null };
}

/** US-162 CA-4 : toucher le chrono le lance (« Allez ») ou l'arrête (« Halte »). */
export function basculerChrono(etat: EtatArbitrage, maintenant: number): EtatArbitrage {
  if (etat.phase !== 'combat') return etat;
  if (etat.marcheDepuis !== null) return arreter(etat, maintenant);
  return etat.resteMs > 0 ? { ...etat, marcheDepuis: maintenant } : etat;
}

/** US-162 CA-4 : correction du temps restant (appui long), chrono arrêté, dans les bornes de la période. */
export function corrigerTemps(etat: EtatArbitrage, regles: ReglesArbitrage, resteMs: number): EtatArbitrage {
  return { ...etat, marcheDepuis: null, resteMs: Math.min(regles.dureeMs, Math.max(0, Math.round(resteMs))) };
}

/** Fin du match si un tireur a atteint les touches. */
function apresTouche(etat: EtatArbitrage, regles: ReglesArbitrage): EtatArbitrage {
  const [a, b] = etat.scores;
  if (a < regles.touches && b < regles.touches) return etat;
  // Coup double à touches − 1 partout : égalité aux touches du match, départagée par la priorité (US-166).
  if (a === b) return { ...etat, phase: 'egalite' };
  return { ...etat, phase: 'fin', fin: { vainqueur: a > b ? 0 : 1, mode: 'touches' } };
}

/** US-162 CA-3 : +1 ou −1 pour un tireur (jamais sous 0, jamais au-delà des touches) ; « Halte ». */
export function marquer(
  etat: EtatArbitrage,
  regles: ReglesArbitrage,
  tireur: IndexTireur,
  delta: 1 | -1,
  maintenant: number,
): EtatArbitrage {
  if (etat.phase !== 'combat') return etat;
  const scores: [number, number] = [...etat.scores];
  scores[tireur] = Math.min(regles.touches, Math.max(0, scores[tireur] + delta));
  if (scores[tireur] === etat.scores[tireur]) return etat;
  return apresTouche({ ...arreter(etat, maintenant), scores }, regles);
}

/** US-162 CA-5 : coup double (épée) : une touche à chacun. */
export function coupDouble(etat: EtatArbitrage, regles: ReglesArbitrage, maintenant: number): EtatArbitrage {
  if (!regles.coupDouble || etat.phase !== 'combat') return etat;
  const [a, b] = etat.scores;
  const scores: [number, number] = [Math.min(regles.touches, a + 1), Math.min(regles.touches, b + 1)];
  return apresTouche({ ...arreter(etat, maintenant), scores }, regles);
}

/** Le temps de la dernière période est écoulé : victoire au temps, ou égalité. */
function finDuTemps(etat: EtatArbitrage): EtatArbitrage {
  const [a, b] = etat.scores;
  if (a === b) return { ...etat, phase: 'egalite' };
  return { ...etat, phase: 'fin', fin: { vainqueur: a > b ? 0 : 1, mode: 'temps' } };
}

/**
 * US-162 CA-4 : fait avancer le temps jusqu'à `maintenant`. À 0, le chrono s'arrête ; la période suivante commence
 * (temps plein, chrono arrêté) ou, à la dernière, le match se termine au temps.
 */
export function avancer(etat: EtatArbitrage, regles: ReglesArbitrage, maintenant: number): EtatArbitrage {
  if (etat.phase !== 'combat' || etat.marcheDepuis === null || tempsRestant(etat, maintenant) > 0) return etat;
  const arrete = { ...etat, resteMs: 0, marcheDepuis: null };
  if (etat.periode < regles.periodes) return { ...arrete, periode: etat.periode + 1, resteMs: regles.dureeMs };
  return finDuTemps(arrete);
}

/** Vrai si le temps vient d'arriver à 0 entre deux états (pour vibrer et sonner). */
export const tempsEcoule = (avant: EtatArbitrage, apres: EtatArbitrage): boolean =>
  avant.marcheDepuis !== null &&
  apres.marcheDepuis === null &&
  avant.phase === 'combat' &&
  avant.scores === apres.scores;

/** US-162 CA-6 : « Reprendre » : retour au combat pour corriger avant l'envoi (une touche de moins au vainqueur s'il avait les touches). */
export function reprendre(etat: EtatArbitrage, regles: ReglesArbitrage): EtatArbitrage {
  if (etat.phase === 'combat') return etat;
  const scores: [number, number] = [...etat.scores];
  if (etat.fin?.mode === 'touches') scores[etat.fin.vainqueur] = Math.max(0, scores[etat.fin.vainqueur] - 1);
  else if (etat.phase === 'egalite' && scores[0] === regles.touches) {
    scores[0] -= 1;
    scores[1] -= 1;
  }
  return { ...etat, scores, phase: 'combat', fin: null, marcheDepuis: null };
}

/** US-162 CA-6 : le score à envoyer à la table (forme de la saisie existante), ou null tant que le match n'est pas fini. */
export function scoreAEnvoyer(
  etat: EtatArbitrage,
  regles: ReglesArbitrage,
): { touchesA: number; touchesB: number; auTemps: boolean } | null {
  if (etat.phase !== 'fin' || !etat.fin) return null;
  const [touchesA, touchesB] = etat.scores;
  return { touchesA, touchesB, auTemps: Math.max(touchesA, touchesB) < regles.touches };
}
