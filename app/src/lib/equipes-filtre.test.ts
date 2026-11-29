import { describe, expect, it } from 'vitest';
import { clubsProposes, SANS_CLUB, TOUS_LES_CLUBS, tireursDuFiltre } from './equipes';

const tireurs = [
  { id: 'a', club: 'Pau' },
  { id: 'b', club: 'bayonne' },
  { id: 'c', club: 'Pau' },
  { id: 'd', club: '  ' },
  { id: 'e', club: 'Anglet' },
];

describe('US-168 : filtre par club de la fenêtre « Nouvelle équipe »', () => {
  it('CA-1 : les clubs, par ordre alphabétique, « Sans club » en dernier, avec leur nombre', () => {
    expect(clubsProposes(tireurs)).toEqual([
      { club: 'Anglet', nombre: 1 },
      { club: 'bayonne', nombre: 1 },
      { club: 'Pau', nombre: 2 },
      { club: SANS_CLUB, nombre: 1 },
    ]);
  });

  it('CA-1 : seuls les tireurs du club ; « Tous les clubs » ne filtre pas', () => {
    expect(tireursDuFiltre(tireurs, 'Pau', []).map(({ id }) => id)).toEqual(['a', 'c']);
    expect(tireursDuFiltre(tireurs, SANS_CLUB, []).map(({ id }) => id)).toEqual(['d']);
    expect(tireursDuFiltre(tireurs, TOUS_LES_CLUBS, ['e']).map(({ id }) => id)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('CA-2 : les tireurs choisis restent affichés, en tête', () => {
    expect(tireursDuFiltre(tireurs, 'Pau', ['e', 'c']).map(({ id }) => id)).toEqual(['c', 'e', 'a']);
  });
});
