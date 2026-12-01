// US-185 : places tirées (tableaux de classement) dans le journal.
import { describe, expect, it } from 'vitest';
import { formuleApres, formuleParDefaut, modificationFormule, placesTireesDe, validerFormule } from './epreuve';
import {
  contexteTableau,
  projeter,
  tableauDe,
  verifierEvenement,
  type Epreuve,
  type Evenement,
  type Proposition,
} from './journal';
import { etatPoulesVide } from './poules';
import { matchPrincipal, touchesDuMatchVue } from './vue-saisie';
import { scoresRecents } from './vue-direct';
import {
  classementFinal,
  dernierePlaceTiree,
  effetChangement,
  groupesDeClassement,
  avancementGroupe,
  classementConsolante,
  consolantePrevue,
  idMatchDe,
  lireIdMatch,
  origineDe,
  matchDuTableau,
  nombreDeMatchs,
  optionsDe,
  placesTireesMinimales,
  placesTireesUtiles,
  placesTireesValides,
  structureTableau,
  tableauPrevu,
  tableauTermine,
  touchesDuMatch,
  tousLesMatchs,
  verifierChangementPlaces,
  type EtatTableau,
  type ResultatTableau,
} from './tableau';

const resultat = (match: string, vainqueur: string, perdant: string, extra: Partial<ResultatTableau> = {}) => ({
  match,
  tireurA: vainqueur,
  tireurB: perdant,
  touchesA: 15,
  touchesB: 5,
  vainqueur,
  parPriorite: false,
  retrait: null,
  date: 1,
  ...extra,
});

// Tableau de 8 complet : q1..q8 ; premier tour 1-8, 5-4, 3-6, 7-2 (les meilleurs gagnent, sauf q5 qui bat q4).
const HUIT = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8'];
const quarts = [
  resultat('8-1', 'q1', 'q8'),
  resultat('8-2', 'q5', 'q4'),
  resultat('8-3', 'q3', 'q6'),
  resultat('8-4', 'q2', 'q7'),
];
const etat = (resultats: ResultatTableau[], qualifies = HUIT): EtatTableau => ({ qualifies, resultats, appels: [] });
const huit = { placesTirees: 8 } as const;

describe('US-185 CA-1 : le réglage des places tirées', () => {
  it('CA-1 : puissances de 2 ou « toutes », et rien d’autre', () => {
    for (const v of [2, 4, 8, 16, 256, 'toutes']) expect(placesTireesValides(v)).toBe(true);
    for (const v of [0, 1, 3, 6, 12, 512, 'tout', null, 4.5]) expect(placesTireesValides(v)).toBe(false);
    expect(validerFormule({ placesTirees: 8 })).toBeNull();
    expect(validerFormule({ placesTirees: 'toutes' })).toBeNull();
    expect(validerFormule({ placesTirees: 6 })).toBe('PLACES_TIREES_INVALIDES');
  });
  it('CA-1 cas limite : par équipes, seulement 2 ou 4', () => {
    expect(validerFormule({ placesTirees: 4 }, 'equipes3')).toBeNull();
    expect(validerFormule({ placesTirees: 8 }, 'equipes3')).toBe('PLACES_TIREES_INVALIDES');
  });
  it('CA-1 : les valeurs utiles selon la taille du tableau', () => {
    expect(placesTireesUtiles(2)).toEqual([2]);
    expect(placesTireesUtiles(4)).toEqual([2, 4]);
    expect(placesTireesUtiles(8)).toEqual([2, 4, 'toutes']);
    expect(placesTireesUtiles(32)).toEqual([2, 4, 8, 16, 'toutes']);
    expect(dernierePlaceTiree('toutes', 32)).toBe(32);
    expect(dernierePlaceTiree(16, 8)).toBe(8);
  });
});

describe('US-185 CA-2 : compatibilité avec le match pour la 3e place', () => {
  it('CA-2 : un ancien booléen vaut 4 ou 2', () => {
    expect(optionsDe(true)).toEqual({ placesTirees: 4 });
    expect(optionsDe(false)).toEqual({ placesTirees: 2 });
    expect(placesTireesDe({ matchTroisieme: true })).toBe(4);
    expect(placesTireesDe({ matchTroisieme: false, placesTirees: 16 })).toBe(16);
  });
  it('CA-2 : places tirées et match pour la 3e place restent d’accord', () => {
    const f = formuleParDefaut('individuelle');
    expect(formuleApres(f, { placesTirees: 8 })).toMatchObject({ placesTirees: 8, matchTroisieme: true });
    expect(formuleApres(f, { placesTirees: 2 })).toMatchObject({ placesTirees: 2, matchTroisieme: false });
    const huitPlaces = formuleApres(f, { placesTirees: 8 });
    expect(formuleApres(huitPlaces, { matchTroisieme: true }).placesTirees).toBe(8);
    expect(formuleApres(huitPlaces, { matchTroisieme: false }).placesTirees).toBe(2);
    const deux = formuleApres(f, { placesTirees: 2 });
    expect(formuleApres(deux, { matchTroisieme: true }).placesTirees).toBe(4);
    // Une formule d'avant US-185 garde sa forme : la valeur se déduit.
    expect(formuleApres(f, { matchTroisieme: true })).not.toHaveProperty('placesTirees');
  });
  it('CA-2 : modificationFormule compare aux places en vigueur', () => {
    const f = { ...formuleParDefaut('individuelle'), matchTroisieme: true };
    expect(modificationFormule(f, { ...f, placesTirees: 4 })).toEqual({});
    expect(modificationFormule(f, { ...f, placesTirees: 8, matchTroisieme: false })).toEqual({ placesTirees: 8 });
  });
  it('CA-2 : la structure d’un booléen est celle d’avant', () => {
    const avec = structureTableau(etat(quarts), true)!;
    expect(avec.troisieme?.id).toBe('3e');
    expect(avec.classements).toEqual([]);
    expect(structureTableau(etat(quarts), { placesTirees: 4 })).toEqual(avec);
  });
});

