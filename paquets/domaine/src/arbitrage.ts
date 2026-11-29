// Mode arbitrage d'un match sur smartphone (US-162 à US-167) : le score touche après touche et le chronomètre, en
// fonctions pures. Le temps est passé en argument (`maintenant`, en millisecondes) : l'état ne lit jamais l'horloge. Le
// tireur 0 est le tireurA du match (le premier appelé), le tireur 1 le tireurB. Rien de cet état n'est envoyé à la
// table : seul le score final l'est, par la saisie existante (`scoreAEnvoyer`).
import type { Arme } from './epreuve';
import { relaisDeRencontre, type RelaisImprime } from './impressions';

/** Ce que le contexte du match impose (formule US-161, arme, phase). */
export interface ReglesArbitrage {
  touches: number;
  /** Épée : le coup double existe (US-162 CA-5). */
  coupDouble: boolean;
  /** Durée d'une période (ou d'un match de poule), en millisecondes. */
  dureeMs: number;
  periodes: number;
  /** US-163 : repos entre deux périodes, en millisecondes (0 : la période suivante commence aussitôt). */
  reposMs: number;
  /** US-163 CA-3 : au sabre en 15 touches au tableau, la première période s'arrête à 8 touches ; sinon null. */
  pauseA: number | null;
  /** US-167 : rencontre par équipes : les relais (qui tire, jusqu'à quel score), `dureeMs` étant celle d'un relais. */
  relais: { taille: 2 | 3; liste: RelaisImprime[] } | null;
}

/** US-167 : la préparation d'une rencontre : l'équipe (tireur 0 ou 1) qui prend les premiers numéros, et l'ordre des titulaires. */
/** US-170 : à deux, l'ordre choisi par l'équipe gagnante du tirage ; l'autre reçoit le complément (CDDC ou CDCD). */
export type SchemaRelais = 'ABAB' | 'ABBA';

export interface EquipesArbitrage {
  /** US-170 : l'équipe gagnante du tirage au sort : elle prend les numéros 1 à 3 (les lettres A et B à deux). */
  premiere: IndexTireur | null;
  /** Pour chaque équipe, les indices de ses titulaires dans l'ordre des numéros. */
  ordres: [number[], number[]];
  /** US-170 CA-1 : à deux, l'ordre choisi par l'équipe gagnante ; null tant qu'il n'est pas choisi (et à trois). */
  schema: SchemaRelais | null;
}

export type IndexTireur = 0 | 1;

/** Comment le match s'est terminé ; US-164 : `exclusion` (carton noir), sans score à envoyer. */
export type ModeFin = 'touches' | 'temps' | 'exclusion' | 'minute' | 'priorite';

/** US-164 : les cartons, dans l'ordre où ils ont été donnés. */
export type Carton = 'jaune' | 'rouge' | 'noir';

export interface FinArbitrage {
  vainqueur: IndexTireur;
  mode: ModeFin;
}

export type PhaseArbitrage = 'preparation' | 'combat' | 'repos' | 'egalite' | 'fin';

export interface EtatArbitrage {
  scores: [number, number];
  periode: number;
  /** Temps restant de la période, arrêté à `marcheDepuis` s'il tourne. */
  resteMs: number;
  /** Instant où le chrono a été lancé (« Allez »), null s'il est arrêté (« Halte »). */
  marcheDepuis: number | null;
  phase: PhaseArbitrage;
  fin: FinArbitrage | null;
  /** US-163 : temps restant du repos, arrêté à `reposDepuis` s'il s'écoule. */
  reposResteMs: number;
  reposDepuis: number | null;
  /** US-163 CA-3 : la pause à 8 touches du sabre a déjà eu lieu. */
  pauseFaite: boolean;
  /** US-164 : les cartons reçus par chaque tireur, pour tout le match. */
  cartons: [Carton[], Carton[]];
  /** US-165 : temps de match écoulé depuis la dernière touche (arrêté à `marcheDepuis` s'il tourne). */
  sansToucheMs: number;
  /** US-165 CA-2 : l'arbitre a fermé le rappel ; il revient après la prochaine touche. */
  rappelFerme: boolean;
  /** US-166 : le tireur qui a la priorité (tirée au sort à l'égalité), et la minute supplémentaire en cours. */
  priorite: IndexTireur | null;
  minuteSupplementaire: boolean;
  /** US-167 : le relais en cours (0 pour le premier), le score à la fin de chacun, et la préparation ; null en individuel. */
  relais: number;
  historique: [number, number][];
  equipes: EquipesArbitrage | null;
}

