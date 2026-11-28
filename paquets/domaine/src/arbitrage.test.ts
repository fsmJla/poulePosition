import { describe, expect, it } from 'vitest';
import {
  arreter,
  annulerPriorite,
  prioriteModifiable,
  tirerPriorite,
  fermerRappel,
  rappelSansTouche,
  sansTouche,
  completer,
  donnerCarton,
  retirerCarton,
  basculerRepos,
  passerRepos,
  periodePrecedente,
  reposRestant,
  avancer,
  basculerChrono,
  corrigerTemps,
  coupDouble,
  marquer,
  nouvelArbitrage,
  reglesArbitrage,
  reprendre,
  scoreAEnvoyer,
  tempsEcoule,
  tempsRestant,
  type EtatArbitrage,
  type ReglesArbitrage,
} from './arbitrage';

const poule = reglesArbitrage('epee', 5, { minutes: 3, periodes: 1 });
const tableau = reglesArbitrage('fleuret', 15, { minutes: 3, periodes: 3 });
const touches = (etat: EtatArbitrage, regles: ReglesArbitrage, suite: (0 | 1)[]) =>
  suite.reduce((e, t) => marquer(e, regles, t, 1, 0), etat);

describe('US-162 mode arbitrage : règles et chrono', () => {
  it('CA-2 : les règles viennent de l’arme, des touches et du temps de la phase', () => {
    expect(poule).toEqual({ touches: 5, coupDouble: true, dureeMs: 180_000, periodes: 1, reposMs: 0, pauseA: null });
    expect(tableau.coupDouble).toBe(false);
    expect(nouvelArbitrage(poule)).toEqual({
      scores: [0, 0],
      periode: 1,
      resteMs: 180_000,
      marcheDepuis: null,
      phase: 'combat',
      fin: null,
      reposResteMs: 0,
      reposDepuis: null,
      pauseFaite: false,
      cartons: [[], []],
      sansToucheMs: 0,
      rappelFerme: false,
      priorite: null,
      minuteSupplementaire: false,
    });
  });

  it('CA-4 : « Allez » lance le chrono, « Halte » l’arrête en retenant le temps écoulé', () => {
    let e = basculerChrono(nouvelArbitrage(poule), 1_000);
    expect(e.marcheDepuis).toBe(1_000);
    expect(tempsRestant(e, 11_000)).toBe(170_000);
    e = basculerChrono(e, 11_000);
    expect(e).toMatchObject({ marcheDepuis: null, resteMs: 170_000 });
    expect(tempsRestant(e, 99_000)).toBe(170_000);
    expect(arreter(e, 5)).toBe(e);
  });

  it('CA-4 : correction du temps, chrono arrêté, dans les bornes de la période', () => {
    const e = basculerChrono(nouvelArbitrage(poule), 0);
    expect(corrigerTemps(e, poule, 42_000)).toMatchObject({ resteMs: 42_000, marcheDepuis: null });
    expect(corrigerTemps(e, poule, -5).resteMs).toBe(0);
    expect(corrigerTemps(e, poule, 999_000).resteMs).toBe(180_000);
    // À 0, « Allez » ne repart pas.
    expect(basculerChrono(corrigerTemps(e, poule, 0), 1).marcheDepuis).toBeNull();
  });

  it('CA-4 : à 0, le chrono s’arrête ; poule : victoire au temps du tireur qui mène', () => {
    let e = touches(nouvelArbitrage(poule), poule, [1, 1, 0]);
    e = basculerChrono(e, 0);
    expect(avancer(e, poule, 100_000)).toBe(e);
    const fin = avancer(e, poule, 180_000);
    expect(tempsEcoule(e, fin)).toBe(true);
    expect(fin).toMatchObject({ phase: 'fin', resteMs: 0, marcheDepuis: null, fin: { vainqueur: 1, mode: 'temps' } });
    expect(scoreAEnvoyer(fin, poule)).toEqual({ touchesA: 1, touchesB: 2, auTemps: true, priorite: null });
  });

  it('CA-4 : à 0 avec plusieurs périodes, la suivante commence à temps plein, chrono arrêté', () => {
    const e = basculerChrono(nouvelArbitrage(tableau), 0);
    expect(avancer(e, tableau, 180_001)).toMatchObject({ periode: 2, resteMs: 180_000, marcheDepuis: null });
  });

  it('CA-4 : à 0 à égalité, le match passe à l’égalité (priorité, US-166)', () => {
    const e = basculerChrono(touches(nouvelArbitrage(poule), poule, [0, 1]), 0);
    expect(avancer(e, poule, 200_000)).toMatchObject({ phase: 'egalite', fin: null });
  });

  it('CA-3 : +1 et −1 arrêtent le chrono ; jamais sous 0 ; le tireur aux touches gagne', () => {
    let e = basculerChrono(nouvelArbitrage(poule), 0);
    e = marquer(e, poule, 0, 1, 30_000);
    expect(e).toMatchObject({ scores: [1, 0], marcheDepuis: null, resteMs: 150_000 });
    expect(marquer(e, poule, 1, -1, 0)).toBe(e);
    e = marquer(e, poule, 0, -1, 0);
    expect(e.scores).toEqual([0, 0]);
    e = touches(e, poule, [0, 0, 1, 0, 0, 0]);
    expect(e).toMatchObject({ scores: [5, 1], phase: 'fin', fin: { vainqueur: 0, mode: 'touches' } });
    expect(scoreAEnvoyer(e, poule)).toEqual({ touchesA: 5, touchesB: 1, auTemps: false, priorite: null });
    // Match fini : plus de touches ni de chrono.
    expect(marquer(e, poule, 1, 1, 0)).toBe(e);
    expect(basculerChrono(e, 0)).toBe(e);
    expect(avancer(e, poule, 999_999)).toBe(e);
  });

  it('CA-5 : coup double à l’épée seulement ; à 4–4 en 5 touches, il mène à l’égalité', () => {
    let e = coupDouble(basculerChrono(nouvelArbitrage(poule), 0), poule, 10_000);
    expect(e).toMatchObject({ scores: [1, 1], marcheDepuis: null });
    expect(coupDouble(nouvelArbitrage(tableau), tableau, 0)).toEqual(nouvelArbitrage(tableau));
    e = touches(e, poule, [0, 0, 0, 1, 1, 1]);
    expect(e.scores).toEqual([4, 4]);
    e = coupDouble(e, poule, 0);
    expect(e).toMatchObject({ scores: [5, 5], phase: 'egalite' });
    expect(coupDouble(e, poule, 0)).toBe(e);
    expect(scoreAEnvoyer(e, poule)).toBeNull();
  });

  it('CA-6 : « Reprendre » rouvre le combat, une touche de moins au vainqueur aux touches', () => {
    const fin = touches(nouvelArbitrage(poule), poule, [0, 0, 0, 0, 1, 0]);
    expect(reprendre(fin, poule)).toMatchObject({ scores: [4, 1], phase: 'combat', fin: null });
    const egalite = coupDouble(touches(nouvelArbitrage(poule), poule, [0, 0, 0, 0, 1, 1, 1, 1]), poule, 0);
    expect(reprendre(egalite, poule).scores).toEqual([4, 4]);
    const auTemps = avancer(basculerChrono(touches(nouvelArbitrage(poule), poule, [0]), 0), poule, 999_999);
    expect(reprendre(auTemps, poule)).toMatchObject({ scores: [1, 0], phase: 'combat' });
    expect(reprendre(nouvelArbitrage(poule), poule)).toEqual(nouvelArbitrage(poule));
    const egaliteAuTemps = avancer(basculerChrono(nouvelArbitrage(poule), 0), poule, 999_999);
    expect(reprendre(egaliteAuTemps, poule).scores).toEqual([0, 0]);
  });
});

