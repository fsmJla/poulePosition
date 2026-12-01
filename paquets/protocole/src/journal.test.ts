import { describe, expect, it } from 'vitest';
import { lireEvenement, VERSION_JOURNAL, type Migrations } from './journal';

const donnees = (champs: Record<string, unknown> = {}) => ({
  nom: 'Orpi',
  arme: 'sabre',
  typeEpreuve: 'individuelle',
  categorie: 'M13',
  sexe: null,
  date: '2027-03-14',
  horaires: { appel: '08:30', scratch: null, debutPoules: '09:30' },
  lieu: null,
  commentaire: null,
  rattachement: { competitionId: 'e1' },
  ...champs,
});

const brut = (champs: Record<string, unknown> = {}) => ({
  epreuveId: 'c1',
  clubId: 'pessac',
  seq: 1,
  version: VERSION_JOURNAL,
  date: 1_800_000_000_000,
  auteur: 'orga@club.fr',
  source: 'clavier',
  type: 'EpreuveCreee',
  donnees: donnees(),
  ...champs,
});
describe('format du journal (docs/protocole.md)', () => {
  it('US-021 CA-5 : lit un événement de la version courante tel quel', () => {
    expect(lireEvenement(brut())).toEqual(brut());
  });

  it('US-021 CA-5 : migre à la lecture un événement d’une version antérieure, sans modifier l’original', () => {
    // Version 0 fictive, où le nom s'appelait `intitule` : seul le mécanisme est testé.
    const migrations: Migrations = {
      0: (ancien) => {
        const { intitule, ...reste } = ancien.donnees as { intitule: string };
        return { ...ancien, version: 1, donnees: { ...reste, nom: intitule } };
      },
    };
    const { nom, ...autres } = donnees();
    const ancien = brut({ version: 0, donnees: { ...autres, intitule: nom } });
    const copie = structuredClone(ancien);
    expect(lireEvenement(ancien, migrations)).toEqual(brut());
    expect(ancien).toEqual(copie);
  });

  it('US-021 CA-5 : refuse une version sans migration ou venant du futur', () => {
    expect(lireEvenement(brut({ version: 0 }))).toBeNull();
    expect(lireEvenement(brut({ version: VERSION_JOURNAL + 1 }))).toBeNull();
    expect(lireEvenement(brut({ version: 1.5 }))).toBeNull();
  });

  it('refuse une enveloppe incomplète ou mal typée', () => {
    expect(lireEvenement(null)).toBeNull();
    expect(lireEvenement([])).toBeNull();
    expect(lireEvenement('texte')).toBeNull();
    for (const champ of ['epreuveId', 'clubId', 'auteur']) {
      expect(lireEvenement(brut({ [champ]: '' }))).toBeNull();
      expect(lireEvenement(brut({ [champ]: 3 }))).toBeNull();
    }
    expect(lireEvenement(brut({ seq: 0 }))).toBeNull();
    expect(lireEvenement(brut({ seq: 1.5 }))).toBeNull();
    expect(lireEvenement(brut({ date: 'hier' }))).toBeNull();
    expect(lireEvenement(brut({ source: 'smartphone' }))).toBeNull();
    expect(lireEvenement(brut({ type: 'Inconnu' }))).toBeNull();
    expect(lireEvenement(brut({ donnees: donnees({ nom: 3 }) }))).toBeNull();
    expect(lireEvenement(brut({ donnees: null }))).toBeNull();
    expect(lireEvenement(brut({ enTrop: true }))).toBeNull();
  });

  it('US-025 CA-1 : lit une épreuve complète, rattachée à une compétition', () => {
    const complete = donnees({
      sexe: 'dames',
      horaires: { appel: '08:30', scratch: '09:00', debutPoules: '09:30' },
      lieu: 'Salle Bellegrave',
      commentaire: 'Buvette',
      rattachement: { competitionId: 'e1' },
    });
    expect(lireEvenement(brut({ donnees: complete }))).toEqual(brut({ donnees: complete }));
  });

  it('US-045 CA-1 : refuse une épreuve sans compétition, ou avec l’ancien rattachement à une manifestation', () => {
    for (const rattachement of [
      null,
      { competitionId: '' },
      { competitionId: null },
      { manifestationId: 'm1', competitionId: 'e1' },
      { manifestationId: 'm1' },
    ]) {
      expect(lireEvenement(brut({ donnees: donnees({ rattachement }) }))).toBeNull();
    }
  });

  it('US-025 CA-1 : refuse des données d’épreuve incomplètes ou mal typées', () => {
    const sansArme: Record<string, unknown> = donnees();
    delete sansArme.arme;
    expect(lireEvenement(brut({ donnees: sansArme }))).toBeNull();
    expect(lireEvenement(brut({ donnees: donnees({ enTrop: 1 }) }))).toBeNull();
    for (const champ of ['arme', 'typeEpreuve']) {
      expect(lireEvenement(brut({ donnees: donnees({ [champ]: null }) }))).toBeNull();
    }
    for (const champ of ['categorie', 'sexe', 'date', 'lieu', 'commentaire']) {
      expect(lireEvenement(brut({ donnees: donnees({ [champ]: 3 }) }))).toBeNull();
    }
    expect(lireEvenement(brut({ donnees: donnees({ horaires: null }) }))).toBeNull();
    expect(lireEvenement(brut({ donnees: donnees({ horaires: { appel: null } }) }))).toBeNull();
    const horaireNumerique = { appel: 830, scratch: null, debutPoules: null };
    expect(lireEvenement(brut({ donnees: donnees({ horaires: horaireNumerique }) }))).toBeNull();
    const competitionNumerique = { competitionId: 2 };
    expect(lireEvenement(brut({ donnees: donnees({ rattachement: competitionNumerique }) }))).toBeNull();
  });
});

