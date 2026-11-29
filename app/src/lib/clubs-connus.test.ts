import { describe, expect, it, vi } from 'vitest';
import type { Epreuve } from '@poule-position/domaine';
import { clubsDesEpreuves, lireClubsConnus } from './clubs-connus';

vi.mock('@poule-position/domaine', async (original) => ({
  ...(await original<typeof import('@poule-position/domaine')>()),
  tireursDe: (epreuve: { tireurs: { club: string }[] }) => epreuve.tireurs,
}));

const epreuve = (...clubs: string[]) => ({ tireurs: clubs.map((club) => ({ club })) }) as unknown as Epreuve;

describe('clubs connus (US-172 CA-1)', () => {
  it('chaque club une fois, sans tenir compte des accents ni de la casse, du plus représenté au moins représenté', () => {
    expect(
      clubsDesEpreuves([epreuve('Pau', 'Mérignac', ' '), null, epreuve('merignac', 'Talence', 'Pau', 'Pau')]),
    ).toEqual([
      { club: 'Pau', nombre: 3 },
      { club: 'Mérignac', nombre: 2 },
      { club: 'Talence', nombre: 1 },
    ]);
  });

  it('lit les épreuves gardées sur le PC ; une erreur donne une liste vide', async () => {
    const journal = {
      epreuvesLocales: async () => [{ epreuveId: 'a' }],
      lire: async () => ({ epreuve: epreuve('Pau') }),
    };
    expect(await lireClubsConnus(journal)).toEqual([{ club: 'Pau', nombre: 1 }]);
    expect(
      await lireClubsConnus({
        ...journal,
        epreuvesLocales: async () => {
          throw new Error('IndexedDB');
        },
      }),
    ).toEqual([]);
  });
});
