import { describe, expect, it } from 'vitest';
import { analyserEnLigne, analyserMarkdown } from './markdown';

describe('Markdown du manuel (US-208)', () => {
  it('US-208 CA-2 : gras et liens internes dans le texte', () => {
    expect(analyserEnLigne('Choisissez **Lancer les poules**, puis [le tableau](/aide/tableau).')).toEqual([
      { sorte: 'texte', texte: 'Choisissez ' },
      { sorte: 'gras', texte: 'Lancer les poules' },
      { sorte: 'texte', texte: ', puis ' },
      { sorte: 'lien', texte: 'le tableau', chemin: '/aide/tableau' },
      { sorte: 'texte', texte: '.' },
    ]);
  });

  it('US-208 : un lien externe reste du texte', () => {
    expect(analyserEnLigne('Voir [ce site](https://exemple.fr) ou [//x](//x.fr).')).toEqual([
      { sorte: 'texte', texte: 'Voir ce site ou //x.' },
    ]);
    expect(analyserEnLigne('')).toEqual([]);
  });

  it('US-208 CA-2 : titres, paragraphes, listes, encadré et capture', () => {
    const source = [
      '# Poules',
      '',
      'Une fois l’émargement terminé,',
      'l’application répartit les tireurs.',
      '',
      '## Lancer',
      '1. Ouvrez l’épreuve.',
      '2. Choisissez **Lancer les poules**',
      '   pour figer la composition.',
      '- une puce',
      '',
      '![Les poules constituées](capture:poules-constituees)',
      '',
      '> Sans internet, tout continue',
      '> sur le PC.',
    ].join('\r\n');
    expect(analyserMarkdown(source)).toEqual([
      { sorte: 'titre', texte: 'Poules' },
      {
        sorte: 'paragraphe',
        morceaux: [{ sorte: 'texte', texte: 'Une fois l’émargement terminé, l’application répartit les tireurs.' }],
      },
      { sorte: 'intertitre', texte: 'Lancer' },
      {
        sorte: 'liste',
        ordonnee: true,
        elements: [
          [{ sorte: 'texte', texte: 'Ouvrez l’épreuve.' }],
          [
            { sorte: 'texte', texte: 'Choisissez ' },
            { sorte: 'gras', texte: 'Lancer les poules' },
            { sorte: 'texte', texte: ' pour figer la composition.' },
          ],
        ],
      },
      { sorte: 'liste', ordonnee: false, elements: [[{ sorte: 'texte', texte: 'une puce' }]] },
      { sorte: 'capture', nom: 'poules-constituees', legende: 'Les poules constituées' },
      { sorte: 'encadre', morceaux: [{ sorte: 'texte', texte: 'Sans internet, tout continue sur le PC.' }] },
    ]);
  });

  it('US-208 : un paragraphe juste avant un encadré ou un titre est fermé', () => {
    expect(analyserMarkdown('Texte\n> Note\nsuite de la note\n## Titre').map(({ sorte }) => sorte)).toEqual([
      'paragraphe',
      'encadre',
      'intertitre',
    ]);
  });
});

describe('tutoriels vidéo dans le Markdown (US-217)', () => {
  it('US-217 CA-1 : une vidéo, avec ou sans aperçu', () => {
    expect(analyserMarkdown('![Tutoriel : le tableau (25 s)](video:tableau?apercu=tableau)')).toEqual([
      { sorte: 'video', nom: 'tableau', legende: 'Tutoriel : le tableau (25 s)', apercu: 'tableau' },
    ]);
    expect(analyserMarkdown('![Sans aperçu](video:tableau)')).toEqual([
      { sorte: 'video', nom: 'tableau', legende: 'Sans aperçu', apercu: null },
    ]);
  });
});