describe('US-185 CA-3 : touches des matchs de classement', () => {
  it('CA-3 : null ou 5, 10, 15', () => {
    expect(validerFormule({ touchesClassement: null })).toBeNull();
    expect(validerFormule({ touchesClassement: 10 })).toBeNull();
    expect(validerFormule({ touchesClassement: 7 })).toBe('TOUCHES_CLASSEMENT_INVALIDES');
    const f = formuleParDefaut('individuelle');
    expect(modificationFormule(f, { ...f, touchesClassement: null })).toEqual({});
    expect(modificationFormule(f, { ...f, touchesClassement: 10 })).toEqual({ touchesClassement: 10 });
  });
  it('CA-3 : un match de classement (3e place comprise) se tire avec elles', () => {
    const contexte = { touchesTableau: 15, touchesClassement: 10 };
    expect(touchesDuMatch(contexte, { premiere: 1 })).toBe(15);
    expect(touchesDuMatch(contexte, {})).toBe(15);
    expect(touchesDuMatch(contexte, { premiere: 3 })).toBe(10);
    expect(touchesDuMatch({ touchesTableau: 15, touchesClassement: null }, { premiere: 5 })).toBe(15);
  });
});

describe('US-185 CA-4 et CA-5 : les tableaux de classement', () => {
  it('CA-4 : places 5 à 8 : demi-finales, puis 5e et 7e places', () => {
    const s = structureTableau(etat(quarts), huit)!;
    expect(s.classements!.map((t) => `${t.premiere}/${t.taille}`)).toEqual(['5/4', '5/2', '7/2']);
    expect(s.troisieme?.premiere).toBe(3);
    const [groupe] = groupesDeClassement(s);
    expect(groupe).toMatchObject({ premiere: 5, derniere: 8 });
    expect(groupe!.tours.map((t) => t.premiere)).toEqual([5, 5, 7]);
  });
  it('CA-5 : les perdants de deux matchs voisins se rencontrent', () => {
    const s = structureTableau(etat(quarts), huit)!;
    const m1 = matchDuTableau(s, 'p5-4-1')!;
    expect([m1.haut.tireurId, m1.bas.tireurId]).toEqual(['q8', 'q4']);
    expect(m1).toMatchObject({ etat: 'aTirer', premiere: 5, tour: 4 });
    const m2 = matchDuTableau(s, 'p5-4-2')!;
    expect([m2.haut.tireurId, m2.bas.tireurId]).toEqual(['q6', 'q7']);
    expect(matchDuTableau(s, 'p7-2-1')).toMatchObject({ etat: 'attente' });
  });
  it('CA-4 : toutes les places d’un tableau de 16 : tous les tours de 9 à 16', () => {
    const seize = Array.from({ length: 16 }, (_, i) => `t${i + 1}`);
    const s = structureTableau(etat([], seize), { placesTirees: 'toutes' })!;
    const cles = s.classements!.map((t) => `${t.premiere}/${t.taille}`);
    expect(cles).toEqual(expect.arrayContaining(['9/8', '9/4', '13/4', '9/2', '11/2', '13/2', '15/2', '5/4']));
    expect(groupesDeClassement(s).map((g) => [g.premiere, g.derniere])).toEqual([
      [5, 8],
      [9, 16],
    ]);
    // Chaque joueur a une place : 8 tours de 16 × log2(16) / 2 matchs = 32 matchs, dont 15 au tableau principal.
    expect(nombreDeMatchs(s)).toEqual({ tableau: 15, classement: 17, consolante: 0 });
  });
  it('CA-5 : une place vide (exempt) rend son adversaire exempt', () => {
    // 6 qualifiés : q1 et q2 exempts au tableau de 8.
    const six = HUIT.slice(0, 6);
    const s = structureTableau(etat([resultat('8-2', 'q5', 'q4'), resultat('8-3', 'q3', 'q6')], six), {
      placesTirees: 'toutes',
    })!;
    expect(matchDuTableau(s, 'p5-4-1')).toMatchObject({ etat: 'exempt', vainqueur: 'q4' });
    expect(matchDuTableau(s, 'p5-4-2')).toMatchObject({ etat: 'exempt', vainqueur: 'q6' });
    expect(matchDuTableau(s, 'p5-2-1')).toMatchObject({ etat: 'aTirer' });
    // Les deux places vides ne se rencontrent pas.
    expect(matchDuTableau(s, 'p7-2-1')).toMatchObject({ etat: 'exempt', vainqueur: null });
    expect(nombreDeMatchs(s).classement).toBe(2);
  });
  it('CA-5 : un perdant pas encore connu laisse l’exempt en attente de son adversaire', () => {
    const six = HUIT.slice(0, 6);
    const s = structureTableau(etat([], six), { placesTirees: 'toutes' })!;
    expect(matchDuTableau(s, 'p5-4-1')).toMatchObject({ etat: 'exempt', vainqueur: null });
    expect(matchDuTableau(s, 'p5-2-1')).toMatchObject({ etat: 'attente' });
  });
  it('identifiants des matchs', () => {
    expect(idMatchDe(1, 16, 3)).toBe('16-3');
    expect(idMatchDe(3, 2, 1)).toBe('3e');
    expect(idMatchDe(5, 4, 2)).toBe('p5-4-2');
  });
});

