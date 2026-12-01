// US-195 : style de sponsor de l'écran géant. « Orpi » n'est proposé que pour un écran qui montre une épreuve d'une
// compétition dont le nom contient « Orpi » (sans tenir compte des majuscules ni des accents).
import { STYLES_ECRAN, type StyleEcran } from '@poule-position/protocole';

const sansAccents = (texte: string) => texte.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Le nom d'une compétition évoque-t-il Orpi ? Le mot entier : « Challenge ORPI », « Orpi Cup », pas « Orpington ». */
export function estCompetitionOrpi(nom: string): boolean {
  return /(^|[^a-z0-9])orpi([^a-z0-9]|$)/.test(sansAccents(nom));
}

/** Les styles proposés pour un écran, d'après les compétitions de ses épreuves cochées. */
export function stylesProposes(
  groupes: readonly { competition: { nom: string }; epreuves: readonly { id: string }[] }[],
  cochees: readonly string[],
): StyleEcran[] {
  const orpi = groupes.some(
    ({ competition, epreuves }) =>
      estCompetitionOrpi(competition.nom) && epreuves.some(({ id }) => cochees.includes(id)),
  );
  return STYLES_ECRAN.filter((style) => style !== 'orpi' || orpi);
}