describe('événement EpreuveModifiee (US-027)', () => {
  const modifiee = (donneesModifiees: Record<string, unknown>) =>
    brut({ seq: 2, type: 'EpreuveModifiee', donnees: donneesModifiees });

  it('CA-1 : lit une EpreuveModifiee qui ne porte que les champs changés', () => {
    for (const champs of [
      { nom: 'Autre' },
      { lieu: null, commentaire: 'Buvette' },
      { horaires: { appel: '08:00', scratch: null, debutPoules: null } },
      { rattachement: { competitionId: 'e2' }, date: '2027-03-14' },
    ]) {
      expect(lireEvenement(modifiee(champs))).toEqual(modifiee(champs));
    }
  });

  it('CA-1 : refuse une modification vide, avec un champ inconnu ou mal typé', () => {
    expect(lireEvenement(modifiee({}))).toBeNull();
    expect(lireEvenement(modifiee({ inconnu: 'x' }))).toBeNull();
    expect(lireEvenement(modifiee({ nom: 3 }))).toBeNull();
    expect(lireEvenement(modifiee({ lieu: undefined }))).toBeNull();
    expect(lireEvenement(modifiee({ horaires: { appel: '08:00' } }))).toBeNull();
    expect(lireEvenement(modifiee({ rattachement: { competitionId: 1 } }))).toBeNull();
    expect(lireEvenement(modifiee({ rattachement: null }))).toBeNull();
    expect(lireEvenement(brut({ type: 'EpreuveModifiee', donnees: [] }))).toBeNull();
    expect(lireEvenement(brut({ type: 'Inconnu' }))).toBeNull();
  });
});

