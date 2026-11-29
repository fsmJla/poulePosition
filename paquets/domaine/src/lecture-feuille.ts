// US-179 : les scores lus sur une feuille de poule photographiée (planche 24, US-177) : les deux cases de chaque match de
// « l'ordre des matchs », contre-vérifiées par la grille (les touches du perdant, dans sa ligne et la colonne du
// vainqueur). La reconnaissance des chiffres est faite ailleurs ; ici, seulement les règles de la poule.
import { ordreDesMatchs } from './poules';

/** Ce que la photo donne pour un match : les deux cases lues, et les touches du perdant lues dans la grille (ou null). */
export interface LectureMatch {
  lus: readonly [number, number];
  grillePerdant: number | null;
}

/** Ce qui demande une vérification : égalité (impossible en poule), ou grille qui dit autre chose que les cases. */
export type AlerteLecture = 'EGALITE' | 'TROP_DE_TOUCHES' | 'GRILLE_DIFFERENTE';

export interface ScoreLu {
  /** Numéro du match dans l'ordre officiel (1 pour le premier). */
  numero: number;
  /** Numéros des deux tireurs dans la poule (1 à N), dans l'ordre de la feuille. */
  positions: readonly [number, number];
  touches: readonly [number, number];
  /** Victoire au temps : le vainqueur n'a pas atteint le nombre de touches. */
  auTemps: boolean;
  alerte: AlerteLecture | null;
}

/** US-179 CA-3 : l'alerte d'un score lu (ou corrigé), ou null s'il est cohérent. */
export function alerteScore(
  a: number,
  b: number,
  touches: number,
  grillePerdant: number | null = null,
): AlerteLecture | null {
  if (a > touches || b > touches) return 'TROP_DE_TOUCHES';
  if (a === b) return 'EGALITE';
  if (grillePerdant !== null && grillePerdant !== Math.min(a, b)) return 'GRILLE_DIFFERENTE';
  return null;
}

/** US-179 CA-2 et CA-3 : les scores d'une poule de `taille` tireurs, dans l'ordre des matchs de la feuille. */
export function scoresDeLaFeuille(taille: number, touches: number, lectures: readonly LectureMatch[]): ScoreLu[] {
  return ordreDesMatchs(taille).map((positions, i) => {
    const lecture = lectures[i];
    const [a, b] = lecture?.lus ?? [0, 0];
    return {
      numero: i + 1,
      positions,
      touches: [a, b] as const,
      auTemps: Math.max(a, b) < touches,
      alerte: alerteScore(a, b, touches, lecture?.grillePerdant ?? null),
    };
  });
}

/**
 * US-181 : la poule (et la piste) lues dans le titre imprimé de la feuille, « Poule 3 · Piste 2 », tel que la
 * reconnaissance de texte le rend (séparateur et espaces approximatifs) ; null si le titre n'y est pas.
 */
export function pouleDuTitre(texte: string): { poule: number; piste: number | null } | null {
  const trouve = /Poule\s*(\d{1,3})\b(?:[^\dA-Za-z\n]{0,6}Piste\s*(\d{1,3})\b)?/i.exec(texte);
  if (!trouve) return null;
  return { poule: Number(trouve[1]), piste: trouve[2] ? Number(trouve[2]) : null };
}
