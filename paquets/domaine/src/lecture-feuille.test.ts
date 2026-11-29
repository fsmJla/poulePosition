import { describe, expect, it } from 'vitest';
import { alerteScore, pouleDuTitre, scoresDeLaFeuille } from './lecture-feuille';

describe('scores lus sur une feuille de poule (US-179)', () => {
  it('CA-2 : dans l’ordre officiel des matchs, avec la victoire au temps', () => {
    const scores = scoresDeLaFeuille(5, 5, [
      { lus: [3, 5], grillePerdant: 3 },
      { lus: [5, 2], grillePerdant: 2 },
    ]);
    expect(scores).toHaveLength(10);
    expect(scores[0]).toEqual({ numero: 1, positions: [1, 2], touches: [3, 5], auTemps: false, alerte: null });
    expect(scores[1]?.positions).toEqual([3, 4]);
    // Un match non lu vaut 0 – 0, donc une égalité à vérifier.
    expect(scores[2]?.alerte).toBe('EGALITE');
  });

  it('CA-3 : égalité, touches impossibles et grille qui contredit les cases sont signalées', () => {
    expect(alerteScore(2, 3, 5)).toBeNull();
    expect(scoresDeLaFeuille(4, 5, [{ lus: [2, 3], grillePerdant: 2 }])[0]).toMatchObject({
      auTemps: true,
      alerte: null,
    });
    expect(alerteScore(4, 4, 5)).toBe('EGALITE');
    expect(alerteScore(6, 2, 5)).toBe('TROP_DE_TOUCHES');
    expect(alerteScore(4, 5, 5, 1)).toBe('GRILLE_DIFFERENTE');
    expect(alerteScore(4, 5, 5, 4)).toBeNull();
    expect(alerteScore(4, 5, 5, null)).toBeNull();
  });
});

describe('US-181 : la poule lue dans le titre imprimé', () => {
  it('CA-1 : « Poule N · Piste P », tel que la reconnaissance de texte le rend', () => {
    const lu = 'Poule Position : Championnats de Nouvelle Aquitaine M13\n| rc PES\nPoule 3 · Piste 2\n5 tireurs';
    expect(pouleDuTitre(lu)).toEqual({ poule: 3, piste: 2 });
    expect(pouleDuTitre('Poule12 - Piste 4')).toEqual({ poule: 12, piste: 4 });
    expect(pouleDuTitre('Poule 7 :')).toEqual({ poule: 7, piste: null });
  });

  it('CA-1 : pas de titre lisible', () => {
    expect(pouleDuTitre('Poule Position · Championnats')).toBeNull();
    expect(pouleDuTitre('')).toBeNull();
  });
});
