import { describe, expect, it } from 'vitest';
import {
  DOCUMENTS_IMPRIMES,
  decouperEnPages,
  pagesDePoules,
  lignesPresence,
  matchsAImprimer,
  pagesTableau,
  toursAImprimer,
  raisonIndisponible,
  type SourceImpression,
  structureDeLaSource,
  structureDuTableau,
  tableauxAImprimer,
  tableauxImprimes,
} from './impressions';
import { etatPoulesVide } from './poules';
import { etatTableauVide, structureTableau } from './tableau';
import type { Tireur } from './tireurs';

const tireur = (id: string): Tireur => ({
  id,
  nom: id.toUpperCase(),
  prenom: 'P',
  club: 'C',
  classement: null,
  licence: null,
  present: true,
  heure: null,
});

const vide: SourceImpression = {
  tireurs: [],
  poules: etatPoulesVide(),
  tableau: etatTableauVide(),
  matchTroisieme: false,
};

describe('impressions : disponibilité des documents (US-120 CA-2)', () => {
  it('une épreuve vide : seuls les QR codes s’impriment', () => {
    const raisons = DOCUMENTS_IMPRIMES.map((d) => [d, raisonIndisponible(d, vide)]);
    expect(Object.fromEntries(raisons)).toEqual({
      presence: 'AUCUN_INSCRIT',
      qrCodes: null,
      poulesVierges: 'POULES_NON_COMPOSEES',
      poulesResultats: 'POULES_NON_LANCEES',
      poulesPistes: 'POULES_NON_COMPOSEES',
      classementPoules: 'POULES_NON_LANCEES',
      feuillesMatch: 'TABLEAU_NON_CREE',
      tableau: 'TABLEAU_NON_CREE',
      classementFinal: 'TABLEAU_NON_CREE',
      classementConsolante: 'TABLEAU_NON_CREE',
      rencontresPoules: 'POULES_NON_COMPOSEES',
      rencontresTableau: 'TABLEAU_NON_CREE',
    });
  });

  it('inscrits, poules composées puis lancées', () => {
    const composees: SourceImpression = {
      ...vide,
      tireurs: [tireur('a'), tireur('b')],
      poules: { ...etatPoulesVide(), poules: [{ numero: 1, piste: 1, tireurIds: ['a', 'b'] }] },
    };
    expect(raisonIndisponible('presence', composees)).toBeNull();
    expect(raisonIndisponible('poulesVierges', composees)).toBeNull();
    expect(raisonIndisponible('poulesPistes', composees)).toBeNull();
    expect(raisonIndisponible('poulesResultats', composees)).toBe('POULES_NON_LANCEES');
    const lancees = { ...composees, poules: { ...composees.poules, lancees: true } };
    expect(raisonIndisponible('classementPoules', lancees)).toBeNull();
  });
});