describe('US-185 CA-6 : classement final avec places tirées', () => {
  const demies = [resultat('4-1', 'q1', 'q5'), resultat('4-2', 'q2', 'q3'), resultat('2-1', 'q1', 'q2')];
  const places = [
    resultat('3e', 'q3', 'q5'),
    resultat('p5-4-1', 'q4', 'q8'),
    resultat('p5-4-2', 'q6', 'q7'),
    resultat('p5-2-1', 'q6', 'q4'),
    resultat('p7-2-1', 'q8', 'q7'),
  ];
  it('CA-6 : les places 1 à 8 sont celles des matchs, distinctes', () => {
    const lignes = classementFinal(etatPoulesVide(), etat([...quarts, ...demies, ...places]), 5, huit);
    expect(lignes.map((l) => [l.tireurId, l.place])).toEqual([
      ['q1', 1],
      ['q2', 2],
      ['q3', 3],
      ['q5', 4],
      ['q6', 5],
      ['q4', 6],
      ['q8', 7],
      ['q7', 8],
    ]);
    expect(lignes.find((l) => l.tireurId === 'q6')).toMatchObject({
      elimineAu: 8,
      tourDeClassement: { premiere: 5, taille: 2 },
    });
    expect(lignes.every((l) => !l.exaequo)).toBe(true);
    expect(tableauTermine(structureTableau(etat([...quarts, ...demies, ...places]), huit)!)).toBe(true);
  });
  it('CA-6 : au-delà de la dernière place tirée, le rang après poules', () => {
    const seize = Array.from({ length: 16 }, (_, i) => `t${i + 1}`);
    const premierTour = [
      ['16-1', 1, 16],
      ['16-2', 9, 8],
      ['16-3', 5, 12],
      ['16-4', 4, 13],
      ['16-5', 3, 14],
      ['16-6', 11, 6],
      ['16-7', 7, 10],
      ['16-8', 15, 2],
    ].map(([m, v, p]) => resultat(m as string, `t${v}`, `t${p}`));
    const lignes = classementFinal(etatPoulesVide(), etat(premierTour, seize), 5, huit);
    // Perdants du tableau de 16 : t16, t8, t12, t13, t14, t6, t10, t2 → places 9 à 16 par rang.
    const parPlace = lignes.filter((l) => l.place !== null && l.place >= 9).map((l) => [l.place, l.tireurId]);
    expect(parPlace).toEqual([
      [9, 't2'],
      [10, 't6'],
      [11, 't8'],
      [12, 't10'],
      [13, 't12'],
      [14, 't13'],
      [15, 't14'],
      [16, 't16'],
    ]);
  });
  it('CA-6 : tant qu’un match de classement reste à tirer, ses tireurs n’ont pas de place', () => {
    const lignes = classementFinal(etatPoulesVide(), etat([...quarts, ...demies]), 5, huit);
    const q4 = lignes.find((l) => l.tireurId === 'q4')!;
    expect(q4).toMatchObject({ place: null, etat: 'elimine', elimineAu: 8 });
  });
  it('CA-6 : une place vide d’un tableau de classement ne prend pas de place', () => {
    const six = HUIT.slice(0, 6);
    const tout = [
      resultat('8-2', 'q5', 'q4'),
      resultat('8-3', 'q3', 'q6'),
      resultat('4-1', 'q1', 'q5'),
      resultat('4-2', 'q2', 'q3'),
      resultat('2-1', 'q1', 'q2'),
      resultat('3e', 'q3', 'q5'),
      resultat('p5-2-1', 'q6', 'q4'),
    ];
    const lignes = classementFinal(etatPoulesVide(), etat(tout, six), 5, { placesTirees: 'toutes' });
    expect(lignes.map((l) => l.place)).toEqual([1, 2, 3, 4, 5, 6]);
  });
  it('CA-6 : un exclu dans un match de classement n’est pas classé', () => {
    const exclu = resultat('p7-2-1', 'q8', 'q7', { retrait: { tireurId: 'q7', motif: 'exclusion' } });
    const lignes = classementFinal(
      etatPoulesVide(),
      etat([...quarts, ...demies, ...places.slice(0, 4), exclu]),
      5,
      huit,
    );
    expect(lignes.find((l) => l.tireurId === 'q7')).toMatchObject({ place: null, etat: 'exclusion' });
    expect(lignes.at(-1)?.tireurId).toBe('q7');
  });
  it('CA-6 : fin anticipée : un match de classement non tiré se départage par le rang', () => {
    const lignes = classementFinal(
      etatPoulesVide(),
      { ...etat([...quarts, ...demies, resultat('3e', 'q3', 'q5')]), finAnticipee: true },
      5,
      huit,
    );
    // p5-4-1 : q4 (rang 4) devant q8 ; p5-4-2 : q6 devant q7 ; 5e place : q4 ; 7e : q7 devant q8.
    expect(lignes.slice(4).map((l) => [l.tireurId, l.place])).toEqual([
      ['q4', 5],
      ['q6', 6],
      ['q7', 7],
      ['q8', 8],
    ]);
  });
});

