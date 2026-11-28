import { describe, expect, it, vi } from 'vitest';
import { arbitrage } from '@poule-position/domaine';
import { effacerArbitrage, ecrireArbitrage, lireArbitrage } from './memoire-arbitrage';
import { alerterFinDuTemps, biper, garderEcranAllume, vibrer } from './alerte-arbitrage';
import { suivreTelephone } from './ecran-telephone';

const stockageMemoire = () => {
  const valeurs = new Map<string, string>();
  return {
    getItem: (cle: string) => valeurs.get(cle) ?? null,
    setItem: (cle: string, valeur: string) => valeurs.set(cle, valeur),
    removeItem: (cle: string) => valeurs.delete(cle),
  } as unknown as Storage;
};
const regles = arbitrage.reglesArbitrage('sabre', 5, { minutes: 3, periodes: 1 });

describe('US-162 CA-8 : l’arbitrage gardé sur le téléphone', () => {
  it('se garde et se relit ; un chrono qui tournait revient arrêté au temps de la sauvegarde', () => {
    const stockage = stockageMemoire();
    let etat = arbitrage.marquer(arbitrage.nouvelArbitrage(regles), regles, 0, 1, 0);
    etat = arbitrage.basculerChrono(etat, 1_000);
    ecrireArbitrage('e1:poule-1-1', etat, 31_000, stockage);
    expect(lireArbitrage('e1:poule-1-1', stockage)).toMatchObject({
      scores: [1, 0],
      resteMs: 150_000,
      marcheDepuis: null,
    });
    expect(lireArbitrage('autre', stockage)).toBeNull();
    effacerArbitrage('e1:poule-1-1', stockage);
    expect(lireArbitrage('e1:poule-1-1', stockage)).toBeNull();
  });

  it('un état abîmé ou un stockage refusé fait repartir de zéro, sans erreur', () => {
    const stockage = stockageMemoire();
    stockage.setItem('poulePosition.arbitrage.x', '{"etat":{"scores":[1]},"sauveA":1}');
    expect(lireArbitrage('x', stockage)).toBeNull();
    stockage.setItem('poulePosition.arbitrage.y', 'pas du json');
    expect(lireArbitrage('y', stockage)).toBeNull();
    const refuse = {
      getItem: () => {
        throw new Error('refusé');
      },
      setItem: () => {
        throw new Error('refusé');
      },
      removeItem: () => {
        throw new Error('refusé');
      },
    } as unknown as Storage;
    expect(lireArbitrage('x', refuse)).toBeNull();
    expect(() => ecrireArbitrage('x', arbitrage.nouvelArbitrage(regles), 0, refuse)).not.toThrow();
    expect(() => effacerArbitrage('x', refuse)).not.toThrow();
    expect(lireArbitrage('x', null)).toBeNull();
  });
});

describe('US-162 CA-1, CA-4 et CA-8 : signaux et écran', () => {
  it('vibrer, biper et garder l’écran allumé ne cassent rien sans les API du navigateur', () => {
    expect(() => vibrer()).not.toThrow();
    expect(() => biper()).not.toThrow();
    expect(() => alerterFinDuTemps()).not.toThrow();
    const rendre = garderEcranAllume();
    expect(() => rendre()).not.toThrow();
  });

  it('garder l’écran allumé prend le verrou puis le rend', async () => {
    const release = vi.fn(() => Promise.resolve());
    const request = vi.fn(() => Promise.resolve({ release }));
    Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true });
    vi.stubGlobal('document', { visibilityState: 'visible', addEventListener: vi.fn(), removeEventListener: vi.fn() });
    const rendre = garderEcranAllume();
    await Promise.resolve();
    await Promise.resolve();
    rendre();
    expect(request).toHaveBeenCalledWith('screen');
    expect(release).toHaveBeenCalled();
    Reflect.deleteProperty(navigator, 'wakeLock');
    vi.unstubAllGlobals();
  });

  it('suit la largeur de l’écran (moins de 700 px : smartphone)', () => {
    const ecouteurs: (() => void)[] = [];
    const requete = {
      matches: true,
      addEventListener: (_: string, f: () => void) => ecouteurs.push(f),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal('matchMedia', () => requete);
    const vus: boolean[] = [];
    const arreter = suivreTelephone((oui) => vus.push(oui));
    requete.matches = false;
    ecouteurs.forEach((f) => f());
    arreter();
    expect(vus).toEqual([true, false]);
    expect(requete.removeEventListener).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
