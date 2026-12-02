import { describe, expect, it } from 'vitest';
import { analyserReponseJournalActions, curseurJournal } from './journal-actions';

const LIGNE = { id: 3, date: 1_800_000_000_000, auteur: 'Julien L', action: 'connexion', cible: null };

describe('journal des actions (US-205, US-206)', () => {
  it('US-206 CA-1 : lit les lignes et la suite', () => {
    expect(analyserReponseJournalActions({ ok: true, lignes: [LIGNE], suite: true })).toEqual({
      ok: true,
      lignes: [LIGNE],
      suite: true,
    });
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
    ).toEqual({ ok: true, lignes: [purge], suite: false });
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