/** US-166 CA-2 : durée de la minute supplémentaire. */
export const MINUTE_SUPPLEMENTAIRE_MS = 60_000;

/** US-165 : une minute d'escrime sans touche. */
export const RAPPEL_SANS_TOUCHE_MS = 60_000;

export interface TempsDuMatch {
  /** Durée d'une période, en minutes (US-161). */
  minutes: number;
  periodes: number;
  /** Repos entre les périodes, en minutes (US-161) ; 0 par défaut. */
  repos?: number;
}

/**
 * US-162 CA-2 : les règles d'un match, d'après l'arme, ses touches et le temps de sa phase (minutes, US-161). US-163 :
 * `tableau` active la pause à 8 touches du sabre en 15 touches.
 */
export function reglesArbitrage(
  arme: Arme,
  touches: number,
  temps: TempsDuMatch,
  phase: { tableau?: boolean; equipes?: 2 | 3 } = {},
): ReglesArbitrage {
  return {
    touches,
    coupDouble: arme === 'epee',
    dureeMs: temps.minutes * 60_000,
    periodes: temps.periodes,
    reposMs: (temps.repos ?? 0) * 60_000,
    pauseA:
      arme === 'sabre' && phase.tableau === true && !phase.equipes && touches === 15 && temps.periodes > 1 ? 8 : null,
    relais: phase.equipes ? { taille: phase.equipes, liste: relaisDeRencontre(phase.equipes, touches) } : null,
  };
}

export function nouvelArbitrage(regles: ReglesArbitrage): EtatArbitrage {
  return {
    scores: [0, 0],
    periode: 1,
    resteMs: regles.dureeMs,
    marcheDepuis: null,
    phase: regles.relais ? 'preparation' : 'combat',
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
    equipes: regles.relais
      ? {
          premiere: null,
          ordres: [ordreInitial(regles.relais.taille), ordreInitial(regles.relais.taille)],
          schema: null,
        }
      : null,
  };
}

const ordreInitial = (taille: 2 | 3) => Array.from({ length: taille }, (_, i) => i);

/** Un état gardé par une version plus ancienne reçoit les champs ajoutés depuis. */
export const completer = (etat: Partial<EtatArbitrage> & Pick<EtatArbitrage, 'scores'>): EtatArbitrage => ({
  periode: 1,
  resteMs: 0,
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
  ...etat,
  // US-170 : un état d'avant le choix ABAB / ABBA n'en a pas encore.
  ...(etat.equipes && { equipes: { ...etat.equipes, schema: etat.equipes.schema ?? null } }),
});

const restant = (reste: number, depuis: number | null, maintenant: number) =>
  depuis === null ? reste : Math.max(0, reste - Math.max(0, maintenant - depuis));

/** US-162 CA-4 : temps restant de la période à `maintenant`. */
export const tempsRestant = (etat: EtatArbitrage, maintenant: number): number =>
  restant(etat.resteMs, etat.marcheDepuis, maintenant);

/** US-163 CA-2 : temps restant du repos à `maintenant`. */
export const reposRestant = (etat: EtatArbitrage, maintenant: number): number =>
  restant(etat.reposResteMs, etat.reposDepuis, maintenant);

/** « Halte » : le chrono (et le repos) s'arrêtent, le temps écoulé est retenu. */
export function arreter(etat: EtatArbitrage, maintenant: number): EtatArbitrage {
  if (etat.marcheDepuis === null && etat.reposDepuis === null) return etat;
  const reste = tempsRestant(etat, maintenant);
  return {
    ...etat,
    resteMs: reste,
    sansToucheMs: etat.sansToucheMs + (etat.resteMs - reste),
    marcheDepuis: null,
    reposResteMs: reposRestant(etat, maintenant),
    reposDepuis: null,
  };
}

/** US-165 CA-0 : temps de match écoulé depuis la dernière touche, à `maintenant`. */
export const sansTouche = (etat: EtatArbitrage, maintenant: number): number =>
  etat.sansToucheMs + (etat.resteMs - tempsRestant(etat, maintenant));

