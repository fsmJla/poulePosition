import { describe, expect, it } from 'vitest';
import {
  analyserDemandeAcceptation,
  analyserDemandeAcces,
  analyserDemandeConfirmation,
  analyserReponseApercuDemande,
  analyserReponseDemandesEnAttente,
  analyserReponseInvitation,
  analyserReponseSimple,
  estJetonLien,
  lienInvitation,
} from './acces';
import { nouveauJeton } from './reinitialisation';

describe('US-196 : lien d’invitation', () => {
  const jeton = nouveauJeton();

  it('reconnaît un jeton de lien bien formé, et lui seul', () => {
    expect(estJetonLien(jeton)).toBe(true);
    expect(estJetonLien(jeton.slice(1))).toBe(false);
    expect(estJetonLien(`${jeton}=`)).toBe(false);
    expect(estJetonLien('pas un jeton !')).toBe(false);
    expect(estJetonLien(42)).toBe(false);
  });

  it('CA-1 / CA-4 : lit le jeton, ou null si le lien est désactivé', () => {
    expect(analyserReponseInvitation({ ok: true, jeton })).toEqual({ ok: true, jeton });
    expect(analyserReponseInvitation({ ok: true, jeton: null })).toEqual({ ok: true, jeton: null });
  });

  it('CA-5 : transmet le refus du serveur ; rejette une réponse inattendue', () => {
    expect(analyserReponseInvitation({ ok: false, erreur: 'ACCES_REFUSE' })).toEqual({
      ok: false,
      erreur: 'ACCES_REFUSE',
    });
    expect(analyserReponseInvitation({ ok: true, jeton: 'abc' })).toEqual({ ok: false, erreur: 'REPONSE_INVALIDE' });
    expect(analyserReponseInvitation({ ok: true })).toEqual({ ok: false, erreur: 'REPONSE_INVALIDE' });
    expect(analyserReponseInvitation('n’importe quoi')).toEqual({ ok: false, erreur: 'REPONSE_INVALIDE' });
  });

  it('CA-1 : le lien ouvre /acces avec le jeton dans le fragment', () => {
    expect(lienInvitation('https://poule-position.vercel.app/', jeton)).toBe(
      `https://poule-position.vercel.app/acces#${jeton}`,
    );
  });
});

describe('US-197 : demande d’accès et confirmation', () => {
  const invitation = nouveauJeton();

  it('CA-1 : normalise l’e-mail et le nom d’une demande bien formée', () => {
    expect(analyserDemandeAcces({ invitation, nom: '  Camille Martin ', email: ' Camille@Gmail.com ' })).toEqual({
      ok: true,
      demande: { invitation, nom: 'Camille Martin', email: 'camille@gmail.com' },
    });
  });

  it('CA-1 / CA-2 : refuse un jeton, un e-mail ou un nom invalide, ou un champ en trop', () => {
    const valide = { invitation, nom: 'Camille', email: 'c@club.fr' };
    expect(analyserDemandeAcces({ ...valide, invitation: 'court' })).toEqual({ ok: false });
    expect(analyserDemandeAcces({ ...valide, email: 'pas-un-email' })).toEqual({ ok: false });
    expect(analyserDemandeAcces({ ...valide, nom: '   ' })).toEqual({ ok: false });
    expect(analyserDemandeAcces({ ...valide, role: 'administrateur' })).toEqual({ ok: false });
    expect(analyserDemandeAcces(null)).toEqual({ ok: false });
  });

  it('CA-5 : lit le jeton d’une confirmation, et lui seul', () => {
    expect(analyserDemandeConfirmation({ jeton: invitation })).toEqual({ ok: true, jeton: invitation });
    expect(analyserDemandeConfirmation({ jeton: 'x' })).toEqual({ ok: false });
    expect(analyserDemandeConfirmation({ jeton: invitation, nom: 'x' })).toEqual({ ok: false });
  });

  it('CA-5 / CA-6 : lit l’aperçu d’une demande, ou le refus du lien', () => {
    expect(analyserReponseApercuDemande({ ok: true, nom: 'Camille', email: 'c@club.fr' })).toEqual({
      ok: true,
      nom: 'Camille',
      email: 'c@club.fr',
    });
    expect(analyserReponseApercuDemande({ ok: false, erreur: 'LIEN_INVALIDE' })).toEqual({
      ok: false,
      erreur: 'LIEN_INVALIDE',
    });
    expect(analyserReponseApercuDemande({ ok: true, nom: 1 })).toEqual({ ok: false, erreur: 'REPONSE_INVALIDE' });
  });

  it('CA-2 : une réponse simple transmet INVITATION_INVALIDE', () => {
    expect(analyserReponseSimple({ ok: true })).toEqual({ ok: true });
    expect(analyserReponseSimple({ ok: false, erreur: 'INVITATION_INVALIDE' })).toEqual({
      ok: false,
      erreur: 'INVITATION_INVALIDE',
    });
  });
});

describe('US-199 : demandes en attente, acceptation', () => {
  const demande = { id: 'd1', nom: 'Camille', email: 'c@club.fr', demandeeLe: 1_795_000_000_000 };

  it('CA-1 : lit la liste des demandes en attente', () => {
    expect(analyserReponseDemandesEnAttente({ ok: true, demandes: [demande] })).toEqual({
      ok: true,
      demandes: [demande],
    });
    expect(analyserReponseDemandesEnAttente({ ok: true, demandes: [{ ...demande, demandeeLe: 'hier' }] })).toEqual({
      ok: false,
      erreur: 'REPONSE_INVALIDE',
    });
    expect(analyserReponseDemandesEnAttente({ ok: true })).toEqual({ ok: false, erreur: 'REPONSE_INVALIDE' });
    expect(analyserReponseDemandesEnAttente({ ok: false, erreur: 'DEMANDE_TRAITEE' })).toEqual({
      ok: false,
      erreur: 'DEMANDE_TRAITEE',
    });
  });

  it('CA-2 : l’acceptation porte exactement un rôle connu', () => {
    expect(analyserDemandeAcceptation({ role: 'organisateur' })).toEqual({ ok: true, role: 'organisateur' });
    expect(analyserDemandeAcceptation({ role: 'administrateur' })).toEqual({ ok: true, role: 'administrateur' });
    expect(analyserDemandeAcceptation({ role: 'arbitre' })).toEqual({ ok: false });
    expect(analyserDemandeAcceptation({ role: 'organisateur', nom: 'x' })).toEqual({ ok: false });
  });
});
