import { describe, expect, it } from 'vitest';
import { analyserReponseInvitation, estJetonLien, lienInvitation } from './acces';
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