describe('US-163 périodes et minute de repos', () => {
  const sabre = reglesArbitrage('sabre', 15, { minutes: 3, periodes: 3, repos: 1 }, { tableau: true });

  it('CA-1 : les règles portent les périodes, le repos et la pause à 8 touches (sabre, 15 touches, tableau)', () => {
    expect(sabre).toMatchObject({ periodes: 3, reposMs: 60_000, pauseA: 8 });
    expect(reglesArbitrage('sabre', 15, { minutes: 3, periodes: 3, repos: 1 }).pauseA).toBeNull();
    expect(reglesArbitrage('sabre', 10, { minutes: 3, periodes: 2, repos: 1 }, { tableau: true }).pauseA).toBeNull();
    expect(reglesArbitrage('epee', 15, { minutes: 3, periodes: 3, repos: 1 }, { tableau: true }).pauseA).toBeNull();
  });

  it('CA-2 : à 0, le repos commence et s’écoule ; on peut le suspendre ; à sa fin, la période suivante', () => {
    const fleuret = reglesArbitrage('fleuret', 15, { minutes: 3, periodes: 3, repos: 1 }, { tableau: true });
    let e = basculerChrono(nouvelArbitrage(fleuret), 0);
    const repos = avancer(e, fleuret, 180_000);
    expect(tempsEcoule(e, repos)).toBe(true);
    expect(repos).toMatchObject({ phase: 'repos', periode: 1, reposResteMs: 60_000, reposDepuis: 180_000 });
    expect(reposRestant(repos, 200_000)).toBe(40_000);
    e = basculerRepos(repos, 200_000);
    expect(e).toMatchObject({ reposResteMs: 40_000, reposDepuis: null });
    expect(avancer(e, fleuret, 999_999)).toBe(e);
    e = basculerRepos(e, 300_000);
    const suite = avancer(e, fleuret, 340_000);
    expect(tempsEcoule(e, suite)).toBe(true);
    expect(suite).toMatchObject({ phase: 'combat', periode: 2, resteMs: 180_000, marcheDepuis: null });
    expect(basculerRepos(suite, 0)).toBe(suite);
    // Pendant le repos, ni touche ni chrono.
    expect(marquer(repos, fleuret, 0, 1, 0)).toBe(repos);
    expect(basculerChrono(repos, 0)).toBe(repos);
  });

  it('CA-2 : passer le repos ; revenir à la période précédente', () => {
    const fleuret = reglesArbitrage('fleuret', 15, { minutes: 3, periodes: 3, repos: 1 }, { tableau: true });
    const repos = avancer(basculerChrono(nouvelArbitrage(fleuret), 0), fleuret, 180_000);
    const deux = passerRepos(repos, fleuret);
    expect(deux).toMatchObject({ phase: 'combat', periode: 2 });
    expect(passerRepos(deux, fleuret)).toBe(deux);
    expect(periodePrecedente(deux)).toMatchObject({ periode: 1, resteMs: 0, phase: 'combat' });
    expect(periodePrecedente(nouvelArbitrage(fleuret)).periode).toBe(1);
  });

  it('CA-3 : au sabre, la première période s’arrête à 8 touches ; une seule fois', () => {
    let e = touches(nouvelArbitrage(sabre), sabre, [0, 0, 0, 0, 1, 0, 0, 0]);
    expect(e.scores).toEqual([7, 1]);
    e = marquer(e, sabre, 0, 1, 50_000);
    expect(e).toMatchObject({ phase: 'repos', pauseFaite: true, scores: [8, 1] });
    e = passerRepos(e, sabre);
    e = marquer(e, sabre, 1, 1, 0);
    expect(e).toMatchObject({ phase: 'combat', periode: 2 });
  });

  it('CA-4 : à 0 de la dernière période, fin au temps ou égalité', () => {
    const fleuret = reglesArbitrage('fleuret', 15, { minutes: 3, periodes: 2, repos: 1 }, { tableau: true });
    let e = basculerChrono({ ...nouvelArbitrage(fleuret), periode: 2, scores: [3, 3] }, 0);
    expect(avancer(e, fleuret, 180_000).phase).toBe('egalite');
    e = basculerChrono({ ...nouvelArbitrage(fleuret), periode: 2, scores: [4, 3] }, 0);
    expect(avancer(e, fleuret, 180_000)).toMatchObject({ phase: 'fin', fin: { vainqueur: 0, mode: 'temps' } });
  });

  it('« Halte » fige aussi le repos (rechargement de la page)', () => {
    const fleuret = reglesArbitrage('fleuret', 15, { minutes: 3, periodes: 3, repos: 1 }, { tableau: true });
    const repos = avancer(basculerChrono(nouvelArbitrage(fleuret), 0), fleuret, 180_000);
    expect(arreter(repos, 190_000)).toMatchObject({ reposResteMs: 50_000, reposDepuis: null });
    expect(reprendre(repos, fleuret)).toBe(repos);
  });
});

