import { describe, expect, it } from 'vitest';
import {
  ACTIONS_JOURNAL,
  FAMILLES_JOURNAL,
  analyserReponseJournalActions,
  curseurJournal,
  lireFiltreJournal,
  requeteJournal,
} from './journal-actions';

const LIGNE = { id: 3, date: 1_800_000_000_000, auteur: 'Julien L', action: 'connexion', cible: null };

describe('journal des actions (US-205, US-206)', () => {
  it('US-206 CA-1 : lit les lignes et la suite', () => {
    expect(analyserReponseJournalActions({ ok: true, lignes: [LIGNE], suite: true, auteurs: ['Julien L', 3] })).toEqual(
      {
        ok: true,
        lignes: [LIGNE],
        suite: true,
        auteurs: ['Julien L'],
      },
    );
    expect(analyserReponseJournalActions({ ok: false, erreur: 'ACCES_REFUSE' })).toEqual({
      ok: false,
      erreur: 'ACCES_REFUSE',
    });
  });

  it('US-206 : une ligne illisible est ignorée, une réponse illisible donne null', () => {
    const inconnue = { ...LIGNE, id: 4, action: 'actionFuture' };
    const sansDate = { ...LIGNE, id: 5, date: 'hier' };
    const auteurNombre = { ...LIGNE, id: 6, auteur: 7 };
    const purge = { ...LIGNE, id: 7, auteur: null, action: 'purgeCompte', cible: 'Parti' };
    expect(
      analyserReponseJournalActions({
        ok: true,
        lignes: [inconnue, sansDate, auteurNombre, purge, null],
        suite: false,
      }),
    ).toEqual({ ok: true, lignes: [purge], suite: false, auteurs: [] });
    expect(analyserReponseJournalActions(null)).toBeNull();
    expect(analyserReponseJournalActions({ ok: true, lignes: 'non', suite: false })).toBeNull();
    expect(analyserReponseJournalActions({ ok: true, lignes: [] })).toBeNull();
  });

  it('US-205 CA-5 : le curseur « avant » est un entier positif', () => {
    expect(curseurJournal('?avant=120')).toBe(120);
    expect(curseurJournal('')).toBeNull();
    expect(curseurJournal('?avant=-3')).toBeNull();
    expect(curseurJournal('?avant=abc')).toBeNull();
  });
});

describe('filtres du journal (US-207)', () => {
  it('US-207 CA-2 : chaque action est dans exactement une famille', () => {
    const toutes = Object.values(FAMILLES_JOURNAL).flat();
    expect([...toutes].sort()).toEqual([...ACTIONS_JOURNAL].sort());
  });

  it('US-207 : les filtres font l’aller-retour par les paramètres', () => {
    expect(requeteJournal(undefined)).toBe('');
    expect(requeteJournal(120)).toBe('?avant=120');
    const filtre = { par: 'Julien L', famille: 'comptes', du: 1000, au: 2000 } as const;
    const requete = requeteJournal(120, filtre);
    expect(curseurJournal(requete)).toBe(120);
    expect(lireFiltreJournal(requete)).toEqual(filtre);
    expect(lireFiltreJournal(requeteJournal(undefined, { par: null }))).toEqual({ par: null });
    expect(lireFiltreJournal('')).toEqual({});
  });

  it('US-207 : un paramètre invalide est ignoré', () => {
    expect(lireFiltreJournal('?famille=toString&du=-5&au=abc&par=')).toEqual({});
    expect(lireFiltreJournal('?du=0')).toEqual({ du: 0 });
  });
});