describe('feuille de présence (US-121)', () => {
  it('CA-1 : les inscrits par ordre alphabétique, numérotés', () => {
    const t = (nom: string, prenom: string) => ({ ...tireur(nom), nom, prenom });
    const lignes = lignesPresence([t('Écuyer', 'Zoé'), t('dubois', 'Léa'), t('DUBOIS', 'Anna'), t('Martin', 'Eva')]);
    expect(lignes.map((l) => `${l.numero} ${l.nom} ${l.prenom}`)).toEqual([
      '1 DUBOIS Anna',
      '2 dubois Léa',
      '3 Écuyer Zoé',
      '4 Martin Eva',
    ]);
  });

  it('CA-3 : les lignes se répartissent en pages', () => {
    expect(decouperEnPages([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(decouperEnPages([], 28)).toEqual([[]]);
  });
});

describe('feuilles de match du tableau (US-126)', () => {
  const regle = (match: string, a: string, b: string) => ({
    match,
    tireurA: a,
    tireurB: b,
    touchesA: 15,
    touchesB: 3,
    vainqueur: a,
    parPriorite: false,
    retrait: null,
    regleLe: 1,
  });

  it('CA-1 et CA-3 : les matchs à tirer du tour, les deux tireurs connus ; pas les exempts ni les matchs en attente', () => {
    const structure = structureTableau({ ...etatTableauVide(), qualifies: ['a', 'b', 'c', 'd', 'e', 'f'] }, false)!;
    expect(matchsAImprimer(structure, 8).map((m) => [m.haut.tireurId, m.bas.tireurId])).toEqual([
      ['d', 'e'],
      ['c', 'f'],
    ]);
    expect(matchsAImprimer(structure, 4)).toEqual([]);
    expect(toursAImprimer(structure)).toEqual([8]);
  });

  it('CA-4 : au tour de la finale, le match pour la 3e place suit la finale', () => {
    const etat = {
      ...etatTableauVide(),
      qualifies: ['a', 'b', 'c', 'd'],
      resultats: [regle('4-1', 'a', 'd'), regle('4-2', 'b', 'c')],
    } as unknown as Parameters<typeof structureTableau>[0];
    const structure = structureTableau(etat, true)!;
    expect(matchsAImprimer(structure, 2).map((m) => m.id)).toEqual(['2-1', '3e']);
    expect(toursAImprimer(structure)).toEqual([2]);
  });
});

describe('tableau imprimé (US-127)', () => {
  const tableau = (n: number, troisieme = false) =>
    structureTableau({ ...etatTableauVide(), qualifies: Array.from({ length: n }, (_, i) => `t${i + 1}`) }, troisieme)!;
  const forme = (pages: ReturnType<typeof pagesTableau>) =>
    pages.map((p) => p.colonnes.map((c) => `${c.taille}:${c.matchs.length}`).join(' '));

  it('CA-1 : en A4, le tableau de 32 sur 2 pages ; un tableau de 16 sur une', () => {
    expect(forme(pagesTableau(tableau(24), 'a4'))).toEqual(['32:16', '16:8 8:4 4:2 2:1']);
    expect(forme(pagesTableau(tableau(12), 'a4'))).toEqual(['16:8 8:4 4:2 2:1']);
  });

  it('CA-2 : en A3, jusqu’à 32 sur une page ; au-delà, comme en A4, le premier tour découpé par 16 matchs', () => {
    expect(forme(pagesTableau(tableau(24), 'a3'))).toEqual(['32:16 16:8 8:4 4:2 2:1']);
    expect(forme(pagesTableau(tableau(40), 'a3'))).toEqual(['64:16', '64:16', '32:16', '16:8 8:4 4:2 2:1']);
  });

  it('CA-4 : le match pour la 3e place va avec la finale', () => {
    const pages = pagesTableau(tableau(8, true), 'a4');
    expect(pages.map((p) => p.troisieme?.id ?? null)).toEqual(['3e']);
  });
});

describe('US-182 : les poules par piste réparties selon leur hauteur', () => {
  const mesures = { premiere: 229, suivantes: 239, cadre: 18, parTireur: 14, ecart: 6 };
  const poules = (...tailles: number[]) => tailles.map((n, i) => ({ numero: i + 1, tireurIds: Array(n).fill('t') }));
  const numeros = (pages: { numero: number }[][]) => pages.map((p) => p.map(({ numero }) => numero));

  it('CA-1 : six poules de 6 ne tiennent pas sur une page : deux rangées par page', () => {
    expect(numeros(pagesDePoules(poules(6, 6, 6, 6, 6, 5), mesures))).toEqual([
      [1, 2, 3, 4],
      [5, 6],
    ]);
  });

  it('CA-1 : de petites poules tiennent à six par page ; une rangée n’est jamais coupée', () => {
    expect(numeros(pagesDePoules(poules(3, 3, 3, 3, 3, 3, 3), mesures))).toEqual([[1, 2, 3, 4, 5, 6], [7]]);
    expect(numeros(pagesDePoules(poules(), mesures))).toEqual([[]]);
  });
});

describe('US-192 : imprimer les tableaux de classement et la consolante', () => {
  const resultat = (match: string, vainqueur: string, perdant: string) => ({
    match,
    tireurA: vainqueur,
    tireurB: perdant,
    touchesA: 15,
    touchesB: 5,
    vainqueur,
    parPriorite: false,
    retrait: null,
    date: 1,
  });
  const huit = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8'];
  const quarts = [
    resultat('8-1', 'q1', 'q8'),
    resultat('8-2', 'q5', 'q4'),
    resultat('8-3', 'q3', 'q6'),
    resultat('8-4', 'q2', 'q7'),
  ];
  const source = (options: SourceImpression['options']): SourceImpression => ({
    ...vide,
    tableau: { qualifies: huit, resultats: quarts, appels: [] },
    options,
  });
  it('CA-1 : les feuilles de match d’un tableau de classement, tous ses matchs à tirer', () => {
    const structure = structureDeLaSource(source({ placesTirees: 8, consolante: false }))!;
    expect(tableauxImprimes(structure)).toEqual(['principal', 'p5']);
    expect(tableauxAImprimer(structure)).toEqual(['p5']);
    const places = structureDuTableau(structure, 'p5');
    expect(matchsAImprimer(places, 0).map((m) => m.id)).toEqual(['p5-4-1', 'p5-4-2']);
    expect(structureDuTableau(structure).tours).toBe(structure.tours);
    expect(structureDuTableau(structure, 'inconnu').taille).toBe(8);
  });
  it('CA-2 et CA-3 : la consolante et son classement', () => {
    const avec = source({ placesTirees: 2, consolante: true });
    const structure = structureDeLaSource(avec)!;
    expect(tableauxImprimes(structure)).toEqual(['principal', 'consolante']);
    expect(structureDuTableau(structure, 'consolante')).toMatchObject({ taille: 4, troisieme: null });
    expect(raisonIndisponible('classementConsolante', avec)).toBeNull();
    expect(raisonIndisponible('classementConsolante', source({ placesTirees: 2 }))).toBe('PAS_DE_CONSOLANTE');
  });
});