describe('US-164 cartons', () => {
  it('CA-1 : un jaune s’affiche, sans effet sur le score ; le chrono s’arrête', () => {
    const e = donnerCarton(basculerChrono(nouvelArbitrage(poule), 0), poule, 0, 'jaune', 5_000);
    expect(e).toMatchObject({ cartons: [['jaune'], []], scores: [0, 0], marcheDepuis: null, resteMs: 175_000 });
  });

  it('CA-2 : un second jaune devient rouge ; un rouge donne une touche à l’adversaire, qui peut finir le match', () => {
    let e = donnerCarton(nouvelArbitrage(poule), poule, 0, 'jaune', 0);
    e = donnerCarton(e, poule, 0, 'jaune', 0);
    expect(e).toMatchObject({ cartons: [['jaune', 'rouge'], []], scores: [0, 1] });
    e = donnerCarton(e, poule, 0, 'rouge', 0);
    expect(e).toMatchObject({ cartons: [['jaune', 'rouge', 'rouge'], []], scores: [0, 2] });
    e = touches(e, poule, [1, 1]);
    e = donnerCarton(e, poule, 0, 'rouge', 0);
    expect(e).toMatchObject({ scores: [0, 5], phase: 'fin', fin: { vainqueur: 1, mode: 'touches' } });
    expect(donnerCarton(e, poule, 1, 'jaune', 0)).toBe(e);
  });

  it('CA-3 : un noir exclut : le match s’arrête, sans score à envoyer', () => {
    const e = donnerCarton(touches(nouvelArbitrage(poule), poule, [0]), poule, 1, 'noir', 0);
    expect(e).toMatchObject({ phase: 'fin', fin: { vainqueur: 0, mode: 'exclusion' }, cartons: [[], ['noir']] });
    expect(scoreAEnvoyer(e, poule)).toBeNull();
  });

  it('CA-4 : retirer un carton retire sa touche et lève l’exclusion', () => {
    let e = donnerCarton(nouvelArbitrage(poule), poule, 0, 'rouge', 0);
    e = retirerCarton(e, 0, 0);
    expect(e).toMatchObject({ cartons: [[], []], scores: [0, 0] });
    expect(retirerCarton(e, 0, 3)).toBe(e);
    const exclu = donnerCarton(nouvelArbitrage(poule), poule, 1, 'noir', 0);
    expect(retirerCarton(exclu, 1, 0)).toMatchObject({ phase: 'combat', fin: null, cartons: [[], []] });
    const finParRouge = donnerCarton(touches(nouvelArbitrage(poule), poule, [1, 1, 1, 1]), poule, 0, 'rouge', 0);
    expect(finParRouge.phase).toBe('fin');
    expect(retirerCarton(finParRouge, 0, 0)).toMatchObject({ phase: 'combat', fin: null, scores: [0, 4] });
    const jaune = donnerCarton(nouvelArbitrage(poule), poule, 0, 'jaune', 0);
    expect(retirerCarton(jaune, 0, 0)).toMatchObject({ cartons: [[], []], scores: [0, 0] });
  });

  it('un état gardé par une version plus ancienne reçoit les champs ajoutés', () => {
    expect(completer({ scores: [1, 2], resteMs: 5 })).toMatchObject({ scores: [1, 2], resteMs: 5, cartons: [[], []] });
  });
});

