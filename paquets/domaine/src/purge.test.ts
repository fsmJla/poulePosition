import { describe, expect, it } from 'vitest';
import { comptesAPurger, datePurge, elementsAPurger, epreuvesAPurger, jourDeInstant, type DonneesPurge } from './purge';

const instant = (jour: string) => Date.parse(`${jour}T12:00:00Z`);

const DONNEES: DonneesPurge = {
  manifestations: [{ id: 'm1', nom: 'Week-end du SPUC', fin: '2025-12-21' }],
  competitions: [
    { id: 'c1', nom: 'Championnats', manifestationId: 'm1', modifieeLe: instant('2025-10-01') },
    { id: 'c2', nom: 'Challenge Lambart', manifestationId: null, modifieeLe: instant('2025-10-01') },
    { id: 'c3', nom: 'Seule vide', manifestationId: null, modifieeLe: instant('2025-11-30') },
    { id: 'c4', nom: 'Orpheline', manifestationId: 'disparue', modifieeLe: instant('2025-10-01') },
  ],
  epreuves: [
    { id: 'e1', nom: 'M13', date: '2025-12-20', rattachement: { competitionId: 'c1' }, modifieeLe: 0 },
    { id: 'e2', nom: 'M15', date: '2025-12-14', rattachement: { competitionId: 'c2' }, modifieeLe: 0 },
    { id: 'e3', nom: 'M17', date: '2025-12-10', rattachement: { competitionId: 'c2' }, modifieeLe: 0 },
    { id: 'e4', nom: 'Sans date', date: null, rattachement: null, modifieeLe: instant('2025-12-01') },
    { id: 'e5', nom: 'À rattacher', date: '2025-12-02', rattachement: { competitionId: 'inconnue' }, modifieeLe: 0 },
  ],
};

describe('date de purge (US-201 CA-1)', () => {
  it('US-201 CA-1 : un an plus tard, jour pour jour ; le 29 février donne le 1er mars', () => {
    expect(datePurge('2025-12-14')).toBe('2026-12-14');
    expect(datePurge('2028-02-29')).toBe('2029-03-01');
    expect(datePurge('2025-12-31')).toBe('2026-12-31');
  });

  it('US-201 CA-1 : le jour d’un instant se lit à l’heure de Paris', () => {
    expect(jourDeInstant(Date.parse('2026-12-01T23:30:00Z'))).toBe('2026-12-02');
    expect(jourDeInstant(Date.parse('2026-07-01T21:59:00Z'))).toBe('2026-07-01');
  });
});

describe('éléments à purger (US-201)', () => {
  it('US-201 CA-1 / CA-6 : rien avant la date de purge, l’élément le jour même', () => {
    expect(elementsAPurger(DONNEES, '2026-09-30')).toEqual([]);
    expect(elementsAPurger(DONNEES, '2026-10-01').map(({ id }) => id)).toEqual(['c4']);
  });

  it('US-201 CA-1 / CA-2 : manifestation à sa fin, compétition seule à sa dernière épreuve, épreuve seule à sa date', () => {
    const elements = elementsAPurger(DONNEES, '2027-01-01');
    expect(elements.map(({ sorte, id, date, datePurge: purge }) => [sorte, id, date, purge])).toEqual([
      ['competition', 'c4', '2025-10-01', '2026-10-01'],
      ['competition', 'c3', '2025-11-30', '2026-11-30'],
      ['epreuve', 'e4', '2025-12-01', '2026-12-01'],
      ['epreuve', 'e5', '2025-12-02', '2026-12-02'],
      ['competition', 'c2', '2025-12-14', '2026-12-14'],
      ['manifestation', 'm1', '2025-12-21', '2026-12-21'],
    ]);
    const manifestation = elements.find(({ id }) => id === 'm1');
    expect(manifestation).toMatchObject({ competitions: ['c1'], epreuves: ['e1'] });
    expect(elements.find(({ id }) => id === 'c2')?.epreuves).toEqual(['e2', 'e3']);
    expect(elements.find(({ id }) => id === 'e4')?.epreuves).toEqual(['e4']);
  });

  it('US-203 CA-1 : le préavis de 30 jours annonce ce qui sera purgé', () => {
    expect(elementsAPurger(DONNEES, '2026-11-21', 30).map(({ id }) => id)).toEqual([
      'c4',
      'c3',
      'e4',
      'e5',
      'c2',
      'm1',
    ]);
    expect(elementsAPurger(DONNEES, '2026-11-20', 30).map(({ id }) => id)).not.toContain('m1');
  });

  it('US-202 CA-1 / CA-3 : les épreuves à effacer d’un PC', () => {
    expect(epreuvesAPurger(DONNEES, '2026-12-14')).toEqual(['e4', 'e5', 'e2', 'e3']);
    expect(epreuvesAPurger(DONNEES, '2026-11-01')).toEqual([]);
  });
});

describe('comptes désactivés (US-204)', () => {
  it('US-204 CA-2 / CA-4 : supprimé un an après sa désactivation, jamais s’il est actif', () => {
    const comptes = [
      { id: 'ancien', actif: false, desactiveLe: instant('2025-12-14') },
      { id: 'recent', actif: false, desactiveLe: instant('2025-12-15') },
      { id: 'actif', actif: true, desactiveLe: null },
      { id: 'sans-date', actif: false, desactiveLe: null },
    ];
    expect(comptesAPurger(comptes, instant('2026-12-14')).map(({ id }) => id)).toEqual(['ancien']);
    expect(comptesAPurger(comptes, instant('2026-12-13'))).toEqual([]);
  });
});
