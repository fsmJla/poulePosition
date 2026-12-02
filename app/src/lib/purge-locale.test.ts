// US-202 : purge des copies locales d'un PC, sans réseau.
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import type { Proposition } from '@poule-position/domaine';
import { ouvrirJournal, type Contexte } from './journal';
import { purgerCopiesLocales } from './purge-locale';

const creation = (date: string | null, competitionId: string): Proposition => ({
  type: 'EpreuveCreee',
  donnees: {
    nom: `Épreuve ${competitionId}`,
    arme: 'sabre',
    typeEpreuve: 'individuelle',
    categorie: 'M13',
    sexe: null,
    date,
    horaires: { appel: null, scratch: null, debutPoules: null },
    lieu: null,
    commentaire: null,
    rattachement: { competitionId },
  },
});
const LE_14_12_2025 = Date.parse('2025-12-14T10:00:00Z');
const contexte: Contexte = { clubId: 'pessac', auteur: 'orga@club.fr', maintenant: () => LE_14_12_2025 };
const instant = (jour: string) => Date.parse(`${jour}T12:00:00Z`);

const LISTES = {
  manifestations: [{ id: 'm1', nom: 'Week-end', fin: '2025-12-21' }],
  competitions: [{ id: 'c1', nom: 'Championnats', manifestationId: 'm1', modifieeLe: 0 }],
};

describe('purge des copies d’un PC (US-202)', () => {
  it('US-202 CA-1 / CA-2 / CA-3 : efface les copies dont la date de purge est atteinte, garde les autres', async () => {
    const journal = ouvrirJournal(`test-${crypto.randomUUID()}`, async () => true);
    // Rattachée à une manifestation connue : sa fin (21/12/2025) fait foi.
    await journal.enregistrer('dans-manifestation', creation('2025-12-20', 'c1'), contexte);
    // Compétition inconnue de ce PC : la date de l'épreuve fait foi.
    await journal.enregistrer('inconnue', creation('2025-12-10', 'c-inconnue'), contexte);
    // Sans date : la date du dernier événement (14/12/2025).
    await journal.enregistrer('sans-date', creation(null, 'c-inconnue'), contexte);
    await journal.enregistrer('recente', creation('2026-06-01', 'c-inconnue'), contexte);

    expect(await purgerCopiesLocales(journal, LISTES, instant('2026-12-09'))).toEqual([]);
    expect(await purgerCopiesLocales(journal, LISTES, instant('2026-12-14'))).toEqual(['inconnue', 'sans-date']);
    expect(await journal.etat('inconnue')).toBeNull();
    expect(await purgerCopiesLocales(journal, LISTES, instant('2026-12-21'))).toEqual(['dans-manifestation']);
    const restantes = (await journal.epreuvesLocales()).map(({ epreuveId }) => epreuveId);
    expect(restantes).toEqual(['recente']);
  });
});
