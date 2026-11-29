// US-183 : l'identité de l'épreuve sur ses feuilles imprimées (option B) : sa couleur (liseré et première pastille),
// la couleur de sa compétition, et les pastilles arme, catégorie, genre, individuel ou équipes. Donnée par la page
// d'impression à toutes ses feuilles (gabarit commun), comme le logo (US-174).
import { getContext, setContext } from 'svelte';

export interface IdentiteImpression {
  /** Rang de la couleur de l'épreuve dans la palette (`--epreuve-N`). */
  couleur: number;
  /** Rang de la couleur de la compétition (`--plan-N`), ou null si elle n'est pas connue sur ce PC. */
  couleurCompetition: number | null;
  /** Arme, catégorie, genre, individuel ou équipes : les seules présentes. */
  pastilles: readonly string[];
}

const CLE = Symbol('identite-impression');

/** La page d'impression fournit l'identité de l'épreuve (ou null) ; chaque feuille la lit. */
export const fournirIdentiteImpression = (identite: () => IdentiteImpression | null) => setContext(CLE, identite);

/** L'identité de l'épreuve des feuilles, ou null hors d'une page d'impression. */
export const identiteImpression = (): IdentiteImpression | null =>
  getContext<(() => IdentiteImpression | null) | undefined>(CLE)?.() ?? null;