describe('US-185 CA-7 et CA-8 : changer les places tirées en cours d’épreuve', () => {
  const termine = [...quarts, resultat('4-1', 'q1', 'q5'), resultat('4-2', 'q2', 'q3'), resultat('2-1', 'q1', 'q2')];
  it('CA-7 : les matchs ajoutés pour des tireurs déjà éliminés sont aussitôt à tirer', () => {
    const effet = effetChangement(etat(termine), true, huit);
    expect(effet).toEqual({
      ajoutes: 4,
      aTirerTout: 2,
      retires: 0,
      ajoutesConsolante: 0,
      retiresConsolante: 0,
      restantsAvant: 1,
      restantsApres: 5,
    });
    expect(matchDuTableau(structureTableau(etat(termine), huit)!, 'p5-4-1')).toMatchObject({ etat: 'aTirer' });
  });
  it('CA-8 : réduire est permis tant qu’aucun match qui disparaît n’est réglé', () => {
    expect(verifierChangementPlaces(etat(termine), huit, true)).toBeNull();
    const regle = etat([...termine, resultat('p5-4-1', 'q4', 'q8')]);
    expect(verifierChangementPlaces(regle, huit, true)).toBe('PLACES_DEJA_TIREES');
    expect(verifierChangementPlaces(regle, huit, { placesTirees: 'toutes' })).toBeNull();
    expect(placesTireesMinimales(regle, huit)).toBe('toutes');
    expect(placesTireesMinimales(etat(termine), huit)).toBe(2);
    expect(placesTireesMinimales(etatTableauSans(), huit)).toBe(2);
  });
  it('CA-8 : seule la 3e place tirée : l’ancien refus', () => {
    const regle = etat([...termine, resultat('3e', 'q3', 'q5')]);
    expect(verifierChangementPlaces(regle, huit, false)).toBe('TROISIEME_PLACE_REGLEE');
  });
  it('CA-10 : compter avant la création du tableau', () => {
    const prevu = tableauPrevu(24);
    expect(prevu.qualifies).toHaveLength(24);
    expect(effetChangement(prevu, false, huit)).toMatchObject({ ajoutes: 5, aTirerTout: 0, retires: 0 });
    expect(effetChangement(prevu, false, { placesTirees: 'toutes' }).ajoutes).toBe(29);
    expect(effetChangement(prevu, huit, false)).toMatchObject({ ajoutes: 0, retires: 5 });
    expect(nombreDeMatchs(structureTableau(prevu, false)!)).toEqual({ tableau: 23, classement: 0, consolante: 0 });
    expect(effetChangement(etatTableauSans(), false, huit).ajoutes).toBe(0);
  });
});

function etatTableauSans(): EtatTableau {
  return { qualifies: null, resultats: [], appels: [] };
}

