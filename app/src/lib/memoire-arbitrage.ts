// US-162 CA-8 : l'arbitrage d'un match gardé sur le téléphone (veille, rechargement, réseau coupé). Un chrono qui
// tournait est repris arrêté, au temps de la dernière sauvegarde : le temps passé page fermée ne compte pas.
import { arbitrage } from '@poule-position/domaine';

const PREFIXE = 'poulePosition.arbitrage.';

interface Garde {
  etat: arbitrage.EtatArbitrage;
  sauveA: number;
}

function stockageLocal(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** Une forme minimale : un état abîmé ou d'une autre version fait repartir de zéro. */
function lisible(brut: unknown): brut is Garde {
  if (brut === null || typeof brut !== 'object') return false;
  const { etat, sauveA } = brut as Partial<Garde>;
  return (
    typeof sauveA === 'number' &&
    etat !== null &&
    typeof etat === 'object' &&
    Array.isArray(etat.scores) &&
    etat.scores.length === 2 &&
    etat.scores.every((s) => Number.isInteger(s) && s >= 0) &&
    typeof etat.resteMs === 'number' &&
    typeof etat.periode === 'number' &&
    typeof etat.phase === 'string'
  );
}

export function lireArbitrage(cle: string, stockage: Storage | null = stockageLocal()): arbitrage.EtatArbitrage | null {
  try {
    const brut: unknown = JSON.parse(stockage?.getItem(PREFIXE + cle) ?? 'null');
    if (!lisible(brut)) return null;
    return arbitrage.arreter(arbitrage.completer(brut.etat), brut.sauveA);
  } catch {
    return null;
  }
}

export function ecrireArbitrage(
  cle: string,
  etat: arbitrage.EtatArbitrage,
  maintenant = Date.now(),
  stockage: Storage | null = stockageLocal(),
) {
  try {
    stockage?.setItem(PREFIXE + cle, JSON.stringify({ etat, sauveA: maintenant } satisfies Garde));
  } catch {
    // Stockage refusé (navigation privée) : l'arbitrage tient tant que la page reste ouverte.
  }
}

export function effacerArbitrage(cle: string, stockage: Storage | null = stockageLocal()) {
  try {
    stockage?.removeItem(PREFIXE + cle);
  } catch {
    // Rien à effacer.
  }
}
