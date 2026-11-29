// US-173 à US-175 : le logo du club organisateur d'un élément (épreuve, compétition, manifestation), hérité comme
// l'affiche (US-030 CA-4). Son contenu est gardé sur l'appareil, pour rester affichable et imprimable hors ligne.
import type { ProprietaireFichier } from '@poule-position/domaine';
import { fichiersEffectifs, type ClientFichiers } from './fichiers';

export type ChaineFichiers = { proprietaire: ProprietaireFichier; id: string | null | undefined }[];

/** Le contenu du logo de la chaîne (l'élément, puis ses parents), ou null s'il n'y en a pas ou s'il est indisponible. */
export async function contenuLogo(
  client: Pick<ClientFichiers, 'lister' | 'contenu'>,
  chaine: ChaineFichiers,
): Promise<Blob | null> {
  try {
    const reponse = await client.lister();
    const fichiers = reponse.ok ? reponse.fichiers : (reponse.copie?.fichiers ?? []);
    const logo = fichiersEffectifs(fichiers, chaine).logo;
    return logo ? await client.contenu(logo.nom) : null;
  } catch {
    return null;
  }
}