// Par le journal : FormuleModifiee, touches de classement, fin de l'épreuve.
const enTete = (seq: number) => ({
  epreuveId: 'e1',
  clubId: 'c1',
  seq,
  version: 1,
  date: seq * 1000,
  auteur: 'a@b.fr',
  source: 'clavier' as const,
});
const creation: Evenement = {
  ...enTete(1),
  type: 'EpreuveCreee',
  donnees: {
    nom: 'M13 Dames',
    arme: 'sabre',
    typeEpreuve: 'individuelle',
    categorie: 'M13',
    sexe: 'dames',
    date: null,
    horaires: { appel: null, scratch: null, debutPoules: null },
    lieu: null,
    commentaire: null,
    rattachement: { competitionId: 'comp' },
  },
};
const journal = (...p: Proposition[]): Evenement[] => [
  creation,
  ...p.map((x, i) => ({ ...enTete(i + 2), ...x }) as Evenement),
];
const epreuveDe = (...p: Proposition[]): Epreuve => {
  const r = projeter(journal(...p));
  expect(r.anomalie).toBeNull();
  return r.epreuve!;
};
const verifier = (avant: Proposition[], p: Proposition) => verifierEvenement(projeter(journal(...avant)), p);
const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
// Deux poules de 4 (a-d, e-h) où le premier bat tous les autres… : a et e, b et f… ex aequo deux à deux.
const POULES = [
  ['a', 'b', 'c', 'd'],
  ['e', 'f', 'g', 'h'],
];
function poules(): Proposition[] {
  const p: Proposition[] = ids.flatMap((id): Proposition[] => [
    { type: 'TireurInscrit', donnees: { tireurId: id, nom: id.toUpperCase(), prenom: 'P', club: 'C' } },
    { type: 'PresenceModifiee', donnees: { tireurId: id, present: true } },
  ]);
  p.push({
    type: 'PoulesComposees',
    donnees: { poules: POULES.map((tireurIds, i) => ({ numero: i + 1, piste: i + 1, tireurIds })) },
  });
  p.push({ type: 'PoulesLancees', donnees: {} });
  POULES.forEach((membres, n) => {
    for (let i = 0; i < membres.length; i += 1) {
      for (let j = i + 1; j < membres.length; j += 1) {
        p.push({
          type: 'ScorePouleSaisi',
          donnees: { poule: n + 1, tireurA: membres[i]!, tireurB: membres[j]!, touchesA: 5, touchesB: j - i - 1 },
        });
      }
    }
  });
  return p;
}
const formule = (donnees: Extract<Proposition, { type: 'FormuleModifiee' }>['donnees']): Proposition => ({
  type: 'FormuleModifiee',
  donnees,
});
const score = (match: string, a: string, b: string, ta: number, tb: number): Proposition => ({
  type: 'ScoreTableauSaisi',
  donnees: { match, tireurA: a, tireurB: b, touchesA: ta, touchesB: tb },
});
// Rangs a1 e2 b3 f4 c5 g6 d7 h8 ; tableau de 8 : a-h, f-c, b-g, e-d ; a, f, b, e gagnent.
const tableau: Proposition[] = [
  ...poules(),
  { type: 'TableauCree', donnees: { qualifies: ['a', 'e', 'b', 'f', 'c', 'g', 'd', 'h'] } },
  score('8-1', 'a', 'h', 15, 3),
  score('8-2', 'f', 'c', 15, 3),
  score('8-3', 'b', 'g', 15, 3),
  score('8-4', 'e', 'd', 15, 3),
];

describe('US-185 par le journal', () => {
  it('CA-1 : FormuleModifiee porte les places tirées ; valeur refusée', () => {
    const e = epreuveDe(...tableau, formule({ placesTirees: 8, touchesClassement: 10 }));
    expect(e.formule).toMatchObject({ placesTirees: 8, matchTroisieme: true, touchesClassement: 10 });
    expect(contexteTableau(e)).toMatchObject({ placesTirees: 8, touchesClassement: 10 });
    expect(verifier(tableau, formule({ placesTirees: 5 }))).toBe('PLACES_TIREES_INVALIDES');
  });
  it('CA-7 : activées après les quarts, les places 5 à 8 se tirent aussitôt', () => {
    const avant = [...tableau, formule({ placesTirees: 8 })];
    const e = epreuveDe(...avant);
    const s = structureTableau(tableauDe(e), { placesTirees: 8 })!;
    expect(matchDuTableau(s, 'p5-4-1')).toMatchObject({ etat: 'aTirer' });
    expect(verifier(avant, { type: 'MatchTableauAppele', donnees: { match: 'p5-4-1', piste: 2 } })).toBeNull();
    expect(verifier(avant, score('p5-4-1', 'c', 'h', 15, 10))).toBeNull();
  });
  it('CA-3 : le score d’un match de classement est contrôlé avec ses touches', () => {
    const avant = [...tableau, formule({ placesTirees: 8, touchesClassement: 10 })];
    expect(verifier(avant, score('p5-4-1', 'c', 'h', 15, 10))).toBe('SCORE_INVALIDE');
    expect(verifier(avant, score('p5-4-1', 'c', 'h', 10, 4))).toBeNull();
    // Le tableau principal garde ses touches.
    expect(verifier(avant, score('4-1', 'a', 'f', 15, 4))).toBeNull();
  });
  it('CA-8 : réduire après un match de classement tiré est refusé', () => {
    const avant = [...tableau, formule({ placesTirees: 8 }), score('p5-4-1', 'c', 'h', 15, 10)];
    expect(verifier(avant, formule({ placesTirees: 4 }))).toBe('PLACES_DEJA_TIREES');
    expect(verifier(avant, formule({ matchTroisieme: false }))).toBe('PLACES_DEJA_TIREES');
    expect(verifier(avant, formule({ placesTirees: 'toutes' }))).toBeNull();
    expect(verifier([...tableau, formule({ placesTirees: 8 })], formule({ placesTirees: 2 }))).toBeNull();
  });
  it('CA-9 : les matchs de classement comptent parmi les matchs à régler', () => {
    const fin = [
      ...tableau,
      formule({ placesTirees: 8 }),
      score('4-1', 'a', 'f', 15, 3),
      score('4-2', 'b', 'e', 15, 3),
      score('2-1', 'a', 'b', 15, 3),
      score('3e', 'e', 'f', 15, 3),
    ];
    const terminer: Proposition = { type: 'EpreuveTerminee', donnees: {} };
    expect(verifier(fin, terminer)).toBe('MATCHS_A_REGLER');
    expect(verifier(fin, { type: 'EpreuveTerminee', donnees: { anticipe: true } })).toBeNull();
    const tout = [
      ...fin,
      score('p5-4-1', 'c', 'h', 15, 3),
      score('p5-4-2', 'd', 'g', 15, 3),
      score('p5-2-1', 'c', 'd', 15, 3),
      score('p7-2-1', 'g', 'h', 15, 3),
    ];
    expect(verifier(tout, terminer)).toBeNull();
    const lignes = classementFinal(etatPoulesVide(), tableauDe(epreuveDe(...tout)), 5, { placesTirees: 8 });
    expect(lignes.map((l) => l.tireurId)).toEqual(['a', 'b', 'e', 'f', 'c', 'd', 'g', 'h']);
  });
  it('cas limite : correction d’un quart quand le match de classement est réglé', () => {
    const avant = [...tableau, formule({ placesTirees: 8 }), score('p5-4-1', 'c', 'h', 15, 10)];
    expect(verifier(avant, score('8-1', 'a', 'h', 15, 4))).toBe('MATCH_SUIVANT_REGLE');
  });
  it('cas limite : retrait dans un match de classement', () => {
    const avant = [...tableau, formule({ placesTirees: 8 })];
    const retrait: Proposition = {
      type: 'TireurRetireDuTableau',
      donnees: { match: 'p5-4-1', tireurId: 'h', motif: 'abandon' },
    };
    expect(verifier(avant, retrait)).toBeNull();
    const e = epreuveDe(...avant, retrait);
    const s = structureTableau(tableauDe(e), { placesTirees: 8 })!;
    expect(matchDuTableau(s, 'p5-4-1')).toMatchObject({ etat: 'regle', vainqueur: 'c' });
    expect(tousLesMatchs(s).some((m) => m.id === 'p5-2-1')).toBe(true);
  });
});

