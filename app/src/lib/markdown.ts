// Manuel utilisateur (US-208) : sous-ensemble de Markdown suffisant pour les chapitres, converti en blocs typés que
// Svelte affiche sans HTML libre ({@html} n'est jamais utilisé). Reconnus : « # » titre, « ## » intertitre, paragraphes,
// listes « 1. » et « - », encadré « > », capture « ![légende](capture:nom) » et tutoriel vidéo
// « ![légende](video:nom?apercu=capture) » (US-217), seuls sur leur ligne ; dans le texte,
// « **gras** » et « [texte](/chemin) » (liens internes seulement : un lien externe reste du texte).

export type Morceau =
  | { sorte: 'texte'; texte: string }
  | { sorte: 'gras'; texte: string }
  | { sorte: 'lien'; texte: string; chemin: string };

export type Bloc =
  | { sorte: 'titre'; texte: string }
  | { sorte: 'intertitre'; texte: string }
  | { sorte: 'paragraphe'; morceaux: Morceau[] }
  | { sorte: 'liste'; ordonnee: boolean; elements: Morceau[][] }
  | { sorte: 'encadre'; morceaux: Morceau[] }
  | { sorte: 'capture'; nom: string; legende: string }
  /** US-217 : tutoriel vidéo, avec la capture qui sert d'aperçu. */
  | { sorte: 'video'; nom: string; legende: string; apercu: string | null };

const MOTIF_EN_LIGNE = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
const MOTIF_CAPTURE = /^!\[([^\]]*)\]\(capture:([a-z0-9-]+)\)$/;
const MOTIF_VIDEO = /^!\[([^\]]*)\]\(video:([a-z0-9-]+)(?:\?apercu=([a-z0-9-]+))?\)$/;
const MOTIF_ORDONNEE = /^\d+\.\s+/;
const MOTIF_PUCE = /^[-*]\s+/;

/** Texte d'une ligne en morceaux : texte simple, gras et liens internes. */
export function analyserEnLigne(texte: string): Morceau[] {
  const morceaux: Morceau[] = [];
  let debut = 0;
  const ajouterTexte = (fin: number) => {
    if (fin > debut) morceaux.push({ sorte: 'texte', texte: texte.slice(debut, fin) });
  };
  for (const trouve of texte.matchAll(MOTIF_EN_LIGNE)) {
    const position = trouve.index;
    ajouterTexte(position);
    const [, gras, libelle, chemin] = trouve;
    if (gras !== undefined) morceaux.push({ sorte: 'gras', texte: gras });
    else if (libelle !== undefined && chemin?.startsWith('/') && !chemin.startsWith('//')) {
      morceaux.push({ sorte: 'lien', texte: libelle, chemin });
    } else morceaux.push({ sorte: 'texte', texte: libelle ?? '' });
    debut = position + trouve[0].length;
  }
  ajouterTexte(texte.length);
  // Deux textes voisins (lien externe ramené au texte) se fusionnent.
  return morceaux.reduce<Morceau[]>((fusion, morceau) => {
    const dernier = fusion.at(-1);
    if (dernier?.sorte === 'texte' && morceau.sorte === 'texte') dernier.texte += morceau.texte;
    else fusion.push({ ...morceau });
    return fusion;
  }, []);
}

/** Chapitre Markdown en blocs ; les lignes vides séparent les paragraphes, listes et encadrés. */
export function analyserMarkdown(source: string): Bloc[] {
  const blocs: Bloc[] = [];
  let paragraphe: string[] = [];
  let encadre: string[] = [];
  let liste: { ordonnee: boolean; elements: string[] } | null = null;

  const fermer = () => {
    if (paragraphe.length) blocs.push({ sorte: 'paragraphe', morceaux: analyserEnLigne(paragraphe.join(' ')) });
    if (encadre.length) blocs.push({ sorte: 'encadre', morceaux: analyserEnLigne(encadre.join(' ')) });
    if (liste) blocs.push({ sorte: 'liste', ordonnee: liste.ordonnee, elements: liste.elements.map(analyserEnLigne) });
    paragraphe = [];
    encadre = [];
    liste = null;
  };

  for (const brute of source.replace(/\r\n?/g, '\n').split('\n')) {
    // Typographie française : l'apostrophe droite devient l'apostrophe typographique, comme dans l'interface.
    const ligne = brute.trim().replaceAll("'", '’');
    if (!ligne) {
      fermer();
      continue;
    }
    const capture = MOTIF_CAPTURE.exec(ligne);
    const video = MOTIF_VIDEO.exec(ligne);
    const ordonnee = MOTIF_ORDONNEE.test(ligne);
    const puce = MOTIF_PUCE.test(ligne);
    if (ligne.startsWith('## ')) {
      fermer();
      blocs.push({ sorte: 'intertitre', texte: ligne.slice(3).trim() });
    } else if (ligne.startsWith('# ')) {
      fermer();
      blocs.push({ sorte: 'titre', texte: ligne.slice(2).trim() });
    } else if (capture) {
      fermer();
      blocs.push({ sorte: 'capture', legende: capture[1] ?? '', nom: capture[2] ?? '' });
    } else if (video) {
      fermer();
      blocs.push({ sorte: 'video', legende: video[1] ?? '', nom: video[2] ?? '', apercu: video[3] ?? null });
    } else if (ligne.startsWith('>')) {
      if (!encadre.length) fermer();
      encadre.push(ligne.replace(/^>\s?/, ''));
    } else if (ordonnee || puce) {
      const sorte = ordonnee;
      if (!liste || liste.ordonnee !== sorte) {
        fermer();
        liste = { ordonnee: sorte, elements: [] };
      }
      liste.elements.push(ligne.replace(ordonnee ? MOTIF_ORDONNEE : MOTIF_PUCE, ''));
    } else if (liste) {
      // Ligne de continuation d'un élément de liste.
      const elements = (liste as { elements: string[] }).elements;
      elements[elements.length - 1] += ` ${ligne}`;
    } else if (encadre.length) encadre.push(ligne);
    else paragraphe.push(ligne);
  }
  fermer();
  return blocs;
}