describe('US-165 rappel d’une minute sans touche', () => {
  it('CA-0 : le compteur suit le temps de match écoulé depuis la dernière touche (chrono en marche seulement)', () => {
    let e = basculerChrono(nouvelArbitrage(poule), 0);
    expect(sansTouche(e, 42_000)).toBe(42_000);
    e = arreter(e, 42_000);
    expect(sansTouche(e, 999_000)).toBe(42_000);
    e = basculerChrono(e, 100_000);
    expect(sansTouche(e, 110_000)).toBe(52_000);
  });

  it('CA-1 : à 1 min, le rappel ; rien d’autre ne change', () => {
    const e = basculerChrono(nouvelArbitrage(poule), 0);
    expect(rappelSansTouche(e, 59_999)).toBe(false);
    expect(rappelSansTouche(e, 60_000)).toBe(true);
    const arrete = arreter(e, 61_000);
    expect(arrete).toMatchObject({ phase: 'combat', scores: [0, 0], cartons: [[], []] });
    expect(rappelSansTouche(arrete, 0)).toBe(true);
  });

  it('CA-2 : une touche, un coup double, un rouge ou une nouvelle période remettent à zéro ; on peut fermer le rappel', () => {
    const long = arreter(basculerChrono(nouvelArbitrage(poule), 0), 70_000);
    expect(sansTouche(marquer(long, poule, 0, 1, 0), 0)).toBe(0);
    expect(sansTouche(marquer(marquer(long, poule, 0, 1, 0), poule, 0, -1, 0), 0)).toBe(0);
    expect(sansTouche(coupDouble(long, poule, 0), 0)).toBe(0);
    expect(sansTouche(donnerCarton(long, poule, 0, 'rouge', 0), 0)).toBe(0);
    expect(sansTouche(donnerCarton(long, poule, 0, 'jaune', 0), 0)).toBe(70_000);
    const ferme = fermerRappel(long);
    expect(rappelSansTouche(ferme, 0)).toBe(false);
    expect(rappelSansTouche(marquer(ferme, poule, 1, 1, 0), 0)).toBe(false);
    const fleuret = reglesArbitrage('fleuret', 15, { minutes: 3, periodes: 3 }, { tableau: true });
    const deux = avancer(basculerChrono(nouvelArbitrage(fleuret), 0), fleuret, 180_000);
    expect(deux).toMatchObject({ periode: 2, sansToucheMs: 0 });
  });
});