describe('événement FormuleModifiee (US-028)', () => {
  const formule = (donneesFormule: Record<string, unknown>) =>
    brut({ seq: 2, type: 'FormuleModifiee', donnees: donneesFormule });

  it('CA-2 : lit une FormuleModifiee qui ne porte que les réglages changés', () => {
    for (const champs of [
      { touchesPoules: 4 },
      { touchesTableau: 10 },
      { matchTroisieme: true },
      { touchesPoules: 8, touchesTableau: 15, matchTroisieme: false },
    ]) {
      expect(lireEvenement(formule(champs))).toEqual(formule(champs));
    }
  });

  it('CA-2 : refuse une formule vide, avec un réglage inconnu (touches de relais comprises) ou mal typé', () => {
    expect(lireEvenement(formule({}))).toBeNull();
    expect(lireEvenement(formule({ touchesRelais: 20 }))).toBeNull();
    expect(lireEvenement(formule({ inconnu: 1 }))).toBeNull();
    expect(lireEvenement(formule({ touchesPoules: '5' }))).toBeNull();
    expect(lireEvenement(formule({ touchesTableau: 1.5 }))).toBeNull();
    expect(lireEvenement(formule({ matchTroisieme: 'oui' }))).toBeNull();
    expect(lireEvenement(formule({ touchesPoules: undefined }))).toBeNull();
    expect(lireEvenement(brut({ type: 'FormuleModifiee', donnees: [] }))).toBeNull();
  });

  it('US-185 CA-1 et CA-3 : lit les places tirées et les touches de classement ; refuse une forme fausse', () => {
    for (const champs of [
      { placesTirees: 8 },
      { placesTirees: 'toutes' },
      { touchesClassement: null },
      { touchesClassement: 10 },
    ]) {
      expect(lireEvenement(formule(champs))).toEqual(formule(champs));
    }
    expect(lireEvenement(formule({ placesTirees: 'tout' }))).toBeNull();
    expect(lireEvenement(formule({ placesTirees: 2.5 }))).toBeNull();
    expect(lireEvenement(formule({ touchesClassement: '10' }))).toBeNull();
    // US-189 CA-1 : la consolante, un booléen.
    expect(lireEvenement(formule({ consolante: true }))).toEqual(formule({ consolante: true }));
    expect(lireEvenement(formule({ consolante: 'oui' }))).toBeNull();
  });

  it('US-161 CA-2 : lit les temps de match (périodes null : suivent les touches) ; refuse un temps mal formé', () => {
    const temps = { poules: 2, periode: 3, periodes: null, repos: 1, relais: 3 };
    expect(lireEvenement(formule({ temps }))).toEqual(formule({ temps }));
    expect(lireEvenement(formule({ temps: { ...temps, periodes: 2 } }))).not.toBeNull();
    expect(lireEvenement(formule({ temps: { ...temps, poules: null } }))).toBeNull();
    expect(lireEvenement(formule({ temps: { ...temps, repos: '1' } }))).toBeNull();
    expect(lireEvenement(formule({ temps: { poules: 3 } }))).toBeNull();
    expect(lireEvenement(formule({ temps: 3 }))).toBeNull();
  });
});

describe('événement PiloteChange (US-029)', () => {
  const pilote = (donneesPilote: Record<string, unknown>) =>
    brut({ seq: 2, type: 'PiloteChange', donnees: donneesPilote });

  it('CA-1 : lit un PiloteChange avec l’ancien et le nouvel appareil', () => {
    const champs = { ancienAppareil: 'a1', nouvelAppareil: 'a2' };
    expect(lireEvenement(pilote(champs))).toEqual(pilote(champs));
  });

  it('CA-1 : refuse un PiloteChange incomplet, avec un champ en trop ou mal typé', () => {
    expect(lireEvenement(pilote({}))).toBeNull();
    expect(lireEvenement(pilote({ ancienAppareil: 'a1' }))).toBeNull();
    expect(lireEvenement(pilote({ ancienAppareil: 'a1', nouvelAppareil: 2 }))).toBeNull();
    expect(lireEvenement(pilote({ ancienAppareil: 'a1', nouvelAppareil: 'a2', auteur: 'x' }))).toBeNull();
    expect(lireEvenement(brut({ type: 'PiloteChange', donnees: [] }))).toBeNull();
  });
});