/** US-165 CA-1 : le rappel « 1 min sans touche » est-il à montrer ? (Pas pendant la minute supplémentaire, US-166.) */
export const rappelSansTouche = (etat: EtatArbitrage, maintenant: number): boolean =>
  etat.phase === 'combat' &&
  !etat.minuteSupplementaire &&
  !etat.rappelFerme &&
  sansTouche(etat, maintenant) >= RAPPEL_SANS_TOUCHE_MS;

/** US-165 CA-2 : l'arbitre ferme le rappel. */
export const fermerRappel = (etat: EtatArbitrage): EtatArbitrage => ({ ...etat, rappelFerme: true });

/** US-165 CA-2 : une touche (touche, coup double, carton rouge) remet le décompte à zéro. */
const remiseAZero = (etat: EtatArbitrage): EtatArbitrage => ({ ...etat, sansToucheMs: 0, rappelFerme: false });

/** US-162 CA-4 : toucher le chrono le lance (« Allez ») ou l'arrête (« Halte »). */
export function basculerChrono(etat: EtatArbitrage, maintenant: number): EtatArbitrage {
  if (etat.phase !== 'combat') return etat;
  if (etat.marcheDepuis !== null) return arreter(etat, maintenant);
  return etat.resteMs > 0 ? { ...etat, marcheDepuis: maintenant } : etat;
}

/** US-162 CA-4 : correction du temps restant (appui long), chrono arrêté, dans les bornes de la période. */
export function corrigerTemps(etat: EtatArbitrage, regles: ReglesArbitrage, resteMs: number): EtatArbitrage {
  return { ...etat, marcheDepuis: null, resteMs: Math.min(regles.dureeMs, Math.max(0, Math.round(resteMs))) };
}

/** US-163 CA-2 : la période suivante, à temps plein, chrono arrêté. */
function periodeSuivante(etat: EtatArbitrage, regles: ReglesArbitrage): EtatArbitrage {
  return {
    ...etat,
    phase: 'combat',
    periode: etat.periode + 1,
    resteMs: regles.dureeMs,
    marcheDepuis: null,
    reposResteMs: 0,
    reposDepuis: null,
    sansToucheMs: 0,
    rappelFerme: false,
  };
}

/** US-163 CA-2 : fin d'une période qui n'est pas la dernière : le repos commence (et s'écoule), ou la suivante. */
function finDePeriode(etat: EtatArbitrage, regles: ReglesArbitrage, maintenant: number): EtatArbitrage {
  const arrete = { ...etat, marcheDepuis: null };
  if (regles.reposMs <= 0) return periodeSuivante(arrete, regles);
  return { ...arrete, phase: 'repos', reposResteMs: regles.reposMs, reposDepuis: maintenant };
}

/** Fin du match si un tireur a atteint les touches ; US-163 CA-3 : pause à 8 touches au sabre. */
function apresTouche(etat: EtatArbitrage, regles: ReglesArbitrage, maintenant: number): EtatArbitrage {
  const [a, b] = etat.scores;
  // US-166 CA-2 : dans la minute supplémentaire, la première touche gagne.
  if (etat.minuteSupplementaire && a !== b) {
    return { ...etat, phase: 'fin', fin: { vainqueur: a > b ? 0 : 1, mode: 'minute' } };
  }
  // US-167 CA-3 : une équipe atteint le score du relais : le relais suivant (le dernier va jusqu'aux touches du match).
  const relais = regles.relais?.liste[etat.relais];
  if (relais && a < regles.touches && b < regles.touches && Math.max(a, b) >= relais.jusqua) {
    return relaisSuivant(etat, regles);
  }
  if (a >= regles.touches || b >= regles.touches) {
    // Coup double à touches − 1 partout : égalité aux touches du match, départagée par la priorité (US-166).
    if (a === b) return { ...etat, phase: 'egalite' };
    return { ...etat, phase: 'fin', fin: { vainqueur: a > b ? 0 : 1, mode: 'touches' } };
  }
  const pause = regles.pauseA;
  if (pause !== null && !etat.pauseFaite && etat.periode === 1 && Math.max(a, b) >= pause) {
    return finDePeriode({ ...etat, pauseFaite: true }, regles, maintenant);
  }
  return etat;
}

