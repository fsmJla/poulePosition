// US-179 : la géométrie d'une feuille de poule photographiée, sans image : à partir des cadres trouvés sur la photo,
// les paires de cases de score dans l'ordre des matchs, et la grille rangée en lignes et colonnes. Fonctions pures.

export interface Point {
  x: number;
  y: number;
}

/** Un cadre trouvé sur la photo : son rectangle englobant et ses quatre coins. */
export interface Cadre {
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
  coins: readonly Point[];
}

const centre = (c: Cadre): Point => ({ x: c.x + c.largeur / 2, y: c.y + c.hauteur / 2 });

/**
 * Un cadre imprimé donne deux contours (bord extérieur et intérieur) : on garde le plus petit de chaque groupe, puis les
 * cadres de la taille la plus courante (les cases de score ont toutes la même taille).
 */
export function cadresUniques(cadres: readonly Cadre[], tolerance = 0.3): Cadre[] {
  const gardes: Cadre[] = [];
  for (const c of [...cadres].sort((a, b) => a.largeur * a.hauteur - b.largeur * b.hauteur)) {
    const { x, y } = centre(c);
    const doublon = gardes.some((g) => {
      const m = centre(g);
      return Math.abs(m.x - x) < g.largeur / 2 && Math.abs(m.y - y) < g.hauteur / 2;
    });
    if (!doublon) gardes.push(c);
  }
  const largeurs = gardes.map((g) => g.largeur).sort((a, b) => a - b);
  const mediane = largeurs[Math.floor(largeurs.length / 2)] ?? 0;
  return gardes.filter((g) => Math.abs(g.largeur - mediane) / mediane < tolerance);
}

/**
 * US-179 CA-1 : les paires (case de gauche, case de droite) de « l'ordre des matchs », dans l'ordre de lecture de la
 * feuille : colonne par colonne, de haut en bas.
 */
export function pairesDansLOrdre(cases: readonly Cadre[]): [Cadre, Cadre][] {
  const restantes = [...cases].sort((a, b) => centre(a).x - centre(b).x);
  const paires: [Cadre, Cadre][] = [];
  while (restantes.length) {
    const a = restantes.shift()!;
    const ca = centre(a);
    const i = restantes.findIndex((b) => {
      const cb = centre(b);
      return Math.abs(cb.y - ca.y) < a.hauteur * 0.6 && cb.x > ca.x && cb.x - ca.x < a.largeur * 2.2;
    });
    if (i >= 0) paires.push([a, restantes.splice(i, 1)[0]!]);
  }
  const colonnes: [Cadre, Cadre][][] = [];
  for (const p of paires.sort((p, q) => centre(p[0]).x - centre(q[0]).x)) {
    const colonne = colonnes.find((c) => Math.abs(centre(c[0]![0]).x - centre(p[0]).x) < p[0].largeur * 2);
    if (colonne) colonne.push(p);
    else colonnes.push([p]);
  }
  return colonnes.flatMap((c) => c.sort((p, q) => centre(p[0]).y - centre(q[0]).y));
}

/** Les `n` positions les plus fréquentes (lignes ou colonnes), de la plus petite à la plus grande. */
function positions(valeurs: readonly { v: number; ecart: number }[], n: number): number[] {
  const groupes: { v: number; n: number }[] = [];
  for (const { v, ecart } of [...valeurs].sort((a, b) => a.v - b.v)) {
    const g = groupes.find((x) => Math.abs(x.v - v) < ecart);
    if (g) {
      g.n += 1;
      g.v += (v - g.v) / g.n;
    } else groupes.push({ v, n: 1 });
  }
  return groupes
    .sort((a, b) => b.n - a.n)
    .slice(0, n)
    .map(({ v }) => v)
    .sort((a, b) => a - b);
}

/**
 * US-179 CA-3 : la grille d'une poule de `n` tireurs : `grille[ligne][colonne]` (de 0 à n − 1), ou undefined pour une
 * case non trouvée (les cases noires de la diagonale, une case trop raturée).
 */
export function grilleRangee(cellules: readonly Cadre[], n: number): (Cadre | undefined)[][] {
  const ys = positions(
    cellules.map((c) => ({ v: centre(c).y, ecart: c.hauteur / 2 })),
    n,
  );
  const xs = positions(
    cellules.map((c) => ({ v: centre(c).x, ecart: c.largeur / 2 })),
    n,
  );
  const proche = (liste: number[], v: number) =>
    liste.reduce((m, x, i) => (Math.abs(x - v) < Math.abs(liste[m]! - v) ? i : m), 0);
  const grille: (Cadre | undefined)[][] = ys.map(() => Array.from({ length: n }, () => undefined));
  for (const c of cellules) {
    const { x, y } = centre(c);
    const i = proche(ys, y);
    const j = proche(xs, x);
    if (Math.abs(ys[i]! - y) < c.hauteur / 2 && Math.abs(xs[j]! - x) < c.largeur / 2) grille[i]![j] = c;
  }
  return grille;
}
