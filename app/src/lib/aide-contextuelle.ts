// « ? » contextuel (US-209) : le bouton « Aide » de l'entête ouvre le chapitre du manuel qui correspond à l'écran
// courant. Chaque page est rattachée explicitement : une nouvelle page oublie ce choix et le typage échoue (CA-4).
import { CHAPITRE_ACCUEIL } from './manuel';
import { CHEMINS, cheminChapitre, type Page } from './routes';

/**
 * Chapitre de chaque page. `null` : page publique, sans entête de l'organisateur ni bouton « Aide ». Une page sans
 * chapitre dédié est rattachée à « Premiers pas » (CA-2). Les chapitres des US-211 à US-214 remplaceront ces
 * rattachements au fur et à mesure.
 */
export const CHAPITRE_DE_LA_PAGE = {
  accueil: null,
  connexion: null,
  motDePasseOublie: null,
  reinitialisation: null,
  demandeAcces: null,
  confirmationAcces: null,
  confidentialite: null,
  direct: null,
  saisie: null,
  ecran: null,
  organisateur: CHAPITRE_ACCUEIL,
  motDePasse: CHAPITRE_ACCUEIL,
  comptes: CHAPITRE_ACCUEIL,
  profil: CHAPITRE_ACCUEIL,
  creer: 'creer-competition',
  assistantManifestation: 'creer-competition',
  manifestation: 'creer-competition',
  grilleEpreuves: 'creer-competition',
  nouvelleEpreuve: 'creer-competition',
  epreuve: CHAPITRE_ACCUEIL,
  modifierEpreuve: CHAPITRE_ACCUEIL,
  formuleEpreuve: CHAPITRE_ACCUEIL,
  inscriptionsEpreuve: 'inscriptions-emargement',
  emargementEpreuve: 'inscriptions-emargement',
  poulesEpreuve: CHAPITRE_ACCUEIL,
  classementEpreuve: CHAPITRE_ACCUEIL,
  tableauEpreuve: CHAPITRE_ACCUEIL,
  impressionsEpreuve: CHAPITRE_ACCUEIL,
  imprimerDocument: CHAPITRE_ACCUEIL,
  parametresEpreuve: CHAPITRE_ACCUEIL,
  impressionAcces: CHAPITRE_ACCUEIL,
  ecransCompetition: CHAPITRE_ACCUEIL,
  manuel: null,
} as const satisfies Record<Page, string | null>;

/**
 * Adresse ouverte par « Aide » depuis une page. Dans le manuel, « Aide » ramène à son accueil ; une page publique
 * (sans chapitre) aussi.
 */
export function cheminAide(page: Page | undefined): string {
  const chapitre = page ? CHAPITRE_DE_LA_PAGE[page] : null;
  return chapitre ? cheminChapitre(chapitre) : CHEMINS.manuel;
}