/** US-162 CA-3 : +1 ou −1 pour un tireur (jamais sous 0, jamais au-delà des touches) ; « Halte ». */
export function marquer(
  etat: EtatArbitrage,
  regles: ReglesArbitrage,
  tireur: IndexTireur,
  delta: 1 | -1,
  maintenant: number,
): EtatArbitrage {
  if (etat.phase !== 'combat') return etat;
  const scores: [number, number] = [...etat.scores];
  scores[tireur] = Math.min(regles.touches, Math.max(0, scores[tireur] + delta));
  if (scores[tireur] === etat.scores[tireur]) return etat;
  const arrete = { ...arreter(etat, maintenant), scores };
  return delta > 0 ? apresTouche(remiseAZero(arrete), regles, maintenant) : arrete;
}

/**
 * US-164 : un carton à un tireur, chrono arrêté. Jaune, ou rouge s'il en a déjà un jaune (CA-2) ; un rouge donne une
 * touche à l'adversaire (qui peut finir le match) ; un noir exclut : le match s'arrête (CA-3).
 */
export function donnerCarton(
  etat: EtatArbitrage,
  regles: ReglesArbitrage,
  tireur: IndexTireur,
  carton: Carton,
  maintenant: number,
): EtatArbitrage {
  if (etat.phase !== 'combat') return etat;
  const recus = etat.cartons[tireur];
  const donne: Carton = carton === 'jaune' && recus.includes('jaune') ? 'rouge' : carton;
  const cartons: [Carton[], Carton[]] = [[...etat.cartons[0]], [...etat.cartons[1]]];
  cartons[tireur].push(donne);
  const arrete = { ...arreter(etat, maintenant), cartons };
  const adversaire: IndexTireur = tireur === 0 ? 1 : 0;
  if (donne === 'noir') return { ...arrete, phase: 'fin', fin: { vainqueur: adversaire, mode: 'exclusion' } };
  if (donne === 'jaune') return arrete;
  const scores: [number, number] = [...etat.scores];
  scores[adversaire] = Math.min(regles.touches, scores[adversaire] + 1);
  return apresTouche(remiseAZero({ ...arrete, scores }), regles, maintenant);
}

/** US-164 CA-4 : retirer un carton donné par erreur ; la touche qu'il avait donnée est retirée, l'exclusion levée. */
export function retirerCarton(etat: EtatArbitrage, tireur: IndexTireur, index: number): EtatArbitrage {
  const carton = etat.cartons[tireur][index];
  if (!carton) return etat;
  const cartons: [Carton[], Carton[]] = [[...etat.cartons[0]], [...etat.cartons[1]]];
  cartons[tireur].splice(index, 1);
  const adversaire: IndexTireur = tireur === 0 ? 1 : 0;
  const scores: [number, number] = [...etat.scores];
  if (carton === 'rouge') scores[adversaire] = Math.max(0, scores[adversaire] - 1);
  const rouvrir =
    (carton === 'noir' && etat.fin?.mode === 'exclusion') ||
    (carton === 'rouge' && etat.phase !== 'combat' && etat.phase !== 'repos');
  return rouvrir ? { ...etat, cartons, scores, phase: 'combat', fin: null } : { ...etat, cartons, scores };
}

/** US-162 CA-5 : coup double (épée) : une touche à chacun. */
export function coupDouble(etat: EtatArbitrage, regles: ReglesArbitrage, maintenant: number): EtatArbitrage {
  // US-166 cas limite : un coup double ne compte pas dans la minute supplémentaire.
  if (!regles.coupDouble || etat.phase !== 'combat' || etat.minuteSupplementaire) return etat;
  const [a, b] = etat.scores;
  const scores: [number, number] = [Math.min(regles.touches, a + 1), Math.min(regles.touches, b + 1)];
  return apresTouche(remiseAZero({ ...arreter(etat, maintenant), scores }), regles, maintenant);
}

/** Le temps de la dernière période est écoulé : victoire au temps, ou égalité. */
function finDuTemps(etat: EtatArbitrage): EtatArbitrage {
  const [a, b] = etat.scores;
  if (a === b) return { ...etat, phase: 'egalite' };
  return { ...etat, phase: 'fin', fin: { vainqueur: a > b ? 0 : 1, mode: 'temps' } };
}

