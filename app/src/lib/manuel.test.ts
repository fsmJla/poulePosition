import { describe, expect, it } from 'vitest';
import { CHAPITRE_ACCUEIL, ORDRE_CHAPITRES, chapitresDuManuel, construireChapitres, sommaire, voisins } from './manuel';
import { textes } from './textes';

const TITRES = { organisation: 'Comment ça s’organise' };

describe('chapitres du manuel (US-208)', () => {
  it('US-208 CA-1 : chaque chapitre Markdown a son fichier et son titre ; « Premiers pas » ouvre le manuel', () => {
    const chapitres = chapitresDuManuel(TITRES);
    expect(chapitres.map(({ id }) => id)).toEqual(ORDRE_CHAPITRES.map(({ id }) => id));
    expect(chapitres[0]?.id).toBe(CHAPITRE_ACCUEIL);
    expect(chapitres[0]?.titre).toBe('Premiers pas');
    // Le « # » devient le titre et sort des blocs.
    expect(chapitres[0]?.blocs.some((bloc) => bloc.sorte === 'titre')).toBe(false);
    expect(new Set(chapitres.map(({ id }) => id)).size).toBe(chapitres.length);
  });

  it('US-208 CA-3 : « Comment ça s’organise » est un chapitre affiché par son composant', () => {
    const organisation = chapitresDuManuel(TITRES).find(({ id }) => id === 'organisation');
    expect(organisation).toMatchObject({
      composant: 'organisation',
      titre: 'Comment ça s’organise',
      groupe: 'preparer',
    });
  });

  it('US-208 : un chapitre sans fichier ou sans titre est une erreur de construction', () => {
    expect(() => construireChapitres({}, TITRES)).toThrow('premiers-pas.md');
    expect(() => construireChapitres({ './premiers-pas.md': 'Pas de titre' }, TITRES)).toThrow('sans titre');
  });

  it('US-208 CA-2 : précédent et suivant, sommaire limité aux groupes qui ont des chapitres', () => {
    const chapitres = chapitresDuManuel(TITRES);
    expect(voisins(chapitres, 'premiers-pas')).toEqual({ precedent: undefined, suivant: chapitres[1] });
    expect(voisins(chapitres, 'organisation').precedent?.id).toBe('premiers-pas');
    expect(voisins(chapitres, 'inconnu')).toEqual({});
    const groupes = sommaire(chapitres);
    expect(groupes[0]?.groupe).toBe('preparer');
    expect(groupes.every(({ chapitres: liste }) => liste.length > 0)).toBe(true);
  });
});

describe('captures du manuel (US-210)', () => {
  it('US-210 CA-3 : chaque capture citée existe, et aucune capture n’est orpheline', () => {
    const citees = new Set(
      chapitresDuManuel(TITRES).flatMap(({ blocs }) =>
        blocs.flatMap((bloc) => (bloc.sorte === 'capture' ? [bloc.nom] : [])),
      ),
    );
    // Fichiers présents dans public/manuel/captures (listés par Vite, sans les charger).
    const presents = import.meta.glob('../../public/manuel/captures/*.webp', { query: '?url', import: 'default' });
    const fichiers = new Set(Object.keys(presents).map((chemin) => chemin.replace(/^.*\/(.+)\.webp$/, '$1')));
    expect(
      [...citees].filter((nom) => !fichiers.has(nom)),
      'captures citées sans fichier',
    ).toEqual([]);
    expect(
      [...fichiers].filter((nom) => !citees.has(nom)),
      'captures orphelines',
    ).toEqual([]);
    expect(citees.size).toBeGreaterThan(0);
  });
});

/** Tous les textes fixes du catalogue (les fonctions, qui composent un texte, sont ignorées). */
function textesFixes(valeur: unknown, sortie = new Set<string>()): Set<string> {
  if (typeof valeur === 'string') sortie.add(valeur.replaceAll('’', "'"));
  else if (valeur && typeof valeur === 'object') for (const v of Object.values(valeur)) textesFixes(v, sortie);
  return sortie;
}

describe('libellés cités par le manuel (US-211 à US-214)', () => {
  it('US-211 CA-3 : chaque libellé en gras d’un chapitre existe dans le catalogue de l’interface', () => {
    const catalogue = textesFixes(textes);
    const absents = chapitresDuManuel(TITRES).flatMap(({ id, blocs }) =>
      blocs
        .flatMap((bloc) =>
          bloc.sorte === 'paragraphe' || bloc.sorte === 'encadre'
            ? bloc.morceaux
            : bloc.sorte === 'liste'
              ? bloc.elements.flat()
              : [],
        )
        .filter((morceau) => morceau.sorte === 'gras' && !catalogue.has(morceau.texte.replaceAll('’', "'")))
        .map((morceau) => `${id} : ${morceau.texte}`),
    );
    expect(absents).toEqual([]);
  });
});

describe('tutoriels vidéo du manuel (US-217)', () => {
  it('US-217 CA-1 / CA-2 : chaque vidéo citée a son fichier et ses sous-titres, et son aperçu existe', () => {
    const presents = Object.keys(
      import.meta.glob('../../public/manuel/{videos,captures}/*.{webm,vtt,webp}', { query: '?url', import: 'default' }),
    ).map((chemin) => chemin.replace(/^.*public\/manuel\//, ''));
    const videos = chapitresDuManuel(TITRES).flatMap(({ blocs }) =>
      blocs.flatMap((bloc) => (bloc.sorte === 'video' ? [bloc] : [])),
    );
    expect(videos.length).toBe(6);
    for (const { nom, apercu } of videos) {
      expect(presents, nom).toContain(`videos/${nom}.webm`);
      expect(presents, nom).toContain(`videos/${nom}.vtt`);
      if (apercu) expect(presents, nom).toContain(`captures/${apercu}.webp`);
    }
  });
});
