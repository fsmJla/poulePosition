import { describe, expect, it } from 'vitest';
import {
  courrielAccesAccepte,
  courrielAccesRefuse,
  courrielConfirmationAcces,
  courrielDejaUnCompte,
  courrielNouvelleDemande,
  courrielReinitialisation,
  echapperHtml,
} from './gabarits';
import { courrielValide } from './logique';

const LIEN = 'https://poule-position-livid.vercel.app/reinitialisation#AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

describe('e-mail de réinitialisation (US-019 CA-7)', () => {
  const courriel = courrielReinitialisation({ destinataire: 'julien@club.fr', nom: 'Julien Lameyre', lien: LIEN });

  it('US-019 CA-1 : objet, destinataire, et un e-mail complet', () => {
    expect(courriel.destinataire).toBe('julien@club.fr');
    expect(courriel.sujet).toBe('Poule Position : réinitialiser votre mot de passe');
    expect(courrielValide(courriel)).toBe(true);
  });

  it('US-019 CA-7 : bandeau ardoise avec « Poule Position » en blanc, et bouton sarcelle vers le lien', () => {
    expect(courriel.html).toMatch(/background(-color)?:\s*#2f4b4a/i);
    expect(courriel.html).toMatch(/color:\s*#ffffff[^>]*>\s*Poule Position/i);
    expect(courriel.html).toMatch(
      /<a href="[^"]+"[^>]*background(-color)?:\s*#066f6c[^>]*>\s*Choisir un nouveau mot de passe/i,
    );
    expect(courriel.html).toContain(`href="${LIEN}"`);
  });

  it('US-019 CA-7 : lien en clair, durée de validité et mention « ignorez cet e-mail », sans image ni feuille de style', () => {
    expect(courriel.html.split(LIEN).length - 1).toBeGreaterThanOrEqual(2);
    expect(courriel.html).toContain('1 heure');
    expect(courriel.html).toContain('Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail.');
    expect(courriel.html).not.toMatch(/<img|<style|<link|var\(--/i);
  });

  it('US-019 CA-7 : une version texte l’accompagne, avec le nom, le lien et la durée', () => {
    expect(courriel.texte).toContain('Bonjour Julien Lameyre,');
    expect(courriel.texte).toContain(LIEN);
    expect(courriel.texte).toContain('1 heure');
    expect(courriel.texte).toContain('ignorez cet e-mail');
    expect(courriel.texte).not.toMatch(/<[a-z]/i);
  });

  it('US-019 : le nom est échappé dans le HTML (pas d’injection de balises)', () => {
    const piege = courrielReinitialisation({
      destinataire: 'julien@club.fr',
      nom: '<script>alert(1)</script> & "Cie"',
      lien: LIEN,
    });
    expect(piege.html).not.toContain('<script>');
    expect(piege.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt; &amp; &quot;Cie&quot;');
  });

  it('echapperHtml échappe les cinq caractères spéciaux', () => {
    expect(echapperHtml(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
  });
});

describe('e-mails de la demande d’accès (US-197, US-198)', () => {
  const LIEN_ACCES = 'https://poule-position-livid.vercel.app/acces/confirmation#BBBB';

  it('US-197 CA-3 : lien de confirmation, durée de 1 heure, bouton et version texte', () => {
    const courriel = courrielConfirmationAcces({ destinataire: 'c@club.fr', nom: 'Camille', lien: LIEN_ACCES });
    expect(courriel.sujet).toBe('Poule Position : confirmez votre demande d’accès');
    expect(courrielValide(courriel)).toBe(true);
    expect(courriel.html).toMatch(/<a href="[^"]+"[^>]*>\s*Confirmer mon adresse e-mail/);
    expect(courriel.html.split(LIEN_ACCES).length - 1).toBeGreaterThanOrEqual(2);
    expect(courriel.html).toContain('1 heure');
    expect(courriel.texte).toContain('Bonjour Camille,');
    expect(courriel.texte).toContain(LIEN_ACCES);
    expect(courriel.html).not.toMatch(/<img|<style|var\(--/i);
  });

  it('US-197 CA-4 : « Vous avez déjà un compte » mène à « Mot de passe oublié »', () => {
    const lien = 'https://poule-position-livid.vercel.app/mot-de-passe-oublie';
    const courriel = courrielDejaUnCompte({ destinataire: 'orga@club.fr', lien });
    expect(courriel.sujet).toBe('Poule Position : vous avez déjà un compte');
    expect(courrielValide(courriel)).toBe(true);
    expect(courriel.html).toMatch(/<a href="[^"]+"[^>]*>\s*Mot de passe oublié/);
    expect(courriel.texte).toContain(lien);
    expect(courriel.html).not.toContain('heure');
  });

  it('US-198 CA-1 : nouvelle demande aux administrateurs, nom et e-mail échappés', () => {
    const courriel = courrielNouvelleDemande({
      destinataire: 'admin@club.fr',
      nom: '<b>Nina</b>',
      email: 'nina@club.fr',
      lien: 'https://poule-position-livid.vercel.app/comptes',
    });
    expect(courriel.sujet).toBe('Nouvelle demande d’accès : <b>Nina</b>');
    expect(courrielValide(courriel)).toBe(true);
    expect(courriel.html).toContain('&lt;b&gt;Nina&lt;/b&gt;');
    expect(courriel.html).not.toContain('<b>Nina</b>');
    expect(courriel.html).toContain('Son e-mail est vérifié.');
    expect(courriel.html).toMatch(
      /<a href="https:\/\/poule-position-livid\.vercel\.app\/comptes"[^>]*>\s*Traiter la demande/,
    );
    expect(courriel.texte).toContain('Traiter la demande : https://poule-position-livid.vercel.app/comptes');
  });
});

describe('e-mails de la décision (US-199)', () => {
  it('US-199 CA-2 : accès ouvert, bouton « Choisir mon mot de passe », valable 7 jours', () => {
    const lien = 'https://poule-position-livid.vercel.app/reinitialisation#CCCC';
    const courriel = courrielAccesAccepte({ destinataire: 'a@club.fr', nom: 'Ana', lien });
    expect(courriel.sujet).toBe('Poule Position : votre accès est ouvert');
    expect(courrielValide(courriel)).toBe(true);
    expect(courriel.html).toMatch(/<a href="[^"]+"[^>]*>s*Choisir mon mot de passe/);
    expect(courriel.html).toContain('7 jours');
    expect(courriel.texte).toContain(lien);
    expect(courriel.texte).toContain('Mot de passe oublié');
  });

  it('US-199 CA-3 : refus, sans lien, nom échappé', () => {
    const courriel = courrielAccesRefuse({ destinataire: 'r@club.fr', nom: '<i>Rémi</i>' });
    expect(courriel.sujet).toBe('Poule Position : votre demande d’accès n’a pas été acceptée');
    expect(courrielValide(courriel)).toBe(true);
    expect(courriel.html).toContain('&lt;i&gt;Rémi&lt;/i&gt;');
    expect(courriel.html).not.toContain('<a ');
    expect(courriel.texte).toContain('n’a pas été acceptée');
  });
});
