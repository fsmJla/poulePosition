import { describe, expect, it } from 'vitest';
import { cadresUniques, grilleRangee, pairesDansLOrdre, type Cadre } from './geometrie';

const cadre = (x: number, y: number, cote = 40): Cadre => ({
  x,
  y,
  largeur: cote,
  hauteur: cote,
  coins: [
    { x, y },
    { x: x + cote, y },
    { x: x + cote, y: y + cote },
    { x, y: y + cote },
  ],
});

describe('géométrie d’une feuille de poule photographiée (US-179)', () => {
  it('CA-1 : un cadre et son bord intérieur ne comptent qu’une fois ; les cadres d’une autre taille sont écartés', () => {
    const uniques = cadresUniques([cadre(100, 100, 44), cadre(102, 102, 40), cadre(300, 100), cadre(500, 500, 120)]);
    expect(uniques.map(({ x }) => x)).toEqual([102, 300]);
  });

  it('CA-1 : les paires de cases, colonne par colonne puis de haut en bas (ordre des matchs de la feuille)', () => {
    // Deux colonnes de matchs : (1, 2) à gauche, (3) à droite ; les cases mélangées.
    const cases = [
      cadre(460, 100),
      cadre(100, 200),
      cadre(160, 100),
      cadre(400, 100),
      cadre(100, 100),
      cadre(160, 200),
    ];
    const paires = pairesDansLOrdre(cases);
    expect(paires.map(([a, b]) => [a.x, a.y, b.x])).toEqual([
      [100, 100, 160],
      [100, 200, 160],
      [400, 100, 460],
    ]);
  });

  it('CA-3 : la grille rangée par position, sans les cases noires de la diagonale ni une case parasite', () => {
    const cellules: Cadre[] = [];
    for (let i = 0; i < 3; i += 1)
      for (let j = 0; j < 3; j += 1) if (i !== j) cellules.push(cadre(100 + j * 60, 100 + i * 60));
    cellules.push(cadre(800, 900)); // case parasite (signature, en-tête…)
    const grille = grilleRangee(cellules, 3);
    expect(grille).toHaveLength(3);
    expect(grille[0]![0]).toBeUndefined();
    expect(grille[0]![1]).toMatchObject({ x: 160, y: 100 });
    expect(grille[2]![1]).toMatchObject({ x: 160, y: 220 });
  });
});