describe('événement ParametresModifies (US-032)', () => {
  const parametres = (donneesParametres: Record<string, unknown>) =>
    brut({ seq: 2, type: 'ParametresModifies', donnees: donneesParametres });

  it('CA-2 : lit un ParametresModifies qui ne porte que les réglages changés', () => {
    for (const champs of [
      { prenomInitiale: true },
      { tireurSaisitPoule: false, tireurSaisitTableau: false },
      { correctionScore: 'personne' },
      // US-183 : la couleur de l'épreuve, ou le retour à la couleur automatique.
      { couleur: 5 },
      { couleur: null },
      {
        arbitreSaisitScores: true,
        arbitreDeplace: false,
        tireurSaisitPoule: true,
        tireurSaisitTableau: true,
        correctionScore: 'arbitre',
        prenomInitiale: false,
      },
    ]) {
      expect(lireEvenement(parametres(champs))).toEqual(parametres(champs));
    }
  });

  it('CA-2 : refuse des paramètres vides, inconnus ou mal typés', () => {
    expect(lireEvenement(parametres({}))).toBeNull();
    expect(lireEvenement(parametres({ touchesPoules: 4 }))).toBeNull();
    expect(lireEvenement(parametres({ prenomInitiale: 'oui' }))).toBeNull();
    expect(lireEvenement(parametres({ arbitreDeplace: null }))).toBeNull();
    expect(lireEvenement(parametres({ correctionScore: 2 }))).toBeNull();
    expect(lireEvenement(parametres({ couleur: 'rouge' }))).toBeNull();
    expect(lireEvenement(parametres({ couleur: 1.5 }))).toBeNull();
    expect(lireEvenement(parametres({ prenomInitiale: undefined }))).toBeNull();
    expect(lireEvenement(brut({ type: 'ParametresModifies', donnees: [] }))).toBeNull();
  });
});

describe('événement PublicationModifiee (US-031)', () => {
  const publication = (donneesPublication: unknown) =>
    brut({ seq: 2, type: 'PublicationModifiee', donnees: donneesPublication });

  it('CA-2 et CA-4 : lit la publication et la dépublication', () => {
    for (const publiee of [true, false]) {
      expect(lireEvenement(publication({ publiee }))).toEqual(publication({ publiee }));
    }
  });

  it('refuse une publication vide, en trop, mal typée ou qui n’est pas un objet', () => {
    for (const mauvaise of [{}, { publiee: 'oui' }, { publiee: null }, { publiee: true, nom: 'x' }, [], null]) {
      expect(lireEvenement(publication(mauvaise))).toBeNull();
    }
  });
});

describe('vocabulaire du journal (US-044, ADR-0021)', () => {
  it('US-044 CA-3 : le journal d’une épreuve porte epreuveId et les événements EpreuveCreee et EpreuveModifiee', () => {
    expect(lireEvenement(brut())).toMatchObject({ type: 'EpreuveCreee', epreuveId: 'c1' });
    expect(lireEvenement(brut({ type: 'EpreuveModifiee', donnees: { nom: 'Autre nom' } }))).toMatchObject({
      type: 'EpreuveModifiee',
    });
  });

  it('US-044 CA-3 : les anciens noms (CompetitionCreee, CompetitionModifiee, competitionId) sont refusés', () => {
    expect(lireEvenement(brut({ type: 'CompetitionCreee' }))).toBeNull();
    expect(lireEvenement(brut({ type: 'CompetitionModifiee', donnees: { nom: 'Autre nom' } }))).toBeNull();
    const { epreuveId, ...sansIdentifiant } = brut();
    expect(epreuveId).toBe('c1');
    expect(lireEvenement({ ...sansIdentifiant, competitionId: 'c1' })).toBeNull();
  });
});

describe('événements EpreuveArchivee et EpreuveDesarchivee (US-033)', () => {
  const archivage = (type: string, donneesArchivage: unknown) => brut({ seq: 2, type, donnees: donneesArchivage });

  it('CA-1 et CA-3 : lit l’archivage et le désarchivage, sans donnée', () => {
    for (const type of ['EpreuveArchivee', 'EpreuveDesarchivee']) {
      expect(lireEvenement(archivage(type, {}))).toEqual(archivage(type, {}));
    }
  });

  it('refuse un archivage qui porte des données ou dont les données ne sont pas un objet', () => {
    for (const type of ['EpreuveArchivee', 'EpreuveDesarchivee']) {
      for (const donneesInvalides of [{ archivee: true }, null, [], 'x']) {
        expect(lireEvenement(archivage(type, donneesInvalides))).toBeNull();
      }
    }
  });
});

