// US-183 : l'onglet du navigateur d'une page d'épreuve de l'organisateur : son titre (« Sabre M13 H · Poules ») et son
// icône (une pastille à la couleur de l'épreuve, cerclée de celle de la compétition), pour s'y retrouver entre plusieurs
// onglets. Les pages publiques et l'écran géant gardent l'icône et le titre habituels.

/** Le titre de l'onglet : arme, catégorie, genre (initiale), puis l'étape ouverte. */
export function titreOnglet(
  { arme, categorie, sexe }: { arme: string; categorie: string | null; sexe: string | null },
  etape: string,
): string {
  return `${[arme, categorie, sexe?.charAt(0)].filter(Boolean).join(' ')} · ${etape}`;
}

/** L'icône de l'onglet : une image SVG en adresse `data:`. */
export function iconeOnglet(couleur: string, couleurCompetition: string): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">` +
    `<circle cx="16" cy="16" r="15" fill="${couleurCompetition}"/>` +
    `<circle cx="16" cy="16" r="10" fill="${couleur}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/**
 * Marque l'onglet (titre et icône) avec les couleurs de la charte (`--epreuve-N`, `--plan-N`) ; renvoie de quoi
 * remettre le titre et les icônes d'avant.
 */
export function marquerOnglet(titre: string, couleur: number, couleurCompetition: number): () => void {
  const style = getComputedStyle(document.documentElement);
  const valeur = (variable: string) => style.getPropertyValue(variable).trim() || '#5b6770';
  const icone = iconeOnglet(valeur(`--epreuve-${couleur}`), valeur(`--plan-${couleurCompetition}`));
  const liens = [...document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]')];
  const avant = { titre: document.title, icones: liens.map((lien) => [lien.href, lien.type] as const) };
  document.title = titre;
  for (const lien of liens) {
    lien.href = icone;
    lien.type = 'image/svg+xml';
  }
  return () => {
    document.title = avant.titre;
    liens.forEach((lien, i) => {
      const [href, type] = avant.icones[i]!;
      lien.href = href;
      lien.type = type;
    });
  };
}