/**
 * US-162 CA-4 et US-163 : fait avancer le temps jusqu'à `maintenant`. À 0, le chrono s'arrête ; le repos commence (ou
 * la période suivante), ou, à la dernière, le match se termine au temps. À la fin du repos, la période suivante.
 */
export function avancer(etat: EtatArbitrage, regles: ReglesArbitrage, maintenant: number): EtatArbitrage {
  if (etat.phase === 'repos') {
    if (etat.reposDepuis === null || reposRestant(etat, maintenant) > 0) return etat;
    return periodeSuivante(etat, regles);
  }
  if (etat.phase !== 'combat' || etat.marcheDepuis === null || tempsRestant(etat, maintenant) > 0) return etat;
  const arrete = { ...etat, resteMs: 0, marcheDepuis: null };
  // US-166 CA-3 : la minute supplémentaire finit sans touche : la priorité l'emporte.
  if (etat.minuteSupplementaire && etat.priorite !== null) {
    return { ...arrete, phase: 'fin', fin: { vainqueur: etat.priorite, mode: 'priorite' } };
  }
  // US-167 CA-3 et CA-4 : à 0, le relais suivant ; au dernier, la fin de la rencontre.
  if (regles.relais && etat.relais < regles.relais.liste.length - 1) return relaisSuivant(arrete, regles);
  if (etat.periode < regles.periodes) return finDePeriode(arrete, regles, maintenant);
  return finDuTemps(arrete);
}

/** US-167 CA-3 : le relais suivant : ses tireurs, chrono arrêté et à temps plein, le score cumulé conservé. */
function relaisSuivant(etat: EtatArbitrage, regles: ReglesArbitrage): EtatArbitrage {
  return {
    ...etat,
    historique: [...etat.historique, [...etat.scores]],
    relais: etat.relais + 1,
    resteMs: regles.dureeMs,
    marcheDepuis: null,
    sansToucheMs: 0,
    rappelFerme: false,
  };
}

/** US-167 CA-1 : l'équipe (tireur 0 ou 1) qui prend les premiers numéros (choisie, ou tirée au sort par l'appareil). */
export function choisirPremiere(etat: EtatArbitrage, equipe: IndexTireur): EtatArbitrage {
  if (etat.phase !== 'preparation' || !etat.equipes) return etat;
  // US-170 : un autre gagnant du tirage refait son choix ABAB / ABBA.
  const schema = etat.equipes.premiere === equipe ? etat.equipes.schema : null;
  return { ...etat, equipes: { ...etat.equipes, premiere: equipe, schema } };
}

/** US-167 CA-2 : monter (−1) ou descendre (+1) un titulaire dans l'ordre de son équipe. */
export function deplacerTitulaire(etat: EtatArbitrage, equipe: IndexTireur, rang: number, sens: -1 | 1): EtatArbitrage {
  if (etat.phase !== 'preparation' || !etat.equipes) return etat;
  const ordre = [...etat.equipes.ordres[equipe]];
  const cible = rang + sens;
  if (cible < 0 || cible >= ordre.length || rang < 0 || rang >= ordre.length) return etat;
  [ordre[rang], ordre[cible]] = [ordre[cible]!, ordre[rang]!];
  const ordres: [number[], number[]] = [...etat.equipes.ordres];
  ordres[equipe] = ordre;
  return { ...etat, equipes: { ...etat.equipes, ordres } };
}

/** US-167 CA-2 : la rencontre commence (ou reprend après un changement d'ordre), une fois l'alternance fixée. */
export function commencerRencontre(etat: EtatArbitrage): EtatArbitrage {
  return pretACommencer(etat) ? { ...etat, phase: 'combat' } : etat;
}

/** US-170 CA-1 et CA-3 : le tirage est fait et, à deux, l'équipe gagnante a choisi son ordre. */
export function pretACommencer(etat: EtatArbitrage): boolean {
  const equipes = etat.equipes;
  if (etat.phase !== 'preparation' || !equipes || equipes.premiere === null) return false;
  return equipes.ordres[0].length !== 2 || equipes.schema !== null;
}

