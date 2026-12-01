// US-194 : « Fermer » sur le bandeau des saisies smartphone écartées (US-102 CA-7) est retenu par épreuve, sur ce PC :
// le bandeau ne revient qu'avec une nouvelle saisie écartée, pas à chaque changement de page ou rechargement.
const PREFIXE = 'poulePosition.ecarteesVues.';

function stockageLocal(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** La date de la saisie écartée la plus récente déjà vue (0 si aucune). */
export function lireEcarteesVues(epreuveId: string, stockage: Storage | null = stockageLocal()): number {
  try {
    const brut = Number(stockage?.getItem(PREFIXE + epreuveId) ?? 0);
    return Number.isFinite(brut) && brut > 0 ? brut : 0;
  } catch {
    return 0;
  }
}

export function marquerEcarteesVues(epreuveId: string, date: number, stockage: Storage | null = stockageLocal()): void {
  try {
    stockage?.setItem(PREFIXE + epreuveId, String(date));
  } catch {
    // Stockage refusé (navigation privée…) : le bandeau reste fermé jusqu'au prochain rechargement.
  }
}

/** Le bandeau se montre s'il existe une saisie écartée plus récente que la dernière vue. */
export function ecarteesNonVues(dates: readonly number[], vuJusqua: number): boolean {
  return dates.some((d) => d > vuJusqua);
}
