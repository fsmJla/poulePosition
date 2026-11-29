import { describe, expect, it } from 'vitest';
import {
  arreter,
  choisirPremiere,
  choisirSchema,
  paireDuRelais,
  pretACommencer,
  refaireTirage,
  repereNumero,
  commencerRencontre,
  deplacerTitulaire,
  modifierOrdre,
  tireursDuRelais,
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
    expect(poule).toEqual({
      touches: 5,
      coupDouble: true,
      dureeMs: 180_000,
      periodes: 1,
      reposMs: 0,
      pauseA: null,
      relais: null,
    });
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
      relais: 0,
      historique: [],
      equipes: null,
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

describe('US-167 rencontre par équipes : alternance, ordre et relais', () => {
  const equipes3 = reglesArbitrage('sabre', 45, { minutes: 3, periodes: 1 }, { equipes: 3 });
  const pret = () => commencerRencontre(choisirPremiere(nouvelArbitrage(equipes3), 1));

  it('CA-1 : la rencontre commence en préparation ; une fois l’équipe 1-2-3 choisie, elle peut commencer', () => {
    expect(equipes3.relais?.liste).toHaveLength(9);
    expect(equipes3.pauseA).toBeNull();
    const e = nouvelArbitrage(equipes3);
    expect(e).toMatchObject({
      phase: 'preparation',
      equipes: {
        premiere: null,
        ordres: [
          [0, 1, 2],
          [0, 1, 2],
        ],
      },
    });
    expect(commencerRencontre(e)).toBe(e);
    expect(basculerChrono(e, 0)).toBe(e);
    expect(marquer(e, equipes3, 0, 1, 0)).toBe(e);
    expect(pret()).toMatchObject({ phase: 'combat', equipes: { premiere: 1 } });
    expect(choisirPremiere(pret(), 0)).toEqual(pret());
    expect(choisirPremiere(nouvelArbitrage(poule), 0)).toEqual(nouvelArbitrage(poule));
  });

  it('CA-2 : l’ordre des titulaires se règle ; chacun reçoit son numéro', () => {
    let e = choisirPremiere(nouvelArbitrage(equipes3), 0);
    e = deplacerTitulaire(e, 1, 2, -1);
    expect(e.equipes?.ordres).toEqual([
      [0, 1, 2],
      [0, 2, 1],
    ]);
    expect(deplacerTitulaire(e, 1, 0, -1)).toBe(e);
    expect(deplacerTitulaire(e, 1, 2, 1)).toBe(e);
    e = commencerRencontre(e);
    expect(deplacerTitulaire(e, 0, 0, 1)).toBe(e);
    // Relais 1 : 3 contre 6 : l'équipe 0 (1-2-3) aligne son 3e titulaire, l'équipe 1 (4-5-6) son 3e numéro : l'indice 1.
    expect(tireursDuRelais(e, equipes3)).toEqual([
      { numero: 3, titulaire: 2 },
      { numero: 6, titulaire: 1 },
    ]);
    expect(tireursDuRelais(nouvelArbitrage(equipes3), equipes3)).toBeNull();
  });

  it('CA-3 : à 5 touches, le relais suivant : ses tireurs, chrono arrêté et à temps plein, score cumulé conservé', () => {
    let e = basculerChrono(pret(), 0);
    e = marquer(e, equipes3, 0, 1, 10_000);
    e = touches(e, equipes3, [0, 1, 0, 0, 0]);
    expect(e).toMatchObject({ relais: 1, scores: [5, 1], historique: [[5, 1]], resteMs: 180_000, marcheDepuis: null });
    expect(tireursDuRelais(e, equipes3)?.map(({ numero }) => numero)).toEqual([5, 1]);
    // À 0, le relais suivant aussi, jusqu'au score de son relais.
    e = avancer(basculerChrono(e, 0), equipes3, 180_000);
    expect(e).toMatchObject({
      relais: 2,
      historique: [
        [5, 1],
        [5, 1],
      ],
    });
  });

  it('CA-4 : au dernier relais, la rencontre se termine aux touches ou au temps ; à égalité, la priorité', () => {
    const dernier = { ...pret(), relais: 8, scores: [44, 40] as [number, number] };
    expect(marquer(dernier, equipes3, 0, 1, 0)).toMatchObject({ phase: 'fin', fin: { vainqueur: 0, mode: 'touches' } });
    expect(avancer(basculerChrono(dernier, 0), equipes3, 180_000)).toMatchObject({
      phase: 'fin',
      fin: { mode: 'temps' },
    });
    const egal = avancer(basculerChrono({ ...dernier, scores: [40, 40] }, 0), equipes3, 180_000);
    expect(egal.phase).toBe('egalite');
    expect(tirerPriorite(egal, equipes3, 0)).toMatchObject({ minuteSupplementaire: true, relais: 8 });
  });

  it('cas limite : une rencontre de poule plus courte s’arrête au total de la formule ; équipes de deux', () => {
    const courte = reglesArbitrage('epee', 20, { minutes: 3, periodes: 1 }, { equipes: 2 });
    expect(courte.relais?.liste.map(({ jusqua }) => jusqua)).toEqual([5, 10, 15, 20]);
    const e = commencerRencontre(choisirPremiere(nouvelArbitrage(courte), 0));
    expect(tireursDuRelais(e, courte)).toEqual([
      { numero: 1, titulaire: 0 },
      { numero: 3, titulaire: 0 },
    ]);
  });

  it('cas limite : changer l’ordre en cours de rencontre, le score conservé', () => {
    const e = modifierOrdre(basculerChrono(touches(pret(), equipes3, [0, 0]), 0), 30_000);
    expect(e).toMatchObject({ phase: 'preparation', scores: [2, 0], resteMs: 150_000, marcheDepuis: null });
    expect(commencerRencontre(e).phase).toBe('combat');
    expect(modifierOrdre(nouvelArbitrage(poule), 0)).toEqual(nouvelArbitrage(poule));
  });
});

describe('US-170 tirage de l’ordre des relais', () => {
  const deux = reglesArbitrage('epee', 40, { minutes: 3, periodes: 1 }, { equipes: 2 });
  const trois = reglesArbitrage('sabre', 45, { minutes: 3, periodes: 1 }, { equipes: 3 });
  const paires = (e: ReturnType<typeof nouvelArbitrage>, regles: typeof deux) =>
    regles.relais!.liste.map((_, i) => paireDuRelais(e, regles, i)!.join('-'));

  it('CA-1 : à deux, le gagnant du tirage choisit ABAB ou ABBA avant de commencer', () => {
    const tire = choisirPremiere(nouvelArbitrage(deux), 1);
    expect(pretACommencer(tire)).toBe(false);
    expect(commencerRencontre(tire)).toBe(tire);
    const choisi = choisirSchema(tire, 'ABBA');
    expect(choisi.equipes).toMatchObject({ premiere: 1, schema: 'ABBA' });
    expect(pretACommencer(choisi)).toBe(true);
    expect(commencerRencontre(choisi).phase).toBe('combat');
    // Un autre gagnant refait le choix ; sans gagnant, pas de choix.
    expect(choisirPremiere(choisi, 0).equipes?.schema).toBeNull();
    expect(choisirPremiere(choisi, 1).equipes?.schema).toBe('ABBA');
    expect(choisirSchema(nouvelArbitrage(deux), 'ABAB')).toEqual(nouvelArbitrage(deux));
    expect(choisirSchema(choisirPremiere(nouvelArbitrage(trois), 0), 'ABAB').equipes?.schema).toBeNull();
  });

  it('CA-2 : à deux, les relais suivent ABAB / CDDC ou ABBA / CDCD, puis recommencent', () => {
    const tire = choisirPremiere(nouvelArbitrage(deux), 0);
    expect(paires(choisirSchema(tire, 'ABAB'), deux)).toEqual(['1-3', '2-4', '1-4', '2-3', '1-3', '2-4', '1-4', '2-3']);
    const abba = commencerRencontre(choisirSchema(tire, 'ABBA'));
    expect(paires(abba, deux)).toEqual(['1-3', '2-4', '2-3', '1-4', '1-3', '2-4', '2-3', '1-4']);
    expect(tireursDuRelais(abba, deux, 2)).toEqual([
      { numero: 2, titulaire: 1 },
      { numero: 3, titulaire: 0 },
    ]);
    expect(paireDuRelais(abba, poule)).toBeNull();
  });

  it('CA-3 : à trois, le gagnant prend 1 à 3 et les 9 relais suivent l’ordre de la FIE', () => {
    const e = commencerRencontre(choisirPremiere(nouvelArbitrage(trois), 1));
    expect(e.phase).toBe('combat');
    expect(paires(e, trois)).toEqual(['3-6', '1-5', '2-4', '1-6', '3-4', '2-5', '1-4', '2-6', '3-5']);
    expect(tireursDuRelais(e, trois)?.map(({ numero }) => numero)).toEqual([6, 3]);
  });

  it('CA-4 : le repère d’un numéro : une lettre à deux, le numéro à trois', () => {
    expect([1, 2, 3, 4].map((n) => repereNumero(2, n))).toEqual(['A', 'B', 'C', 'D']);
    expect(repereNumero(2, 9)).toBe('9');
    expect(repereNumero(3, 5)).toBe('5');
  });

  it('CA-5 : refaire le tirage avant la première touche ; un état ancien reçoit le choix vide', () => {
    const choisi = choisirSchema(choisirPremiere(nouvelArbitrage(deux), 0), 'ABAB');
    expect(refaireTirage(choisi).equipes).toMatchObject({ premiere: null, schema: null });
    const touche = { ...choisi, scores: [1, 0] as [number, number] };
    expect(refaireTirage(touche)).toBe(touche);
    expect(refaireTirage(nouvelArbitrage(poule))).toEqual(nouvelArbitrage(poule));
    const ancien = completer({
      ...choisi,
      equipes: {
        premiere: 0,
        ordres: [
          [0, 1],
          [0, 1],
        ],
      } as never,
    });
    expect(ancien.equipes?.schema).toBeNull();
    expect(completer({ scores: [0, 0] }).equipes).toBeNull();
  });
});