describe('événements d’inscription (US-081)', () => {
  const lit = (type: string, donnees: unknown) => lireEvenement(brut({ seq: 2, type, donnees })) !== null;

  it('CA-1 : TireurInscrit porte nom, prénom et club ; classement et licence facultatifs, jamais null', () => {
    expect(lit('TireurInscrit', { tireurId: 't1', nom: 'DUBOIS', prenom: 'Chloé', club: '' })).toBe(true);
    expect(
      lit('TireurInscrit', {
        tireurId: 't1',
        nom: 'DUBOIS',
        prenom: 'Chloé',
        club: 'Pessac',
        classement: 5,
        licence: '1',
      }),
    ).toBe(true);
    expect(lit('TireurInscrit', { tireurId: 't1', nom: 'DUBOIS', prenom: 'Chloé' })).toBe(false);
    expect(lit('TireurInscrit', { tireurId: 't1', nom: 'D', prenom: 'C', club: 'P', classement: null })).toBe(false);
    expect(lit('TireurInscrit', { tireurId: 't1', nom: 'D', prenom: 'C', club: 'P', classement: '5' })).toBe(false);
    expect(lit('TireurInscrit', { tireurId: 't1', nom: 'D', prenom: 'C', club: 'P', sexe: 'F' })).toBe(false);
    expect(lit('TireurInscrit', { nom: 'D', prenom: 'C', club: 'P' })).toBe(false);
  });

  it('CA-2 et CA-3 : TireurModifie porte au moins un champ (null efface) ; TireurRetire seulement le tireur', () => {
    expect(lit('TireurModifie', { tireurId: 't1', classement: null, licence: null })).toBe(true);
    expect(lit('TireurModifie', { tireurId: 't1' })).toBe(false);
    expect(lit('TireurModifie', { tireurId: 't1', nom: null })).toBe(false);
    expect(lit('TireurRetire', { tireurId: 't1' })).toBe(true);
    expect(lit('TireurRetire', { tireurId: 't1', nom: 'X' })).toBe(false);
  });

  it('US-096 CA-2 : JetonQrDefini porte le rôle et l’empreinte, jamais le jeton', () => {
    expect(lit('JetonQrDefini', { role: 'arbitre', empreinte: 'a'.repeat(64) })).toBe(true);
    expect(lit('JetonQrDefini', { role: 'arbitre' })).toBe(false);
    expect(lit('JetonQrDefini', { role: 'arbitre', empreinte: 'a'.repeat(64), jeton: 'secret' })).toBe(false);
    expect(lit('JetonQrDefini', { role: 1, empreinte: 'a'.repeat(64) })).toBe(false);
  });

  it('CA-4 : PresenceModifiee porte la présence et, facultative, l’heure', () => {
    expect(lit('PresenceModifiee', { tireurId: 't1', present: true, heure: '08:41' })).toBe(true);
    expect(lit('PresenceModifiee', { tireurId: 't1', present: false })).toBe(true);
    expect(lit('PresenceModifiee', { tireurId: 't1', present: 'oui' })).toBe(false);
    expect(lit('PresenceModifiee', { tireurId: 't1', present: true, autre: 1 })).toBe(false);
  });
});

