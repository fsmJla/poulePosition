import { describe, expect, it } from 'vitest';
import { estCompetitionOrpi, stylesProposes } from './style-sponsor';

describe('US-195 : style « Orpi » proposé pour une compétition Orpi', () => {
  it('CA-1 : le nom contient « Orpi », sans tenir compte des majuscules ni des accents', () => {
    for (const nom of ['Challenge Orpi', 'Challenge ORPI 2026', 'Orpi Cup', 'Trophée Órpi', 'Challenge Orpi-Bordeaux'])
      expect(estCompetitionOrpi(nom), nom).toBe(true);
    for (const nom of ['Challenge de Noël', 'Orpington Open', 'Corpi', ''])
      expect(estCompetitionOrpi(nom), nom).toBe(false);
  });
  it('CA-1 : proposé seulement si une épreuve cochée est d’une compétition Orpi', () => {
    const groupes = [
      { competition: { nom: 'Challenge Orpi' }, epreuves: [{ id: 'o1' }, { id: 'o2' }] },
      { competition: { nom: 'Championnat régional' }, epreuves: [{ id: 'r1' }] },
    ];
    expect(stylesProposes(groupes, ['o2'])).toEqual(['sombre', 'clair', 'orpi']);
    expect(stylesProposes(groupes, ['r1', 'o1'])).toEqual(['sombre', 'clair', 'orpi']);
    expect(stylesProposes(groupes, ['r1'])).toEqual(['sombre', 'clair']);
    expect(stylesProposes(groupes, [])).toEqual(['sombre', 'clair']);
  });
});
