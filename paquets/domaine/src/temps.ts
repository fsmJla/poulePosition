// US-161 : temps de match de la formule (poules, périodes du tableau, repos, relais par équipes), en minutes. Une formule
// d'avant cette US n'en a pas : `tempsDe` donne alors ceux du règlement FIE. Le nombre de périodes du tableau suit les
// touches (une période par tranche de 5) tant que l'organisateur ne l'a pas réglé.

/** Les temps tels que l'organisateur les a réglés ; `periodes` null : suit les touches du tableau. */
export interface TempsFormule {
  poules: number;
  periode: number;
  periodes: number | null;
  repos: number;
  relais: number;
}

/** Les temps en vigueur, défauts appliqués (minutes ; `periodes` toujours résolu). */
export interface TempsMatchs {
  poules: number;
  periode: number;
  periodes: number;
  repos: number;
  relais: number;
}

export const TEMPS_PAR_DEFAUT: TempsFormule = { poules: 3, periode: 3, periodes: null, repos: 1, relais: 3 };

/** CA-2 : bornes des réglages, en minutes (périodes : un nombre). */
export const BORNES_TEMPS = {
  poules: [1, 9],
  periode: [1, 9],
  periodes: [1, 3],
  repos: [0, 5],
  relais: [1, 9],
} as const satisfies Record<keyof TempsFormule, readonly [number, number]>;

export const CHAMPS_TEMPS = Object.keys(BORNES_TEMPS) as (keyof TempsFormule)[];

/** CA-1 : une période par tranche de 5 touches, de 1 à 3. */
export const periodesParDefaut = (touchesTableau: number): number =>
  Math.min(3, Math.max(1, Math.ceil(touchesTableau / 5)));

/** CA-1 : les temps en vigueur d'une formule. */
export function tempsDe(formule: { touchesTableau: number; temps?: TempsFormule }): TempsMatchs {
  const temps = formule.temps ?? TEMPS_PAR_DEFAUT;
  return { ...temps, periodes: temps.periodes ?? periodesParDefaut(formule.touchesTableau) };
}

/** CA-2 : vrai si chaque temps est un entier dans ses bornes (`periodes` peut être null). */
export function tempsValides(temps: unknown): temps is TempsFormule {
  if (temps === null || typeof temps !== 'object' || Array.isArray(temps)) return false;
  const champs = Object.keys(temps);
  if (champs.length !== CHAMPS_TEMPS.length || !CHAMPS_TEMPS.every((champ) => champs.includes(champ))) return false;
  return CHAMPS_TEMPS.every((champ) => {
    const valeur = (temps as Record<string, unknown>)[champ];
    if (champ === 'periodes' && valeur === null) return true;
    const [min, max] = BORNES_TEMPS[champ];
    return Number.isInteger(valeur) && (valeur as number) >= min && (valeur as number) <= max;
  });
}

/** Deux réglages identiques ? */
export const memesTemps = (a: TempsFormule | undefined, b: TempsFormule | undefined): boolean =>
  CHAMPS_TEMPS.every((champ) => (a ?? TEMPS_PAR_DEFAUT)[champ] === (b ?? TEMPS_PAR_DEFAUT)[champ]);
