import { describe, expect, it } from 'vitest';
import { ecarteesNonVues, lireEcarteesVues, marquerEcarteesVues } from './ecartees-vues';

function memoire(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, v),
  };
}

describe('US-194 : le bandeau des saisies écartées reste fermé', () => {
  it('CA-1 : « Fermer » est retenu par épreuve, et survit à un rechargement (même stockage)', () => {
    const stockage = memoire();
    expect(lireEcarteesVues('e1', stockage)).toBe(0);
    expect(ecarteesNonVues([1000], lireEcarteesVues('e1', stockage))).toBe(true);
    marquerEcarteesVues('e1', 1000, stockage);
    expect(ecarteesNonVues([1000], lireEcarteesVues('e1', stockage))).toBe(false);
    // Une autre épreuve n'est pas touchée.
    expect(lireEcarteesVues('e2', stockage)).toBe(0);
  });
  it('CA-2 : une nouvelle saisie écartée fait revenir le bandeau', () => {
    const stockage = memoire();
    marquerEcarteesVues('e1', 1000, stockage);
    expect(ecarteesNonVues([1000, 2000], lireEcarteesVues('e1', stockage))).toBe(true);
  });
  it('cas limites : stockage absent, refusé ou abîmé', () => {
    expect(lireEcarteesVues('e1', null)).toBe(0);
    expect(() => marquerEcarteesVues('e1', 5, null)).not.toThrow();
    const refuse = {
      ...memoire(),
      setItem: () => {
        throw new Error('plein');
      },
      getItem: () => {
        throw new Error('non');
      },
    };
    expect(() => marquerEcarteesVues('e1', 5, refuse)).not.toThrow();
    expect(lireEcarteesVues('e1', refuse)).toBe(0);
    const abime = memoire();
    abime.setItem('poulePosition.ecarteesVues.e1', 'abc');
    expect(lireEcarteesVues('e1', abime)).toBe(0);
  });
});
