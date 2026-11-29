import { describe, expect, it } from 'vitest';
import { iconeOnglet, titreOnglet } from './onglet-epreuve';

describe('US-183 : l’onglet d’une épreuve', () => {
  it('CA-3 : le titre dit l’arme, la catégorie, le genre et l’étape', () => {
    expect(titreOnglet({ arme: 'Sabre', categorie: 'M13', sexe: 'Hommes' }, 'Poules')).toBe('Sabre M13 H · Poules');
    expect(titreOnglet({ arme: 'Épée', categorie: null, sexe: null }, 'Appel')).toBe('Épée · Appel');
  });

  it('CA-3 : l’icône est une pastille aux couleurs de l’épreuve et de la compétition', () => {
    const icone = decodeURIComponent(iconeOnglet('#c62828', '#7358a8'));
    expect(icone).toMatch(/^data:image\/svg\+xml,<svg/);
    expect(icone).toContain('fill="#c62828"');
    expect(icone).toContain('fill="#7358a8"');
  });
});