describe('US-191 : diffusion', () => {
  it('le tableau principal (3e place comprise) se distingue des tableaux de classement et de la consolante', () => {
    expect(matchPrincipal({})).toBe(true);
    expect(matchPrincipal({ premiere: 3 })).toBe(true);
    expect(matchPrincipal({ premiere: 5 })).toBe(false);
    expect(matchPrincipal({ consolante: true })).toBe(false);
  });
  it('CA-1 : les touches d’un match de la vue', () => {
    const tableau = { touches: 15, touchesClassement: 10 };
    expect(touchesDuMatchVue(tableau, { tour: 8 })).toBe(15);
    expect(touchesDuMatchVue(tableau, { tour: 0 })).toBe(10);
    expect(touchesDuMatchVue(tableau, { tour: 4, premiere: 5 })).toBe(10);
    expect(touchesDuMatchVue(tableau, { tour: 4, consolante: true })).toBe(10);
    expect(touchesDuMatchVue({ touches: 15 }, { tour: 4, consolante: true })).toBe(15);
  });
});

describe('US-188 : lire un match de classement', () => {
  it('identifiant, provenance et avancement d’un tableau de classement', () => {
    expect(lireIdMatch('16-3')).toEqual({ premiere: 1, taille: 16, numero: 3 });
    expect(lireIdMatch('3e')).toEqual({ premiere: 3, taille: 2, numero: 1 });
    expect(lireIdMatch('p5-4-2')).toEqual({ premiere: 5, taille: 4, numero: 2 });
    expect(lireIdMatch('x')).toEqual({ premiere: 1, taille: 0, numero: 0 });
    const s = structureTableau(etat(quarts), huit)!;
    const m = matchDuTableau(s, 'p7-2-1')!;
    expect(origineDe(m, m.haut)).toEqual({ taille: 4, numero: 1, perdant: true });
    const cinq = matchDuTableau(s, 'p5-2-1')!;
    expect(origineDe(cinq, cinq.haut)).toEqual({ taille: 4, numero: 1, perdant: false });
    expect(origineDe(matchDuTableau(s, '8-1')!, { provenance: null })).toBeNull();
    expect(avancementGroupe(groupesDeClassement(s)[0]!)).toEqual({ regles: 0, total: 4 });
  });
});