describe('US-085 : forme des événements des poules', () => {
  const lit = (type: string, donnees: unknown) =>
    lireEvenement({
      epreuveId: 'e1',
      clubId: 'c1',
      seq: 2,
      version: 1,
      date: 1,
      auteur: 'a@b.fr',
      source: 'clavier',
      type,
      donnees,
    }) !== null;
  it('CA-1 et CA-2 : PoulesComposees porte les poules, PoulesLancees rien', () => {
    expect(lit('PoulesComposees', { poules: [{ numero: 1, piste: 2, tireurIds: ['a', 'b'] }] })).toBe(true);
    expect(lit('PoulesComposees', { poules: [{ numero: 1, piste: '2', tireurIds: [] }] })).toBe(false);
    expect(lit('PoulesComposees', { poules: [{ numero: 1, piste: 2, tireurIds: [1] }] })).toBe(false);
    expect(lit('PoulesComposees', { poules: [{ numero: 1, piste: 2, tireurIds: [], autre: 1 }] })).toBe(false);
    expect(lit('PoulesComposees', { poules: [null] })).toBe(false);
    expect(lit('PoulesComposees', { poules: 'x' })).toBe(false);
    expect(lit('PoulesComposees', [])).toBe(false);
    expect(lit('PoulesLancees', {})).toBe(true);
    expect(lit('PoulesLancees', { x: 1 })).toBe(false);
  });
  it('CA-3 : ScorePouleSaisi porte la poule, les tireurs, les touches et, facultatif, auTemps', () => {
    const score = { poule: 1, tireurA: 'a', tireurB: 'b', touchesA: 5, touchesB: 3 };
    expect(lit('ScorePouleSaisi', score)).toBe(true);
    expect(lit('ScorePouleSaisi', { ...score, auTemps: true })).toBe(true);
    expect(lit('ScorePouleSaisi', { ...score, auTemps: 'oui' })).toBe(false);
    expect(lit('ScorePouleSaisi', { ...score, touchesA: '5' })).toBe(false);
    expect(lit('ScorePouleSaisi', { ...score, autre: 1 })).toBe(false);
  });
  it('CA-4 : TireurRetireDesPoules porte le motif ; RetraitDesPoulesAnnule seulement le tireur', () => {
    expect(lit('TireurRetireDesPoules', { tireurId: 'a', motif: 'abandon' })).toBe(true);
    expect(lit('TireurRetireDesPoules', { tireurId: 'a' })).toBe(false);
    expect(lit('RetraitDesPoulesAnnule', { tireurId: 'a' })).toBe(true);
    expect(lit('RetraitDesPoulesAnnule', { tireurId: 'a', motif: 'abandon' })).toBe(false);
  });
});

describe('US-108 : forme des événements du tableau', () => {
  const lit = (type: string, donnees: unknown) =>
    lireEvenement({
      epreuveId: 'e1',
      clubId: 'c1',
      seq: 2,
      version: 1,
      date: 1,
      auteur: 'a@b.fr',
      source: 'clavier',
      type,
      donnees,
    }) !== null;
  it('CA-2 : TableauCree porte l’ordre des qualifiés', () => {
    expect(lit('TableauCree', { qualifies: ['a', 'b'] })).toBe(true);
    expect(lit('TableauCree', { qualifies: [1] })).toBe(false);
    expect(lit('TableauCree', { qualifies: 'a' })).toBe(false);
    expect(lit('TableauCree', { qualifies: [], autre: 1 })).toBe(false);
    expect(lit('TableauCree', [])).toBe(false);
  });
  it('CA-5 : MatchTableauAppele porte le match et la piste, ou null', () => {
    expect(lit('MatchTableauAppele', { match: '16-5', piste: 3 })).toBe(true);
    expect(lit('MatchTableauAppele', { match: '16-5', piste: null })).toBe(true);
    expect(lit('MatchTableauAppele', { match: '16-5', piste: '3' })).toBe(false);
    expect(lit('MatchTableauAppele', { match: 5, piste: 3 })).toBe(false);
  });
  it('CA-6 : ScoreTableauSaisi porte le match, les tireurs, les touches et, facultatifs, la priorité et la saisie', () => {
    const score = { match: '16-5', tireurA: 'a', tireurB: 'b', touchesA: 15, touchesB: 11 };
    expect(lit('ScoreTableauSaisi', score)).toBe(true);
    expect(lit('ScoreTableauSaisi', { ...score, parPriorite: 'a' })).toBe(true);
    expect(lit('ScoreTableauSaisi', { ...score, saisie: { id: 's1', par: 'arbitre' } })).toBe(true);
    expect(lit('ScoreTableauSaisi', { ...score, saisie: { id: '', par: 'arbitre' } })).toBe(false);
    expect(lit('ScoreTableauSaisi', { ...score, parPriorite: 1 })).toBe(false);
    expect(lit('ScoreTableauSaisi', { ...score, touchesA: '15' })).toBe(false);
    expect(lit('ScoreTableauSaisi', { ...score, autre: 1 })).toBe(false);
  });
  it('CA-8 et CA-11 : retrait, annulation et fin de l’épreuve', () => {
    expect(lit('TireurRetireDuTableau', { match: '16-5', tireurId: 'a', motif: 'abandon' })).toBe(true);
    expect(lit('TireurRetireDuTableau', { match: '16-5', tireurId: 'a' })).toBe(false);
    expect(lit('RetraitDuTableauAnnule', { match: '16-5' })).toBe(true);
    expect(lit('RetraitDuTableauAnnule', { match: '16-5', tireurId: 'a' })).toBe(false);
    expect(lit('EpreuveTerminee', {})).toBe(true);
    expect(lit('EpreuveTerminee', { x: 1 })).toBe(false);
  });
  it('US-158 CA-1 et CA-5 : création du tableau et fin de l’épreuve anticipées', () => {
    expect(lit('TableauCree', { qualifies: ['a', 'b'], anticipe: true })).toBe(true);
    expect(lit('TableauCree', { qualifies: ['a', 'b'], anticipe: false })).toBe(false);
    expect(lit('TableauCree', { qualifies: ['a', 'b'], anticipe: 'oui' })).toBe(false);
    expect(lit('EpreuveTerminee', { anticipe: true })).toBe(true);
    expect(lit('EpreuveTerminee', { anticipe: 1 })).toBe(false);
    expect(lit('EpreuveTerminee', { anticipe: true, x: 1 })).toBe(false);
  });
});

