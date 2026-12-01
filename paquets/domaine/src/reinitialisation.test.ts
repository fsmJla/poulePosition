import { describe, expect, it } from 'vitest';
import {
  demandeAutorisee,
  expirationLien,
  lienExpire,
  noterDemande,
  DUREE_LIEN_ACCEPTATION,
  DUREE_LIEN_REINITIALISATION,
  expirationLienAcceptation,
  MAX_DEMANDES_REINITIALISATION,
  FENETRE_DEMANDES_REINITIALISATION,
} from './reinitialisation';

const MINUTE = 60_000;
const T0 = Date.UTC(2026, 9, 27, 18);

describe('lien de réinitialisation (US-019)', () => {
  it('US-019 CA-3 : un lien vaut 1 heure', () => {
    expect(DUREE_LIEN_REINITIALISATION).toBe(60 * MINUTE);
    expect(expirationLien(T0)).toBe(T0 + 60 * MINUTE);
  });

  it('US-019 CA-3 : un lien est expiré à partir de sa date d’expiration', () => {
    const expireLe = expirationLien(T0);
    expect(lienExpire(expireLe, expireLe - 1)).toBe(false);
    expect(lienExpire(expireLe, expireLe)).toBe(true);
  });
});

describe('limite des demandes (US-019 CA-5)', () => {
  it('US-019 CA-5 : 3 demandes par heure pour un même compte', () => {
    expect(MAX_DEMANDES_REINITIALISATION).toBe(3);
    expect(FENETRE_DEMANDES_REINITIALISATION).toBe(60 * MINUTE);
  });

  it('US-019 CA-5 : la 4e demande dans l’heure est refusée, puis acceptée une fois la plus ancienne sortie de l’heure', () => {
    let demandes: number[] = [];
    for (let i = 0; i < 3; i++) {
      expect(demandeAutorisee(demandes, T0 + i * MINUTE)).toBe(true);
      demandes = noterDemande(demandes, T0 + i * MINUTE);
    }
    expect(demandeAutorisee(demandes, T0 + 10 * MINUTE)).toBe(false);
    expect(demandeAutorisee(demandes, T0 + 60 * MINUTE)).toBe(true);
  });

  it('noterDemande oublie les demandes de plus d’une heure et ne modifie pas la liste reçue', () => {
    const anciennes = [T0, T0 + MINUTE];
    // À T0 + 60 min 30 s, la demande de T0 a plus d'une heure, celle de T0 + 1 min non.
    const maintenant = T0 + 60 * MINUTE + 30_000;
    expect(noterDemande(anciennes, maintenant)).toEqual([T0 + MINUTE, maintenant]);
    expect(anciennes).toEqual([T0, T0 + MINUTE]);
  });
});

describe('lien d’acceptation d’une demande d’accès (US-199)', () => {
  it('US-199 CA-2 : vaut 7 jours', () => {
    expect(DUREE_LIEN_ACCEPTATION).toBe(7 * 24 * 60 * MINUTE);
    expect(expirationLienAcceptation(1_000)).toBe(1_000 + DUREE_LIEN_ACCEPTATION);
    expect(lienExpire(expirationLienAcceptation(0), 7 * 24 * 60 * MINUTE - 1)).toBe(false);
    expect(lienExpire(expirationLienAcceptation(0), 7 * 24 * 60 * MINUTE)).toBe(true);
  });
});
