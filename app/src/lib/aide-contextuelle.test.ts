import { describe, expect, it } from 'vitest';
import { CHAPITRE_DE_LA_PAGE, cheminAide } from './aide-contextuelle';
import { ORDRE_CHAPITRES } from './manuel';
import type { Page } from './routes';

describe('« ? » contextuel (US-209)', () => {
  it('US-209 CA-1 : « Aide » ouvre le chapitre de la page', () => {
    expect(cheminAide('creer')).toBe('/aide/creer-competition');
    expect(cheminAide('assistantManifestation')).toBe('/aide/creer-competition');
    expect(cheminAide('emargementEpreuve')).toBe('/aide/inscriptions-emargement');
  });

  it('US-209 CA-2 : une page sans chapitre dédié ouvre « Premiers pas » ; le manuel ramène à son accueil', () => {
    expect(cheminAide('organisateur')).toBe('/aide/premiers-pas');
    expect(cheminAide('manuel')).toBe('/aide');
    expect(cheminAide(undefined)).toBe('/aide');
  });

  it('US-209 CA-4 : chaque page est rattachée à un chapitre qui existe, ou déclarée sans aide', () => {
    const chapitres = new Set(ORDRE_CHAPITRES.map(({ id }) => id));
    for (const [page, chapitre] of Object.entries(CHAPITRE_DE_LA_PAGE) as [Page, string | null][]) {
      if (chapitre !== null) expect(chapitres.has(chapitre), `${page} → ${chapitre}`).toBe(true);
    }
  });
});
