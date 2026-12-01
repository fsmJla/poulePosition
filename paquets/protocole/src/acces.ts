// Demandes d'accès par lien d'invitation (US-196 à US-199, docs/protocole.md §9 bis) : lien d'invitation du club,
// demande et confirmation par e-mail, traitement par un administrateur.
import { CODES_ERREUR_SESSION, type CodeErreurSession, type ErreurReponse } from './session';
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
