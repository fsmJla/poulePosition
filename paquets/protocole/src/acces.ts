// Demandes d'accès par lien d'invitation (US-196 à US-199, docs/protocole.md §9 bis) : lien d'invitation du club,
// demande et confirmation par e-mail, traitement par un administrateur.
import { normaliserEmail, validerEmail, validerNom, ROLES, type Role } from '@poule-position/domaine';
import { CODES_ERREUR_SESSION, type CodeErreurSession, type ErreurReponse } from './session';
import { aExactementLesChamps } from './validation';
import { decoderBase64Url, encoderBase64Url } from './authentification';
import { TAILLE_JETON } from './reinitialisation';

function estObjet(brut: unknown): brut is Record<string, unknown> {
  return brut !== null && typeof brut === 'object' && !Array.isArray(brut);
}

function erreurDe(brut: unknown): { ok: false; erreur: ErreurReponse } {
  const code = estObjet(brut) && brut.ok === false ? brut.erreur : undefined;
  const connu = (CODES_ERREUR_SESSION as readonly unknown[]).includes(code);
  return { ok: false, erreur: connu ? (code as CodeErreurSession) : 'REPONSE_INVALIDE' };
}

/** Vrai pour un jeton de lien bien formé (256 bits en base64url, comme celui d'US-019). */
export function estJetonLien(valeur: unknown): valeur is string {
  if (typeof valeur !== 'string') return false;
  try {
    const octets = decoderBase64Url(valeur);
    return octets.length === TAILLE_JETON && encoderBase64Url(octets) === valeur;
  } catch {
    return false;
  }
}

/**
 * US-196 : réponse de `GET`, `POST` et `DELETE /acces/invitation` : le jeton du lien d'invitation du club, ou null
 * s'il est désactivé.
 */
export function analyserReponseInvitation(
  brut: unknown,
): { ok: true; jeton: string | null } | { ok: false; erreur: ErreurReponse } {
  if (!estObjet(brut) || brut.ok !== true) return erreurDe(brut);
  if (brut.jeton !== null && !estJetonLien(brut.jeton)) return { ok: false, erreur: 'REPONSE_INVALIDE' };
  return { ok: true, jeton: brut.jeton };
}

/** US-196 CA-1 : lien d'invitation, ouvert dans l'application ; le jeton est dans le fragment (jamais envoyé). */
export function lienInvitation(origine: string, jeton: string): string {
  return `${origine.replace(/\/+$/, '')}/acces#${jeton}`;
}

/** US-197 : corps de `POST /acces/demande` : le jeton du lien d'invitation, le nom et l'e-mail de la personne. */
export interface DemandeAcces {
  invitation: string;
  nom: string;
  email: string;
}

/** US-197 CA-1 : exactement `{ invitation, nom, email }` ; e-mail normalisé, nom sans espaces autour (règles d'US-007). */
export function analyserDemandeAcces(brut: unknown): { ok: true; demande: DemandeAcces } | { ok: false } {
  const objet = aExactementLesChamps(brut, ['email', 'invitation', 'nom']);
  if (!objet || !estJetonLien(objet.invitation)) return { ok: false };
  const { email, nom } = objet;
  if (typeof email !== 'string' || validerEmail(email) !== null) return { ok: false };
  if (typeof nom !== 'string' || validerNom(nom) !== null) return { ok: false };
  return { ok: true, demande: { invitation: objet.invitation, nom: nom.trim(), email: normaliserEmail(email) } };
}

/** US-197 CA-5 : corps de `POST /acces/confirmation` et de `POST /acces/confirmation/apercu`, exactement `{ jeton }`. */
export function analyserDemandeConfirmation(brut: unknown): { ok: true; jeton: string } | { ok: false } {
  const objet = aExactementLesChamps(brut, ['jeton']);
  return objet && estJetonLien(objet.jeton) ? { ok: true, jeton: objet.jeton } : { ok: false };
}

/** US-197 CA-5 : réponse de `POST /acces/confirmation/apercu` : le nom et l'e-mail de la demande à confirmer. */
export function analyserReponseApercuDemande(
  brut: unknown,
): { ok: true; nom: string; email: string } | { ok: false; erreur: ErreurReponse } {
  if (!estObjet(brut) || brut.ok !== true) return erreurDe(brut);
  if (typeof brut.nom !== 'string' || typeof brut.email !== 'string') return { ok: false, erreur: 'REPONSE_INVALIDE' };
  return { ok: true, nom: brut.nom, email: brut.email };
}

/** Réponse `{ ok: true }` d'une demande ou d'une confirmation (US-197), ou le refus du serveur. */
export function analyserReponseSimple(brut: unknown): { ok: true } | { ok: false; erreur: ErreurReponse } {
  return estObjet(brut) && brut.ok === true ? { ok: true } : erreurDe(brut);
}

/** US-199 : demande d'accès confirmée, en attente d'un administrateur. */
export interface DemandeEnAttente {
  id: string;
  nom: string;
  email: string;
  /** Date de la confirmation de l'e-mail, en millisecondes. */
  demandeeLe: number;
}

function analyserDemandeEnAttente(brut: unknown): DemandeEnAttente | null {
  if (!estObjet(brut)) return null;
  const { id, nom, email, demandeeLe } = brut;
  if (typeof id !== 'string' || typeof nom !== 'string' || typeof email !== 'string') return null;
  if (typeof demandeeLe !== 'number' || !Number.isFinite(demandeeLe)) return null;
  return { id, nom, email, demandeeLe };
}

/** US-199 CA-1 : réponse de `GET /acces/demandes`, les demandes en attente. */
export function analyserReponseDemandesEnAttente(
  brut: unknown,
): { ok: true; demandes: DemandeEnAttente[] } | { ok: false; erreur: ErreurReponse } {
  if (!estObjet(brut) || brut.ok !== true) return erreurDe(brut);
  if (!Array.isArray(brut.demandes)) return { ok: false, erreur: 'REPONSE_INVALIDE' };
  const demandes = brut.demandes.map(analyserDemandeEnAttente);
  if (demandes.some((demande) => demande === null)) return { ok: false, erreur: 'REPONSE_INVALIDE' };
  return { ok: true, demandes: demandes as DemandeEnAttente[] };
}

/** US-199 CA-2 : corps de `POST /acces/demandes/<id>/acceptation`, exactement `{ role }`. */
export function analyserDemandeAcceptation(brut: unknown): { ok: true; role: Role } | { ok: false } {
  const objet = aExactementLesChamps(brut, ['role']);
  return objet && (ROLES as readonly unknown[]).includes(objet.role)
    ? { ok: true, role: objet.role as Role }
    : { ok: false };
}
