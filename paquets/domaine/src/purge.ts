// Purge à un an (US-201 CA-1, ADR-0014) : fonctions pures. Une manifestation, une compétition seule ou une épreuve sans
// compétition connue est effacée, avec tout son contenu, un an après sa date. Le serveur purge (US-201), le PC purge
// ses copies (US-202) et l'accueil annonce la purge 30 jours avant (US-203) avec la même règle.

/** Fuseau des dates des compétitions : celui du club. */
export const FUSEAU_PURGE = 'Europe/Paris';

/** US-203 : la purge s'annonce 30 jours avant. */
export const PREAVIS_PURGE_JOURS = 30;

const MOTIF_JOUR = /^(\d{4})-(\d{2})-(\d{2})$/;

let formatJour: Intl.DateTimeFormat | null = null;

/** Jour calendaire (AAAA-MM-JJ) d'un instant, à l'heure de Paris (formateur créé une fois : il est coûteux). */
export function jourDeInstant(instant: number): string {
  formatJour ??= new Intl.DateTimeFormat('fr-CA', {
    timeZone: FUSEAU_PURGE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatJour.format(instant);
}

function decaler(jour: string, annees: number, jours: number): string {
  const [, a, m, j] = MOTIF_JOUR.exec(jour) ?? [];
  const date = new Date(Date.UTC(Number(a) + annees, Number(m) - 1, Number(j) + jours));
  return date.toISOString().slice(0, 10);
}

/** CA-1 : date de purge d'une date (un an plus tard, jour pour jour ; le 29 février donne le 1er mars). */
export function datePurge(jour: string): string {
  return decaler(jour, 1, 0);
}

export interface ManifestationPurgeable {
  id: string;
  nom: string;
  fin: string;
}

export interface CompetitionPurgeable {
  id: string;
  nom: string;
  manifestationId: string | null;
  modifieeLe: number;
}

export interface EpreuvePurgeable {
  id: string;
  nom: string;
  date: string | null;
  rattachement: { competitionId: string } | null;
  modifieeLe: number;
}

interface ElementCommun {
  id: string;
  nom: string;
  /** Date de référence : fin de la manifestation, dernière épreuve, ou dernière modification. */
  date: string;
  datePurge: string;
  /** Épreuves effacées avec l'élément (l'épreuve elle-même pour une épreuve seule). */
  epreuves: string[];
}

export type ElementPurge =
  | (ElementCommun & { sorte: 'manifestation'; competitions: string[] })
  | (ElementCommun & { sorte: 'competition' })
  | (ElementCommun & { sorte: 'epreuve' });

export interface DonneesPurge {
  manifestations: readonly ManifestationPurgeable[];
  competitions: readonly CompetitionPurgeable[];
  epreuves: readonly EpreuvePurgeable[];
}

const plusRecent = (jours: readonly string[]) => jours.reduce((a, b) => (b > a ? b : a));

const dateEpreuve = (epreuve: EpreuvePurgeable) =>
  epreuve.date && MOTIF_JOUR.test(epreuve.date) ? epreuve.date : jourDeInstant(epreuve.modifieeLe);

/**
 * CA-1 et CA-2 : éléments dont la date de purge est atteinte le jour `aujourdhui`, ou le sera dans `preavis` jours
 * (US-203). Triés par date de purge. Une épreuve suit sa manifestation, ou sa compétition seule ; une épreuve dont la
 * compétition est inconnue se purge seule, à sa date.
 */
export function elementsAPurger(donnees: DonneesPurge, aujourdhui: string, preavis = 0): ElementPurge[] {
  const limite = decaler(aujourdhui, 0, preavis);
  const manifestations = new Map(donnees.manifestations.map((m) => [m.id, m]));
  const competitions = new Map(donnees.competitions.map((c) => [c.id, c]));
  const parCompetition = new Map<string, EpreuvePurgeable[]>();
  const seules: EpreuvePurgeable[] = [];
  for (const epreuve of donnees.epreuves) {
    const competitionId = epreuve.rattachement?.competitionId;
    if (competitionId && competitions.has(competitionId)) {
      const liste = parCompetition.get(competitionId);
      if (liste) liste.push(epreuve);
      else parCompetition.set(competitionId, [epreuve]);
    } else seules.push(epreuve);
  }

  const elements: ElementPurge[] = [];
  const competitionsDe = new Map<string, CompetitionPurgeable[]>();
  for (const competition of donnees.competitions) {
    const manifestationId = competition.manifestationId;
    if (manifestationId && manifestations.has(manifestationId)) {
      const liste = competitionsDe.get(manifestationId);
      if (liste) liste.push(competition);
      else competitionsDe.set(manifestationId, [competition]);
      continue;
    }
    const epreuves = parCompetition.get(competition.id) ?? [];
    const date = plusRecent([
      ...epreuves.map(dateEpreuve),
      ...(epreuves.length === 0 ? [jourDeInstant(competition.modifieeLe)] : []),
    ]);
    elements.push({
      sorte: 'competition',
      id: competition.id,
      nom: competition.nom,
      date,
      datePurge: datePurge(date),
      epreuves: epreuves.map(({ id }) => id),
    });
  }
  for (const manifestation of donnees.manifestations) {
    const siennes = competitionsDe.get(manifestation.id) ?? [];
    elements.push({
      sorte: 'manifestation',
      id: manifestation.id,
      nom: manifestation.nom,
      date: manifestation.fin,
      datePurge: datePurge(manifestation.fin),
      competitions: siennes.map(({ id }) => id),
      epreuves: siennes.flatMap(({ id }) => (parCompetition.get(id) ?? []).map((e) => e.id)),
    });
  }
  for (const epreuve of seules) {
    const date = dateEpreuve(epreuve);
    elements.push({
      sorte: 'epreuve',
      id: epreuve.id,
      nom: epreuve.nom,
      date,
      datePurge: datePurge(date),
      epreuves: [epreuve.id],
    });
  }
  return elements
    .filter((element) => element.datePurge <= limite)
    .sort((a, b) => a.datePurge.localeCompare(b.datePurge) || a.id.localeCompare(b.id));
}

/** US-202 : copies locales d'épreuves à effacer ce jour, d'après ce que le PC connaît. */
export function epreuvesAPurger(donnees: DonneesPurge, aujourdhui: string): string[] {
  return elementsAPurger(donnees, aujourdhui).flatMap(({ epreuves }) => epreuves);
}

/** US-204 CA-2 : un compte désactivé est supprimé un an après sa désactivation ; un compte actif jamais. */
export function comptesAPurger<T extends { actif: boolean; desactiveLe: number | null }>(
  comptes: readonly T[],
  maintenant: number,
): T[] {
  const aujourdhui = jourDeInstant(maintenant);
  return comptes.filter(
    ({ actif, desactiveLe }) => !actif && desactiveLe !== null && datePurge(jourDeInstant(desactiveLe)) <= aujourdhui,
  );
}
