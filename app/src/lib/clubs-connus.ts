// US-172 CA-1 : les clubs connus sur ce PC, d'après les tireurs des épreuves gardées localement (donc aussi hors ligne),
// du plus représenté au moins représenté, pour proposer le club organisateur d'une manifestation.
import { cleTexte, tireursDe, type Epreuve } from '@poule-position/domaine';

export interface ClubConnu {
  club: string;
  nombre: number;
}

/** Les clubs des tireurs de ces épreuves, chacun une fois (sans tenir compte des accents ni de la casse). */
export function clubsDesEpreuves(epreuves: readonly (Epreuve | null)[]): ClubConnu[] {
  const clubs = new Map<string, ClubConnu>();
  for (const epreuve of epreuves) {
    for (const { club } of epreuve ? tireursDe(epreuve) : []) {
      const nom = club.trim();
      if (!nom) continue;
      const cle = cleTexte(nom);
      const connu = clubs.get(cle);
      if (connu) connu.nombre += 1;
      else clubs.set(cle, { club: nom, nombre: 1 });
    }
  }
  return [...clubs.values()].sort((a, b) => b.nombre - a.nombre || a.club.localeCompare(b.club, 'fr'));
}

/** Lit les épreuves gardées sur ce PC ; une lecture qui échoue est ignorée. */
export async function lireClubsConnus(journal: {
  epreuvesLocales: () => Promise<{ epreuveId: string }[]>;
  lire: (id: string) => Promise<{ epreuve: Epreuve | null }>;
}): Promise<ClubConnu[]> {
  try {
    const epreuves = await Promise.all(
      (await journal.epreuvesLocales()).map(async ({ epreuveId }) => (await journal.lire(epreuveId)).epreuve),
    );
    return clubsDesEpreuves(epreuves);
  } catch {
    return [];
  }
}