describe('US-189 : la consolante', () => {
  const avec = { placesTirees: 2, consolante: true } as const;
  it('CA-1 : un booléen ; par équipes, refusée ; dans la formule et le contexte', () => {
    expect(validerFormule({ consolante: true })).toBeNull();
    expect(validerFormule({ consolante: 'oui' as unknown as boolean })).toBe('CONSOLANTE_INVALIDE');
    expect(validerFormule({ consolante: true }, 'equipes2')).toBe('CONSOLANTE_INVALIDE');
    expect(validerFormule({ consolante: false }, 'equipes2')).toBeNull();
    const f = formuleParDefaut('individuelle');
    expect(modificationFormule(f, { ...f, consolante: false })).toEqual({});
    expect(modificationFormule(f, { ...f, consolante: true })).toEqual({ consolante: true });
    const e = epreuveDe(...tableau, formule({ consolante: true }));
    expect(contexteTableau(e)).toMatchObject({ consolante: true });
  });
  it('CA-2 et CA-3 : les perdants du premier tour, placés par rang', () => {
    const s = structureTableau(etat(quarts), avec)!;
    // Perdants : q8, q4, q6, q7 ; par rang q4, q6, q7, q8 → 4-8 et 6-7 (placement de la FIE).
    expect(s.consolante!.map((t) => t.taille)).toEqual([4, 2]);
    const [m1, m2] = s.consolante![0]!.matchs;
    expect([m1!.haut.tireurId, m1!.bas.tireurId]).toEqual(['q4', 'q8']);
    expect([m2!.haut.tireurId, m2!.bas.tireurId]).toEqual(['q6', 'q7']);
    expect(m1).toMatchObject({ id: 'c-4-1', consolante: true, etat: 'aTirer' });
    expect(consolantePrevue(etat(quarts), avec)).toEqual({ entrants: 4, taille: 4, premierTour: 8 });
    expect(nombreDeMatchs(s)).toEqual({ tableau: 7, classement: 0, consolante: 3 });
    expect(matchPrincipal(m1!)).toBe(false);
    expect(touchesDuMatch({ touchesTableau: 15, touchesClassement: 10 }, m1!)).toBe(10);
  });
  it('CA-3 : avant la fin du premier tour, la consolante attend', () => {
    const s = structureTableau(etat(quarts.slice(0, 3)), avec)!;
    expect(s.consolante![0]!.matchs.every((m) => m.etat === 'attente')).toBe(true);
    expect(consolantePrevue(etat([]), avec)).toEqual({ entrants: 4, taille: 4, premierTour: 8 });
  });
  it('CA-2 : sans objet quand les places tirées couvrent le premier tour, ou avec moins de 2 entrants', () => {
    expect(structureTableau(etat(quarts), { placesTirees: 'toutes', consolante: true })!.consolante).toBeNull();
    expect(consolantePrevue(etat(quarts), { placesTirees: 'toutes' })).toBeNull();
    // 5 qualifiés : un seul match au premier tour, donc un seul perdant.
    const cinq = HUIT.slice(0, 5);
    expect(structureTableau(etat([resultat('8-2', 'q4', 'q5')], cinq), avec)!.consolante).toBeNull();
    expect(consolantePrevue(etatTableauSans(), avec)).toBeNull();
  });
  it('cas limite : un perdant par retrait n’y entre pas ; un nombre impair donne un exempt', () => {
    const forfait = resultat('8-4', 'q2', 'q7', { retrait: { tireurId: 'q7', motif: 'forfait' } });
    const s = structureTableau(etat([...quarts.slice(0, 3), forfait]), avec)!;
    const ids = s.consolante![0]!.matchs.flatMap((m) => [m.haut.tireurId, m.bas.tireurId]);
    expect(ids).not.toContain('q7');
    expect(s.consolante![0]!.matchs.filter((m) => m.etat === 'exempt')).toHaveLength(1);
  });
  it('CA-5 : son classement, à part du classement final', () => {
    const jeu = [...quarts, resultat('c-4-1', 'q4', 'q8'), resultat('c-4-2', 'q7', 'q6')];
    const provisoire = classementConsolante(structureTableau(etat(jeu), avec)!);
    expect(provisoire.map((l) => [l.tireurId, l.place])).toEqual([
      ['q4', null],
      ['q7', null],
      ['q6', 3],
      ['q8', 3],
    ]);
    expect(provisoire[2]!.exaequo).toBe(true);
    const fin = classementConsolante(structureTableau(etat([...jeu, resultat('c-2-1', 'q7', 'q4')]), avec)!);
    expect(fin.map((l) => [l.tireurId, l.place, l.elimineAu])).toEqual([
      ['q7', 1, 1],
      ['q4', 2, 2],
      ['q6', 3, 4],
      ['q8', 3, 4],
    ]);
    // Le classement final de l'épreuve n'en tient pas compte.
    const final = classementFinal(etatPoulesVide(), etat([...jeu]), 5, avec);
    expect(final).toEqual(classementFinal(etatPoulesVide(), etat([...jeu]), 5, { placesTirees: 2 }));
    expect(classementConsolante(structureTableau(etat(quarts), false)!)).toEqual([]);
  });
  it('CA-5 : une consolante de 8, son premier tour classe par rang', () => {
    const seize = Array.from({ length: 16 }, (_, i) => `t${i + 1}`);
    const premierTour = [
      ['16-1', 1, 16],
      ['16-2', 8, 9],
      ['16-3', 5, 12],
      ['16-4', 4, 13],
      ['16-5', 3, 14],
      ['16-6', 6, 11],
      ['16-7', 7, 10],
      ['16-8', 2, 15],
    ].map(([m, v, p]) => resultat(m as string, `t${v}`, `t${p}`));
    const s = structureTableau(etat(premierTour, seize), avec)!;
    const t8 = s.consolante![0]!.matchs.map((m) => resultat(m.id, m.haut.tireurId!, m.bas.tireurId!));
    const lignes = classementConsolante(structureTableau(etat([...premierTour, ...t8], seize), avec)!);
    expect(lignes.filter((l) => l.place !== null).map((l) => l.place)).toEqual([5, 6, 7, 8]);
  });
});

