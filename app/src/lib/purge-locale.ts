// US-202 : un PC efface lui-même ses copies d'épreuves dont la date de purge (US-201 CA-1) est atteinte, d'après ce qu'il
// connaît (dernières copies des manifestations et des compétitions, journal local). Sans réseau : la règle ne dépend que
// de l'horloge et des données du PC, pour qu'un PC qui ne se reconnecte plus ne garde pas des tireurs au-delà d'un an.
import {
  epreuvesAPurger,
  jourDeInstant,
  type CompetitionPurgeable,
  type EpreuvePurgeable,
  type ManifestationPurgeable,
} from '@poule-position/domaine';
import type { Journal } from './journal';

export interface ListesConnues {
  manifestations: readonly ManifestationPurgeable[];
  competitions: readonly CompetitionPurgeable[];
}

/** CA-1 à CA-3 : efface les copies à purger ce jour et renvoie leurs identifiants. */
export async function purgerCopiesLocales(
  journal: Journal,
  listes: ListesConnues,
  maintenant: number,
): Promise<string[]> {
  const epreuves: EpreuvePurgeable[] = [];
  for (const { epreuveId } of await journal.epreuvesLocales()) {
    const { epreuve } = await journal.lire(epreuveId);
    const evenements = await journal.evenements(epreuveId);
    const modifieeLe = evenements.at(-1)?.date ?? maintenant;
    epreuves.push({
      id: epreuveId,
      nom: epreuve?.nom ?? '',
      date: epreuve?.date ?? null,
      rattachement: epreuve?.rattachement ?? null,
      modifieeLe,
    });
  }
  const aPurger = epreuvesAPurger({ ...listes, epreuves }, jourDeInstant(maintenant));
  for (const epreuveId of aPurger) await journal.supprimerCopie(epreuveId);
  return aPurger;
}