describe('événements des équipes (US-145)', () => {
  const lire = (type: string, d: unknown) => lireEvenement(brut({ type, donnees: d }));
  const equipe = { equipeId: 'q1', nom: 'Pessac 1', titulaires: ['a', 'b', 'c'], remplacant: null, tirage: 0.42 };

  it('CA-1 : lit les quatre événements bien formés', () => {
    expect(lire('EquipeCreee', equipe)).not.toBeNull();
    expect(lire('EquipeCreee', { ...equipe, remplacant: 'd' })).not.toBeNull();
    expect(lire('EquipeModifiee', { equipeId: 'q1', nom: 'Pessac 2' })).not.toBeNull();
    expect(lire('EquipeModifiee', { equipeId: 'q1', titulaires: ['a', 'b', 'd'], remplacant: null })).not.toBeNull();
    expect(lire('EquipeSupprimee', { equipeId: 'q1' })).not.toBeNull();
    expect(lire('RangsEquipesModifies', { ordre: ['q1', 'q2'] })).not.toBeNull();
    expect(lire('RangsEquipesModifies', { ordre: null })).not.toBeNull();
  });

  it('refuse les données mal formées', () => {
    for (const [type, d] of [
      ['EquipeCreee', { ...equipe, tirage: 'x' }],
      ['EquipeCreee', { ...equipe, titulaires: 'a' }],
      ['EquipeCreee', { ...equipe, remplacant: 3 }],
      ['EquipeCreee', { ...equipe, nom: 1 }],
      ['EquipeCreee', { equipeId: 'q1', nom: 'x', titulaires: [], remplacant: null }],
      ['EquipeModifiee', { equipeId: 'q1', club: 'x' }],
      ['EquipeModifiee', { equipeId: 'q1', titulaires: [1] }],
      ['EquipeModifiee', { equipeId: 'q1', nom: 2 }],
      ['EquipeModifiee', { nom: 'x' }],
      ['EquipeSupprimee', { equipeId: 'q1', en: 'trop' }],
      ['RangsEquipesModifies', { ordre: 'q1' }],
      ['RangsEquipesModifies', {}],
      ['RangsEquipesModifies', 'x'],
    ] as const) {
      expect(lire(type, d)).toBeNull();
    }
  });
});