describe('US-166 priorité et minute supplémentaire', () => {
  const egaliteAuTemps = (regles: ReglesArbitrage, scores: [number, number]) =>
    avancer(basculerChrono({ ...nouvelArbitrage(regles), scores }, 0), regles, 999_999);

  it('CA-1 et CA-2 : la priorité tirée, la minute supplémentaire commence à 1:00, chrono arrêté', () => {
    const egalite = egaliteAuTemps(poule, [3, 3]);
    expect(egalite.phase).toBe('egalite');
    const e = tirerPriorite(egalite, poule, 1);
    expect(e).toMatchObject({
      phase: 'combat',
      priorite: 1,
      minuteSupplementaire: true,
      resteMs: 60_000,
      marcheDepuis: null,
    });
    expect(tirerPriorite(e, poule, 0)).toBe(e);
    expect(rappelSansTouche(arreter(basculerChrono(e, 0), 61_000), 0)).toBe(false);
  });

  it('CA-2 : la première touche gagne (même sans la priorité) ; un coup double ne compte pas', () => {
    const e = tirerPriorite(egaliteAuTemps(poule, [3, 3]), poule, 1);
    expect(coupDouble(e, poule, 0)).toBe(e);
    const fin = marquer(e, poule, 0, 1, 0);
    expect(fin).toMatchObject({ phase: 'fin', fin: { vainqueur: 0, mode: 'minute' } });
    expect(scoreAEnvoyer(fin, poule)).toEqual({ touchesA: 4, touchesB: 3, auTemps: true, priorite: null });
  });

  it('CA-3 : sans touche à la fin de la minute, la priorité l’emporte (victoire par priorité)', () => {
    const e = basculerChrono(tirerPriorite(egaliteAuTemps(poule, [2, 2]), poule, 1), 0);
    const fin = avancer(e, poule, 60_000);
    expect(fin).toMatchObject({ phase: 'fin', fin: { vainqueur: 1, mode: 'priorite' } });
    expect(scoreAEnvoyer(fin, poule)).toEqual({ touchesA: 2, touchesB: 2, auTemps: true, priorite: 1 });
  });

  it('cas limite : coup double à 4–4 : la minute repart de 4–4 ; refaire le tirage avant de lancer le chrono', () => {
    const cinq = coupDouble({ ...nouvelArbitrage(poule), scores: [4, 4] }, poule, 0);
    const e = tirerPriorite(cinq, poule, 0);
    expect(e.scores).toEqual([4, 4]);
    expect(prioriteModifiable(e)).toBe(true);
    expect(annulerPriorite(e)).toMatchObject({ phase: 'egalite', priorite: null, minuteSupplementaire: false });
    const lance = basculerChrono(e, 0);
    expect(prioriteModifiable(lance)).toBe(false);
    expect(annulerPriorite(nouvelArbitrage(poule))).toEqual(nouvelArbitrage(poule));
  });
});