describe('US-189 par le journal', () => {
  const avecConsolante = [...tableau, formule({ consolante: true, touchesClassement: 10 })];
  it('CA-4 et CA-6 : activée après le premier tour, elle se tire aussitôt avec les touches de classement', () => {
    const e = epreuveDe(...avecConsolante);
    const s = structureTableau(tableauDe(e), { placesTirees: 2, consolante: true })!;
    // Perdants : h8, c5, g6, d7 → c-4-1 : c contre h ; c-4-2 : g contre d.
    expect(matchDuTableau(s, 'c-4-1')).toMatchObject({ etat: 'aTirer' });
    expect(verifier(avecConsolante, { type: 'MatchTableauAppele', donnees: { match: 'c-4-1', piste: 3 } })).toBeNull();
    expect(verifier(avecConsolante, score('c-4-1', 'c', 'h', 15, 3))).toBe('SCORE_INVALIDE');
    expect(verifier(avecConsolante, score('c-4-1', 'c', 'h', 10, 3))).toBeNull();
    const abandon: Proposition = {
      type: 'TireurRetireDuTableau',
      donnees: { match: 'c-4-2', tireurId: 'd', motif: 'abandon' },
    };
    expect(verifier(avecConsolante, abandon)).toBeNull();
    const effet = effetChangement(tableauDe(epreuveDe(...tableau)), false, { placesTirees: 2, consolante: true });
    expect(effet).toMatchObject({ ajoutes: 3, aTirerTout: 2, ajoutesConsolante: 3, retiresConsolante: 0 });
  });
  it('CA-6 : la retirer est refusé une fois un de ses matchs réglé ; la correction du premier tour aussi', () => {
    expect(verifier(avecConsolante, formule({ consolante: false }))).toBeNull();
    const regle = [...avecConsolante, score('c-4-1', 'c', 'h', 10, 3)];
    expect(verifier(regle, formule({ consolante: false }))).toBe('CONSOLANTE_TIREE');
    expect(verifier(regle, score('8-3', 'b', 'g', 15, 4))).toBe('MATCH_SUIVANT_REGLE');
    expect(verifier(regle, formule({ placesTirees: 'toutes' }))).toBe('CONSOLANTE_TIREE');
  });
  it('CA-7 : ses matchs comptent parmi les matchs à régler ; la fin anticipée les départage', () => {
    const fin = [
      ...avecConsolante,
      score('4-1', 'a', 'f', 15, 3),
      score('4-2', 'b', 'e', 15, 3),
      score('2-1', 'a', 'b', 15, 3),
    ];
    expect(verifier(fin, { type: 'EpreuveTerminee', donnees: {} })).toBe('MATCHS_A_REGLER');
    const e = epreuveDe(...fin, { type: 'EpreuveTerminee', donnees: { anticipe: true } });
    const s = structureTableau(tableauDe(e), { placesTirees: 2, consolante: true })!;
    expect(classementConsolante(s)[0]).toMatchObject({ tireurId: 'c', place: 1 });
    expect(s.consolante!.flatMap((t) => t.matchs).every((m) => m.etat === 'nonTire')).toBe(true);
  });
});

describe('US-190 : lire un match de la consolante', () => {
  it('identifiant et provenance : un entrant est un perdant du tableau principal', () => {
    expect(lireIdMatch('c-4-2')).toEqual({ premiere: 1, taille: 4, numero: 2, consolante: true });
    const s = structureTableau(etat(quarts), { placesTirees: 2, consolante: true })!;
    const [m1] = s.consolante![0]!.matchs;
    expect(origineDe(m1!, m1!.haut)).toEqual({ taille: 8, numero: 2, perdant: true });
    const finale = s.consolante![1]!.matchs[0]!;
    expect(origineDe(finale, finale.haut)).toEqual({ taille: 4, numero: 1, perdant: false });
  });
});

describe('US-191 : scores récents d’un match de classement ou de la consolante', () => {
  it('CA-2 : le score dit son tableau', () => {
    const score = (match: string): Evenement => ({
      ...enTete(5),
      type: 'ScoreTableauSaisi',
      donnees: { match, tireurA: 'a', tireurB: 'b', touchesA: 10, touchesB: 4 },
    });
    const infos = new Map([
      ['c-2-1', { tour: 2, consolante: true as const }],
      ['p5-4-1', { tour: 4, premiere: 5 }],
      ['8-1', { tour: 8 }],
    ]);
    const recents = scoresRecents([score('c-2-1'), score('p5-4-1'), score('8-1'), score('x')], infos);
    expect(recents.map(({ tour, premiere, consolante }) => ({ tour, premiere, consolante }))).toEqual([
      { tour: null, premiere: undefined, consolante: undefined },
      { tour: 8, premiere: undefined, consolante: undefined },
      { tour: 4, premiere: 5, consolante: undefined },
      { tour: 2, premiere: undefined, consolante: true },
    ]);
  });
});