/** US-170 CA-1 : l'équipe gagnante du tirage choisit ABAB ou ABBA (équipes de deux). */
export function choisirSchema(etat: EtatArbitrage, schema: SchemaRelais): EtatArbitrage {
  const equipes = etat.equipes;
  if (etat.phase !== 'preparation' || !equipes || equipes.premiere === null || equipes.ordres[0].length !== 2) {
    return etat;
  }
  return { ...etat, equipes: { ...equipes, schema } };
}

/** US-170 CA-5 : refaire le tirage, tant que la rencontre n'a pas commencé (aucune touche). */
export function refaireTirage(etat: EtatArbitrage): EtatArbitrage {
  if (etat.phase !== 'preparation' || !etat.equipes || etat.scores[0] + etat.scores[1] > 0) return etat;
  return { ...etat, equipes: { ...etat.equipes, premiere: null, schema: null } };
}

/** US-170 CA-2 : l'ordre ABBA de l'équipe gagnante (et CDCD pour l'autre) ; ABAB / CDDC est celui de la feuille. */
const ORDRE_ABBA: readonly (readonly [number, number])[] = [
  [1, 3],
  [2, 4],
  [2, 3],
  [1, 4],
];

/** US-170 CA-2 et CA-3 : les deux numéros qui tirent le relais `relais` (le premier pour l'équipe gagnante). */
export function paireDuRelais(
  etat: EtatArbitrage,
  regles: ReglesArbitrage,
  relais = etat.relais,
): readonly [number, number] | null {
  const r = regles.relais?.liste[relais];
  if (!r) return null;
  return regles.relais?.taille === 2 && etat.equipes?.schema === 'ABBA' ? ORDRE_ABBA[relais % 4]! : r.tireurs;
}

/** US-170 CA-4 : le repère d'un numéro : une lettre à deux (A, B / C, D), le numéro à trois (1 à 6). */
export const repereNumero = (taille: 2 | 3, numero: number): string =>
  taille === 2 ? ('ABCD'[numero - 1] ?? String(numero)) : String(numero);

/** US-167 cas limite : revenir à l'ordre des tireurs en cours de rencontre (chrono arrêté), le score conservé. */
export function modifierOrdre(etat: EtatArbitrage, maintenant: number): EtatArbitrage {
  if (etat.phase !== 'combat' || !etat.equipes) return etat;
  return { ...arreter(etat, maintenant), phase: 'preparation' };
}

/** US-167 CA-3 : qui tire un relais : pour chaque équipe (tireur 0 et 1), son numéro et l'indice du titulaire. */
export function tireursDuRelais(
  etat: EtatArbitrage,
  regles: ReglesArbitrage,
  relais = etat.relais,
): [{ numero: number; titulaire: number }, { numero: number; titulaire: number }] | null {
  const paire = paireDuRelais(etat, regles, relais);
  const equipes = etat.equipes;
  if (!paire || !equipes || equipes.premiere === null || !regles.relais) return null;
  const taille = regles.relais.taille;
  const [premiers, seconds] = paire;
  const place = (numero: number, equipe: IndexTireur) => ({
    numero,
    titulaire: equipes.ordres[equipe][numero <= taille ? numero - 1 : numero - taille - 1] ?? 0,
  });
  const premiere = equipes.premiere;
  const autre: IndexTireur = premiere === 0 ? 1 : 0;
  const pour: [{ numero: number; titulaire: number }, { numero: number; titulaire: number }] = [
    place(0, 0),
    place(0, 0),
  ];
  pour[premiere] = place(premiers, premiere);
  pour[autre] = place(seconds, autre);
  return pour;
}

/**
 * US-166 CA-1 et CA-2 : la priorité tirée au sort (`gagnant`, choisi au hasard par l'appareil) ; la minute
 * supplémentaire commence, chrono arrêté. Une égalité aux touches du match (coup double) repart à une touche du but.
 */
export function tirerPriorite(etat: EtatArbitrage, regles: ReglesArbitrage, gagnant: IndexTireur): EtatArbitrage {
  if (etat.phase !== 'egalite') return etat;
  const [a, b] = etat.scores;
  const scores: [number, number] = a >= regles.touches ? [a - 1, b - 1] : [a, b];
  return {
    ...etat,
    scores,
    phase: 'combat',
    fin: null,
    priorite: gagnant,
    minuteSupplementaire: true,
    resteMs: MINUTE_SUPPLEMENTAIRE_MS,
    marcheDepuis: null,
    sansToucheMs: 0,
    rappelFerme: false,
  };
}

