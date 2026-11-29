// US-174 : le logo du club organisateur, donné par la page d'impression à toutes ses feuilles (gabarit commun).
import { getContext, setContext } from 'svelte';

const CLE = Symbol('logo-impression');

/** La page d'impression fournit l'adresse du logo (ou null) ; chaque feuille la lit. */
export const fournirLogoImpression = (adresse: () => string | null) => setContext(CLE, adresse);

/** L'adresse du logo des feuilles, ou null hors d'une page d'impression ou sans logo. */
export const logoImpression = (): string | null => getContext<(() => string | null) | undefined>(CLE)?.() ?? null;
