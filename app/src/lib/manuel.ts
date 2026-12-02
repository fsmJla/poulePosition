// Manuel utilisateur (US-208, planche 66) : chapitres rangés par groupe, écrits en Markdown dans `src/manuel/fr/` et
// intégrés au build (donc précachés : le manuel se lit hors ligne). Un chapitre peut aussi être un composant de
// l'application (« Comment ça s'organise », US-046).
import { analyserMarkdown, type Bloc } from './markdown';

export const GROUPES_MANUEL = ['preparer', 'derouler', 'diffuser', 'administrer', 'arbitres'] as const;
export type GroupeManuel = (typeof GROUPES_MANUEL)[number];

/** Chapitres affichés par un composant plutôt que par un fichier Markdown. */
export type ComposantChapitre = 'organisation';

export interface Chapitre {
  /** Identifiant, dans l'adresse `/aide/<id>`. */
  id: string;
  groupe: GroupeManuel;
  titre: string;
  blocs: Bloc[];
  composant?: ComposantChapitre;
}

/** Ordre du sommaire ; un chapitre Markdown a son fichier `src/manuel/fr/<id>.md`, dont le « # » donne le titre. */
export const ORDRE_CHAPITRES: readonly { id: string; groupe: GroupeManuel; composant?: ComposantChapitre }[] = [
  { id: 'premiers-pas', groupe: 'preparer' },
  { id: 'organisation', groupe: 'preparer', composant: 'organisation' },
  { id: 'creer-competition', groupe: 'preparer' },
  { id: 'inscriptions-emargement', groupe: 'preparer' },
  { id: 'poules', groupe: 'derouler' },
  { id: 'saisie-smartphone', groupe: 'derouler' },
  { id: 'tableau', groupe: 'derouler' },
  { id: 'impressions', groupe: 'derouler' },
  { id: 'ecran-direct', groupe: 'diffuser' },
  { id: 'sans-internet', groupe: 'diffuser' },
  { id: 'changer-de-pc', groupe: 'diffuser' },
  { id: 'comptes-acces', groupe: 'administrer' },
  { id: 'journal-purge', groupe: 'administrer' },
  { id: 'arbitre', groupe: 'arbitres' },
];

/** Premier chapitre, ouvert par `/aide`. */
export const CHAPITRE_ACCUEIL = 'premiers-pas';

const SOURCES = import.meta.glob<string>('../manuel/fr/*.md', { query: '?raw', import: 'default', eager: true });

/** Source Markdown d'un chapitre, d'après son identifiant ; undefined s'il n'a pas de fichier. */
function source(id: string, sources: Record<string, string>): string | undefined {
  return Object.entries(sources).find(([chemin]) => chemin.endsWith(`/${id}.md`))?.[1];
}

/**
 * Chapitres du manuel, dans l'ordre du sommaire. Le titre d'un chapitre Markdown est son « # » (retiré des blocs) ;
 * celui d'un composant vient de `titres`.
 */
export function construireChapitres(
  sources: Record<string, string>,
  titres: Record<ComposantChapitre, string>,
): Chapitre[] {
  return ORDRE_CHAPITRES.map(({ id, groupe, composant }) => {
    if (composant) return { id, groupe, composant, titre: titres[composant], blocs: [] };
    const texte = source(id, sources);
    if (texte === undefined) throw new Error(`Chapitre du manuel sans fichier : ${id}.md`);
    const blocs = analyserMarkdown(texte);
    const titre = blocs.find((bloc) => bloc.sorte === 'titre');
    if (!titre || titre.sorte !== 'titre') throw new Error(`Chapitre du manuel sans titre « # » : ${id}.md`);
    return { id, groupe, titre: titre.texte, blocs: blocs.filter((bloc) => bloc !== titre) };
  });
}

/** Chapitres du manuel intégré à l'application. */
export function chapitresDuManuel(titres: Record<ComposantChapitre, string>): Chapitre[] {
  return construireChapitres(SOURCES, titres);
}

/** Chapitres précédent et suivant, dans l'ordre du sommaire. */
export function voisins(chapitres: readonly Chapitre[], id: string): { precedent?: Chapitre; suivant?: Chapitre } {
  const rang = chapitres.findIndex((chapitre) => chapitre.id === id);
  if (rang < 0) return {};
  return { precedent: chapitres[rang - 1], suivant: chapitres[rang + 1] };
}

/** Groupes du sommaire qui ont au moins un chapitre, avec leurs chapitres. */
export function sommaire(chapitres: readonly Chapitre[]): { groupe: GroupeManuel; chapitres: Chapitre[] }[] {
  return GROUPES_MANUEL.map((groupe) => ({ groupe, chapitres: chapitres.filter((c) => c.groupe === groupe) })).filter(
    ({ chapitres: liste }) => liste.length > 0,
  );
}