/** US-166 cas limite : refaire le tirage, tant que la minute supplémentaire n'a pas commencé. */
export function annulerPriorite(etat: EtatArbitrage): EtatArbitrage {
  const intacte = etat.marcheDepuis === null && etat.resteMs === MINUTE_SUPPLEMENTAIRE_MS && etat.phase === 'combat';
  if (!etat.minuteSupplementaire || !intacte) return etat;
  return { ...etat, phase: 'egalite', priorite: null, minuteSupplementaire: false, resteMs: 0 };
}

/** US-166 : le tirage peut-il être refait ? */
export const prioriteModifiable = (etat: EtatArbitrage): boolean => annulerPriorite(etat) !== etat;

/** Vrai si le temps (d'une période ou du repos) vient d'arriver à 0 entre deux états : vibrer et sonner. */
export const tempsEcoule = (avant: EtatArbitrage, apres: EtatArbitrage): boolean =>
  apres !== avant &&
  ((avant.phase === 'combat' && avant.marcheDepuis !== null && avant.scores === apres.scores) ||
    (avant.phase === 'repos' && apres.phase === 'combat'));

/** US-163 CA-2 : suspendre ou relancer le repos. */
export function basculerRepos(etat: EtatArbitrage, maintenant: number): EtatArbitrage {
  if (etat.phase !== 'repos') return etat;
  if (etat.reposDepuis !== null) return { ...etat, reposResteMs: reposRestant(etat, maintenant), reposDepuis: null };
  return { ...etat, reposDepuis: maintenant };
}

/** US-163 CA-2 : passer le repos. */
export const passerRepos = (etat: EtatArbitrage, regles: ReglesArbitrage): EtatArbitrage =>
  etat.phase === 'repos' ? periodeSuivante(etat, regles) : etat;

/** US-163 cas limite : revenir à la période précédente (erreur de l'arbitre), temps à corriger, chrono arrêté. */
export function periodePrecedente(etat: EtatArbitrage): EtatArbitrage {
  if (etat.periode <= 1 || (etat.phase !== 'combat' && etat.phase !== 'repos')) return etat;
  return {
    ...etat,
    phase: 'combat',
    periode: etat.periode - 1,
    resteMs: 0,
    marcheDepuis: null,
    reposResteMs: 0,
    reposDepuis: null,
  };
}

/** US-162 CA-6 : « Reprendre » : retour au combat pour corriger avant l'envoi (une touche de moins au vainqueur s'il avait les touches). */
export function reprendre(etat: EtatArbitrage, regles: ReglesArbitrage): EtatArbitrage {
  if (etat.phase === 'combat' || etat.phase === 'repos') return etat;
  const scores: [number, number] = [...etat.scores];
  if (etat.fin?.mode === 'touches') scores[etat.fin.vainqueur] = Math.max(0, scores[etat.fin.vainqueur] - 1);
  else if (etat.phase === 'egalite' && scores[0] === regles.touches) {
    scores[0] -= 1;
    scores[1] -= 1;
  }
  return { ...etat, scores, phase: 'combat', fin: null, marcheDepuis: null };
}

/** US-162 CA-6 : le score à envoyer à la table (forme de la saisie existante), ou null tant que le match n'est pas fini. */
export function scoreAEnvoyer(
  etat: EtatArbitrage,
  regles: ReglesArbitrage,
): { touchesA: number; touchesB: number; auTemps: boolean; priorite: IndexTireur | null } | null {
  if (etat.phase !== 'fin' || !etat.fin || etat.fin.mode === 'exclusion') return null;
  const [touchesA, touchesB] = etat.scores;
  // US-166 CA-3 : à égalité, la victoire par priorité (US-108) désigne le vainqueur.
  const priorite = etat.fin.mode === 'priorite' ? etat.fin.vainqueur : null;
  return { touchesA, touchesB, auTemps: Math.max(touchesA, touchesB) < regles.touches, priorite };
}
