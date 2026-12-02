// Durable Object « Club » : un objet par club (idFromName(`club:<clubId>`), ADR-0014). Comptes des administrateurs
// et des organisateurs (ADR-0006), essais de connexion erronés par e-mail (US-004) et demandes de réinitialisation
// par e-mail (US-019), index des épreuves du club (US-022, ADR-0016) et manifestations (US-023), en SQLite. Les
// écritures d'un même objet sont sérialisées : deux créations simultanées du premier administrateur, ou d'un même
// e-mail, ne peuvent pas aboutir toutes les deux, et deux modifications d'une même manifestation non plus.
import { DurableObject } from 'cloudflare:workers';
import {
  essaisVides,
  noterEchec,
  saisieBloquee,
  verifierChangementRole,
  verifierRetrait,
  REGLE_COMPTE,
  demandeAutorisee,
  expirationLien,
  expirationLienAcceptation,
  lienExpire,
  noterDemande,
  estCouleurAvatar,
  estVide,
  estVideCompetition,
  estVisibleDuPublic,
  comptesAPurger,
  elementsAPurger,
  jourDeInstant,
  type ElementPurge,
  type DonneesCompetition,
  type EpreuvePublique,
  type EpreuveASupprimer,
  type ProprietaireFichier,
  type SorteFichier,
  type TypeFichier,
  type DonneesManifestation,
  type CouleurAvatar,
  type Essais,
  type Role,
} from '@poule-position/domaine';
import type {
  ActionJournal,
  FiltreJournal,
  LigneJournal,
  EpreuveIndexee,
  DemandeModificationCompetition,
  DemandeModificationManifestation,
  Competition,
  FichierJoint,
  Manifestation,
  ReponsePublique,
} from '@poule-position/protocole';
import {
  FAMILLES_JOURNAL,
  TAILLE_PAGE_JOURNAL,
  completerResume,
  ecranPublic,
  encoderBase64Url,
  FERMETURES,
  MESSAGE_PING,
  MESSAGE_PONG,
  messageBienvenue,
  messageEcran,
  messageErreur,
} from '@poule-position/protocole';
import type { DemandeEcran, Ecran, EcranPublic, ReglagesEcran, VueImposee } from '@poule-position/protocole';
import type { Env } from './index';
import {
  LIMITE_SUPPRESSION_CONTENU,
  requetesCompetitionsSeules,
  requetesInversionVocabulaire,
  type ColonneSql,
} from './logique';
import { ListeEnMemoire, type Lecture } from './liste-en-memoire';
import { deciderSuppression } from './replication';
import { StockageFichiers, type ResultatDepot } from './fichiers';

export interface NouveauCompte {
  email: string;
  nom: string;
  sel: string;
  /** HMAC poivré de la clé dérivée : jamais le mot de passe ni la clé elle-même. */
  verificateur: string;
}

/** Compte tel qu'il est stocké, pour la connexion (US-003) et la gestion des comptes (US-007). */
export interface CompteStocke {
  id: string;
  email: string;
  nom: string;
  role: Role;
  sel: string;
  verificateur: string;
  actif: boolean;
  temporaire: boolean;
  /** Version du mot de passe (US-010) : augmente à chaque changement, ce qui invalide les autres sessions. */
  versionMdp: number;
  /** Dernière connexion par mot de passe, en millisecondes, ou null (US-007). */
  derniereConnexion: number | null;
  /** Couleur d'avatar choisie (US-016), ou null : couleur par défaut, déduite de l'e-mail. */
  avatar: CouleurAvatar | null;
}

interface LigneCompte {
  id: string;
  email: string;
  nom: string;
  role: Role;
  sel: string;
  verificateur: string;
  actif: number;
  temporaire: number;
  versionMdp: number;
  derniereConnexion: number | null;
  avatar: string | null;
  [colonne: string]: SqlStorageValue;
}

export type ResultatCreation = { ok: true; email: string } | { ok: false; erreur: 'ADMINISTRATEUR_EXISTANT' };

export type ResultatCompte =
  | { ok: true; compte: CompteStocke }
  | { ok: false; erreur: 'EMAIL_DEJA_UTILISE' | 'COMPTE_INCONNU' | 'DERNIER_ADMINISTRATEUR' };

const COLONNES = `id, email, nom, role, sel, verificateur, actif, temporaire, version_mdp AS versionMdp,
  derniere_connexion AS derniereConnexion, avatar`;

/** US-201 : la purge à un an passe une fois par jour ; un morceau inachevé reprend une minute plus tard. */
const JOUR_MS = 24 * 60 * 60 * 1000;
const REPRISE_PURGE_MS = 60 * 1000;

/** US-205 CA-2 : action du journal pour chaque sorte d'élément purgé. */
const ACTION_PURGE = {
  manifestation: 'purgeManifestation',
  competition: 'purgeCompetition',
  epreuve: 'purgeEpreuve',
} as const satisfies Record<ElementPurge['sorte'], ActionJournal>;

/** CA-4 : journal du Worker, pour repérer un tableau dont le parcours devient coûteux (quota de lignes lues). */
const signalerLecture = (liste: string) => (lignesLues: number) =>
  console.log(JSON.stringify({ evenement: 'liste_lue', liste, lignesLues }));

export class Club extends DurableObject<Env> {
  /**
   * US-038 : les listes du club ne sont lues dans la base qu'une fois, puis gardées en mémoire. Le plan gratuit compte
   * chaque ligne parcourue : relire tout un tableau à chaque requête épuisait le quota quotidien.
   */
  private readonly index = new ListeEnMemoire<EpreuveIndexee>(
    () => this.lireListe('SELECT contenu FROM epreuves ORDER BY modifiee_le DESC'),
    signalerLecture('epreuves'),
  );
  private readonly pierresTombales = new ListeEnMemoire<string>(() => {
    const curseur = this.ctx.storage.sql.exec<{ id: string }>('SELECT id FROM epreuves_supprimees ORDER BY id');
    return { valeurs: curseur.toArray().map(({ id }) => id), lignesLues: curseur.rowsRead };
  }, signalerLecture('epreuves_supprimees'));
  private readonly listeManifestations = new ListeEnMemoire<Manifestation>(
    () => this.lireListe('SELECT contenu FROM manifestations ORDER BY debut, id'),
    signalerLecture('manifestations'),
  );
  private readonly listeCompetitions = new ListeEnMemoire<Competition>(
    () => this.lireListe('SELECT contenu FROM competitions ORDER BY manifestation_id, id'),
    signalerLecture('competitions'),
  );

  /** US-030 : affiches et feuilles de route des manifestations, compétitions et épreuves. */
  private readonly fichiers: StockageFichiers;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // US-134 : sockets de contrôle des écrans en hibernation ; le ping reçoit son pong sans réveiller l'objet.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(MESSAGE_PING, MESSAGE_PONG));
    this.fichiers = new StockageFichiers(ctx.storage.sql, signalerLecture('fichiers'));
    // US-201 : l'alarme porte aussi la purge quotidienne ; elle est programmée dès le premier réveil du club.
    void ctx.blockConcurrencyWhile(async () => this.programmerPurge(await this.prochainePurge()));
    ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS comptes (
        id TEXT PRIMARY KEY,
        club_id TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        nom TEXT NOT NULL,
        role TEXT NOT NULL,
        sel TEXT NOT NULL,
        verificateur TEXT NOT NULL,
        actif INTEGER NOT NULL DEFAULT 1,
        temporaire INTEGER NOT NULL DEFAULT 0,
        cree_le INTEGER NOT NULL,
        version_mdp INTEGER NOT NULL DEFAULT 0,
        derniere_connexion INTEGER
      )`);
    // Migrations : colonnes ajoutées aux tables créées avant elles (US-010, US-007, US-016).
    const colonnes = ctx.storage.sql.exec<{ name: string }>('PRAGMA table_info(comptes)').toArray();
    const ajouter = (nom: string, definition: string) => {
      if (!colonnes.some(({ name }) => name === nom)) {
        ctx.storage.sql.exec(`ALTER TABLE comptes ADD COLUMN ${nom} ${definition}`);
      }
    };
    ajouter('version_mdp', 'INTEGER NOT NULL DEFAULT 0');
    ajouter('derniere_connexion', 'INTEGER');
    ajouter('avatar', 'TEXT');
    // US-204 : date de désactivation (NULL pour un compte actif) ; un compte désactivé avant cette US compte son année
    // à partir de la mise en service (CA-3).
    ajouter('desactive_le', 'INTEGER');
    ctx.storage.sql.exec('UPDATE comptes SET desactive_le = ? WHERE actif = 0 AND desactive_le IS NULL', Date.now());
    // US-004 : essais erronés par e-mail normalisé, que le compte existe ou non (CA-4). Purgés dès qu'ils ne servent
    // plus (alarme), pour ne pas garder les e-mails essayés (ADR-0014).
    ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS essais_comptes (
        email TEXT PRIMARY KEY,
        echecs TEXT NOT NULL,
        bloque_jusqua INTEGER NOT NULL,
        expire_le INTEGER NOT NULL
      )`);
    // US-019 : une demande de lien par compte ; seule l'empreinte du jeton est gardée (NULL une fois le lien utilisé),
    // avec les dates des demandes de l'heure (limite de 3) ; purgée à l'expiration.
    ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS demandes_reinitialisation (
        compte_id TEXT PRIMARY KEY,
        empreinte TEXT,
        expire_le INTEGER NOT NULL,
        demandes TEXT NOT NULL
      )`);
    // US-044 (ADR-0021) : les tables d'avant l'inversion du vocabulaire (données de test) sont supprimées, puis recréées
    // ci-dessous sous leur nouveau sens. Les comptes ne sont pas touchés.
    const colonnesEpreuves = ctx.storage.sql.exec<{ name: string }>('PRAGMA table_info(epreuves)').toArray();
    for (const requete of requetesInversionVocabulaire(colonnesEpreuves.map(({ name }) => name))) {
      ctx.storage.sql.exec(requete);
    }
    // US-045 : une compétition peut être seule, `manifestation_id` accepte NULL (ancien schéma : table recréée).
    const colonnesCompetitions = ctx.storage.sql.exec<Record<keyof ColonneSql, SqlStorageValue>>(
      'PRAGMA table_info(competitions)',
    );
    for (const requete of requetesCompetitionsSeules(colonnesCompetitions.toArray() as unknown as ColonneSql[])) {
      ctx.storage.sql.exec(requete);
    }
    // US-022 (ADR-0016) : une ligne par épreuve, le résumé fourni par le pilote complété par le Worker.
    ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS epreuves (
        id TEXT PRIMARY KEY,
        club_id TEXT NOT NULL,
        contenu TEXT NOT NULL,
        modifiee_le INTEGER NOT NULL
      )`);
    // US-039 (ADR-0019) : pierre tombale d'une épreuve supprimée, pour qu'aucun PC ne la recrée.
    ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS epreuves_supprimees (
        id TEXT PRIMARY KEY,
        supprimee_le INTEGER NOT NULL
      )`);
    // US-023 (ADR-0016 §4) : une ligne par manifestation ; `version` refuse l'écrasement d'une modification concurrente.
    ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS manifestations (
        id TEXT PRIMARY KEY,
        club_id TEXT NOT NULL,
        contenu TEXT NOT NULL,
        version INTEGER NOT NULL,
        debut TEXT NOT NULL
      )`);
    // US-024 (ADR-0016 §4) : une ligne par compétition, avec le même contrôle de version ; rattachée à une manifestation,
    // ou seule (US-045 : `manifestation_id` NULL).
    ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS competitions (
        id TEXT PRIMARY KEY,
        club_id TEXT NOT NULL,
        manifestation_id TEXT,
        contenu TEXT NOT NULL,
        version INTEGER NOT NULL
      )`);
    // US-133 (ADR-0029) : écrans géants, réglages d'affichage (pas une donnée d'escrime), une ligne par écran.
    ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS ecrans (id TEXT PRIMARY KEY, contenu TEXT NOT NULL)`);
    // US-196 : lien d'invitation du club, une ligne au plus ; jeton NULL quand il est désactivé. Le jeton est gardé en
    // clair, comme celui d'un écran (US-133), pour être réaffiché à l'administrateur.
    // US-205 : journal des actions du club (qui a fait quoi), gardé un an ; `auteur` NULL pour la purge automatique.
    ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS journal_actions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date INTEGER NOT NULL,
        auteur TEXT,
        action TEXT NOT NULL,
        cible TEXT
      )`);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS invitation (id INTEGER PRIMARY KEY CHECK (id = 1), jeton TEXT)');
    // US-197 : une demande d'accès par e-mail. Avant confirmation : empreinte du jeton du lien (NULL une fois utilisé),
    // expiration et dates des demandes de l'heure (limite de 3), purgée à l'expiration (ADR-0014). Une fois confirmée
    // (`confirmee_le`), elle attend la décision d'un administrateur (US-199).
    ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS demandes_acces (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        nom TEXT NOT NULL,
        empreinte TEXT,
        expire_le INTEGER NOT NULL,
        confirmee_le INTEGER,
        demandes TEXT NOT NULL
      )`);
  }

  /** US-030 : description des fichiers joints du club. */
  async listerFichiers(): Promise<FichierJoint[]> {
    return this.fichiers.lister();
  }

  /** L'élément qui porte un fichier existe-t-il ? Une épreuve existe tant qu'elle est dans l'index et non supprimée. */
  private proprietaireExiste(proprietaire: ProprietaireFichier, id: string): boolean {
    if (proprietaire === 'manifestation') return this.lireManifestation(id) !== null;
    if (proprietaire === 'competition') return this.lireCompetition(id) !== null;
    return !this.estSupprimee(id) && this.lireLigneIndex(id) !== null;
  }

  /** US-030 CA-1, CA-2, CA-3, CA-5 : joint ou remplace un fichier sur un élément existant. */
  async deposerFichier(
    proprietaire: ProprietaireFichier,
    id: string,
    sorte: SorteFichier,
    octets: Uint8Array,
    auteur: string,
  ): Promise<ResultatDepot | { ok: false; raison: 'PROPRIETAIRE_INCONNU' }> {
    if (!this.proprietaireExiste(proprietaire, id)) return { ok: false, raison: 'PROPRIETAIRE_INCONNU' };
    return this.fichiers.deposer(proprietaire, id, sorte, octets, auteur);
  }

  /** US-030 CA-5 : retire un fichier ; faux s'il n'y en avait pas. */
  async retirerFichier(proprietaire: ProprietaireFichier, id: string, sorte: SorteFichier): Promise<boolean> {
    return this.fichiers.retirer(proprietaire, id, sorte);
  }

  /** US-030 : contenu d'un fichier par son nom (lecture publique), ou null s'il n'est plus gardé. */
  async lireFichier(nom: string): Promise<{ type: TypeFichier; octets: ArrayBuffer } | null> {
    return this.fichiers.lire(nom);
  }

  /** US-196 CA-1 / CA-4 : jeton du lien d'invitation, tiré à la première lecture ; null s'il est désactivé. */
  async lireInvitation(jetonNeuf: string): Promise<string | null> {
    const [ligne] = this.ctx.storage.sql.exec<{ jeton: string | null }>('SELECT jeton FROM invitation').toArray();
    if (ligne) return ligne.jeton;
    return this.ecrireInvitation(jetonNeuf);
  }

  /** US-196 CA-3 / CA-4 : remplace le jeton (régénération), ou le retire (null : désactivation). */
  async ecrireInvitation(jeton: string | null): Promise<string | null> {
    this.ctx.storage.sql.exec(
      'INSERT INTO invitation (id, jeton) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET jeton = excluded.jeton',
      jeton,
    );
    return jeton;
  }

  /**
   * US-197 CA-3 / CA-4 / CA-7 : enregistre une demande d'accès pour cet e-mail, avec l'empreinte du jeton du lien de
   * confirmation (le lien précédent est annulé). Renvoie l'e-mail à envoyer : 'confirmation', 'deja-compte' (un compte
   * actif existe), ou null s'il ne faut rien envoyer (demande déjà confirmée, compte désactivé, plus de 3 demandes dans
   * l'heure).
   */
  async preparerDemandeAcces(
    email: string,
    nom: string,
    empreinte: string,
  ): Promise<'confirmation' | 'deja-compte' | null> {
    const maintenant = Date.now();
    const [ligne] = this.ctx.storage.sql
      .exec<{ demandes: string; confirmeeLe: number | null }>(
        'SELECT demandes, confirmee_le AS confirmeeLe FROM demandes_acces WHERE email = ?',
        email,
      )
      .toArray();
    if (ligne && ligne.confirmeeLe !== null) return null;
    const demandes = ligne ? (JSON.parse(ligne.demandes) as number[]) : [];
    if (!demandeAutorisee(demandes, maintenant)) return null;
    const compte = this.lireCompte('email', email);
    const expireLe = expirationLien(maintenant);
    this.ctx.storage.sql.exec(
      `INSERT INTO demandes_acces (id, email, nom, empreinte, expire_le, demandes) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(email) DO UPDATE SET nom = excluded.nom, empreinte = excluded.empreinte,
       expire_le = excluded.expire_le, demandes = excluded.demandes`,
      crypto.randomUUID(),
      email,
      nom,
      // Un compte existe : la ligne ne sert qu'à compter les demandes, aucun lien de confirmation ne vaut.
      compte ? null : empreinte,
      expireLe,
      JSON.stringify(noterDemande(demandes, maintenant)),
    );
    await this.programmerPurge(expireLe);
    if (compte) return compte.actif ? 'deja-compte' : null;
    return 'confirmation';
  }

  /** Demande à confirmer pour cette empreinte : lien inconnu, utilisé, remplacé ou expiré donnent null. */
  private demandeAConfirmer(empreinte: string): { id: string; nom: string; email: string } | null {
    const [ligne] = this.ctx.storage.sql
      .exec<{ id: string; nom: string; email: string; expireLe: number }>(
        `SELECT id, nom, email, expire_le AS expireLe FROM demandes_acces
         WHERE empreinte = ? AND confirmee_le IS NULL`,
        empreinte,
      )
      .toArray();
    if (!ligne || lienExpire(ligne.expireLe, Date.now())) return null;
    return { id: ligne.id, nom: ligne.nom, email: ligne.email };
  }

  /** US-197 CA-5 : nom et e-mail de la demande d'un lien de confirmation valable, sans le consommer. */
  async apercuDemandeAcces(empreinte: string): Promise<{ nom: string; email: string } | null> {
    const demande = this.demandeAConfirmer(empreinte);
    return demande ? { nom: demande.nom, email: demande.email } : null;
  }

  /** US-197 CA-5 / CA-6 : confirme la demande d'un lien valable, qui ne sert plus ; null sinon. */
  async confirmerDemandeAcces(empreinte: string): Promise<{ nom: string; email: string } | null> {
    const demande = this.demandeAConfirmer(empreinte);
    if (!demande) return null;
    this.ctx.storage.sql.exec(
      'UPDATE demandes_acces SET empreinte = NULL, confirmee_le = ? WHERE id = ?',
      Date.now(),
      demande.id,
    );
    return { nom: demande.nom, email: demande.email };
  }

  /** US-199 CA-1 : demandes confirmées, en attente d'un administrateur, de la plus récente à la plus ancienne. */
  async listerDemandesAcces(): Promise<{ id: string; nom: string; email: string; demandeeLe: number }[]> {
    return this.ctx.storage.sql
      .exec<{ id: string; nom: string; email: string; demandeeLe: number }>(
        `SELECT id, nom, email, confirmee_le AS demandeeLe FROM demandes_acces
         WHERE confirmee_le IS NOT NULL ORDER BY confirmee_le DESC`,
      )
      .toArray();
  }

  private demandeEnAttente(id: string): { nom: string; email: string } | null {
    const [ligne] = this.ctx.storage.sql
      .exec<{ nom: string; email: string }>(
        'SELECT nom, email FROM demandes_acces WHERE id = ? AND confirmee_le IS NOT NULL',
        id,
      )
      .toArray();
    return ligne ?? null;
  }

  /**
   * US-199 CA-2 / CA-4 : crée le compte de la demande avec ce rôle, actif et au mot de passe temporaire (un
   * vérificateur que rien ne peut produire), et le lien « Choisir mon mot de passe » de 7 jours (table d'US-019).
   * Refus : demande déjà traitée, ou compte créé entre-temps avec le même e-mail (la demande reste alors en attente).
   */
  async accepterDemandeAcces(
    id: string,
    role: Role,
    secrets: { sel: string; verificateur: string; empreinte: string },
  ): Promise<{ ok: true; compte: CompteStocke } | { ok: false; erreur: 'DEMANDE_TRAITEE' | 'EMAIL_DEJA_UTILISE' }> {
    const demande = this.demandeEnAttente(id);
    if (!demande) return { ok: false, erreur: 'DEMANDE_TRAITEE' };
    if (this.lireCompte('email', demande.email)) return { ok: false, erreur: 'EMAIL_DEJA_UTILISE' };
    const compteId = this.inserer({ ...demande, sel: secrets.sel, verificateur: secrets.verificateur }, role, true);
    const expireLe = expirationLienAcceptation(Date.now());
    this.ctx.storage.sql.exec(
      `INSERT INTO demandes_reinitialisation (compte_id, empreinte, expire_le, demandes) VALUES (?, ?, ?, '[]')
       ON CONFLICT(compte_id) DO UPDATE SET empreinte = excluded.empreinte, expire_le = excluded.expire_le`,
      compteId,
      secrets.empreinte,
      expireLe,
    );
    this.ctx.storage.sql.exec('DELETE FROM demandes_acces WHERE id = ?', id);
    await this.programmerPurge(expireLe);
    return { ok: true, compte: this.lireCompte('id', compteId) as CompteStocke };
  }

  /** US-199 CA-3 / CA-4 : supprime la demande ; renvoie son nom et son e-mail, ou null si elle est déjà traitée. */
  async refuserDemandeAcces(id: string): Promise<{ nom: string; email: string } | null> {
    const demande = this.demandeEnAttente(id);
    if (!demande) return null;
    this.ctx.storage.sql.exec('DELETE FROM demandes_acces WHERE id = ?', id);
    return demande;
  }

  /** US-197 CA-2 : vrai si ce jeton est celui du lien d'invitation actif. */
  async invitationValide(jeton: string): Promise<boolean> {
    const [ligne] = this.ctx.storage.sql.exec<{ jeton: string | null }>('SELECT jeton FROM invitation').toArray();
    return ligne?.jeton != null && ligne.jeton === jeton;
  }

  /** US-004 CA-1 / CA-4 : vrai si les connexions à cet e-mail sont refusées. */
  async compteBloque(email: string): Promise<boolean> {
    return saisieBloquee(this.lireEssais(email), Date.now());
  }

  /** US-004 CA-1 : enregistre un échec pour cet e-mail ; vrai s'il est désormais bloqué. */
  async noterEchecCompte(email: string): Promise<boolean> {
    const maintenant = Date.now();
    const essais = noterEchec(this.lireEssais(email), maintenant, REGLE_COMPTE);
    const expireLe = Math.max(essais.bloqueJusqua, maintenant + REGLE_COMPTE.fenetre);
    this.ctx.storage.sql.exec(
      `INSERT INTO essais_comptes (email, echecs, bloque_jusqua, expire_le) VALUES (?, ?, ?, ?)
       ON CONFLICT(email) DO UPDATE SET echecs = excluded.echecs, bloque_jusqua = excluded.bloque_jusqua,
       expire_le = excluded.expire_le`,
      email,
      JSON.stringify(essais.echecs),
      essais.bloqueJusqua,
      expireLe,
    );
    await this.programmerPurge(expireLe);
    return saisieBloquee(essais, maintenant);
  }

  /** L'alarme de purge passe au plus tard à `date` (compteurs d'essais et demandes de réinitialisation). */
  private async programmerPurge(date: number): Promise<void> {
    const alarme = await this.ctx.storage.getAlarm();
    if (alarme === null || alarme > date) await this.ctx.storage.setAlarm(date);
  }

  /**
   * US-019 CA-1 / CA-2 / CA-5 : enregistre une demande de lien pour cet e-mail, avec l'empreinte du nouveau jeton (le
   * lien précédent est annulé). Renvoie le destinataire à qui envoyer l'e-mail, ou null s'il ne faut rien envoyer :
   * e-mail inconnu, compte désactivé, ou plus de 3 demandes dans l'heure.
   */
  async preparerReinitialisation(email: string, empreinte: string): Promise<{ email: string; nom: string } | null> {
    const compte = this.lireCompte('email', email);
    if (!compte?.actif) return null;
    const maintenant = Date.now();
    const [ligne] = this.ctx.storage.sql
      .exec<{ demandes: string }>('SELECT demandes FROM demandes_reinitialisation WHERE compte_id = ?', compte.id)
      .toArray();
    const demandes = ligne ? (JSON.parse(ligne.demandes) as number[]) : [];
    if (!demandeAutorisee(demandes, maintenant)) return null;
    const expireLe = expirationLien(maintenant);
    this.ctx.storage.sql.exec(
      `INSERT INTO demandes_reinitialisation (compte_id, empreinte, expire_le, demandes) VALUES (?, ?, ?, ?)
       ON CONFLICT(compte_id) DO UPDATE SET empreinte = excluded.empreinte, expire_le = excluded.expire_le,
       demandes = excluded.demandes`,
      compte.id,
      empreinte,
      expireLe,
      JSON.stringify(noterDemande(demandes, maintenant)),
    );
    await this.programmerPurge(expireLe);
    return { email: compte.email, nom: compte.nom };
  }

  /**
   * US-019 CA-3 / CA-4 : nouveau mot de passe par un lien encore valable, d'un compte toujours actif. La version du
   * mot de passe augmente (les autres sessions tombent), le mot de passe n'est plus temporaire, le lien ne sert plus,
   * et le blocage pour trop d'essais est levé (US-004). Renvoie le compte à jour, ou null si le lien n'est pas valable.
   */
  async reinitialiserParLien(empreinte: string, sel: string, verificateur: string): Promise<CompteStocke | null> {
    const [demande] = this.ctx.storage.sql
      .exec<{ compteId: string; expireLe: number }>(
        'SELECT compte_id AS compteId, expire_le AS expireLe FROM demandes_reinitialisation WHERE empreinte = ?',
        empreinte,
      )
      .toArray();
    if (!demande || lienExpire(demande.expireLe, Date.now())) return null;
    const compte = this.lireCompte('id', demande.compteId);
    if (!compte?.actif) return null;
    this.ctx.storage.sql.exec(
      'UPDATE comptes SET sel = ?, verificateur = ?, version_mdp = version_mdp + 1, temporaire = 0 WHERE id = ?',
      sel,
      verificateur,
      compte.id,
    );
    // Le lien ne sert qu'une fois ; la ligne reste jusqu'à son expiration pour compter les demandes (CA-5).
    this.ctx.storage.sql.exec('UPDATE demandes_reinitialisation SET empreinte = NULL WHERE compte_id = ?', compte.id);
    await this.effacerEssaisCompte(compte.email);
    return this.lireCompte('id', compte.id);
  }

  /** US-004 CA-3 et US-009 CA-3 : connexion réussie ou mot de passe réinitialisé, le compteur repart de zéro. */
  async effacerEssaisCompte(email: string): Promise<void> {
    this.ctx.storage.sql.exec('DELETE FROM essais_comptes WHERE email = ?', email);
  }

  /**
   * Purge les compteurs d'essais et les demandes de réinitialisation qui ne servent plus (ADR-0014 : données
   * minimales), et reprogramme l'alarme pour la suivante.
   */
  override async alarm(): Promise<void> {
    const maintenant = Date.now();
    this.ctx.storage.sql.exec('DELETE FROM essais_comptes WHERE expire_le <= ?', maintenant);
    this.ctx.storage.sql.exec('DELETE FROM demandes_reinitialisation WHERE expire_le <= ?', maintenant);
    this.ctx.storage.sql.exec('DELETE FROM demandes_acces WHERE confirmee_le IS NULL AND expire_le <= ?', maintenant);
    let purge = await this.prochainePurge();
    if (purge <= maintenant) {
      for (const { nom } of await this.purgerComptes(maintenant)) await this.noterAction(null, 'purgeCompte', nom);
      const { purges, reste } = await this.purger(maintenant);
      for (const { sorte, nom } of purges) await this.noterAction(null, ACTION_PURGE[sorte], nom);
      this.purgerJournal(maintenant);
      purge = maintenant + (reste ? Math.min(REPRISE_PURGE_MS, this.intervallePurge()) : this.intervallePurge());
      await this.ctx.storage.put('prochainePurge', purge);
    }
    const [suivant] = this.ctx.storage.sql
      .exec<{ prochain: number | null }>(
        `SELECT MIN(expire_le) AS prochain FROM (
           SELECT expire_le FROM essais_comptes UNION ALL SELECT expire_le FROM demandes_reinitialisation
           UNION ALL SELECT expire_le FROM demandes_acces WHERE confirmee_le IS NULL)`,
      )
      .toArray();
    await this.ctx.storage.setAlarm(Math.min(suivant?.prochain ?? purge, purge));
  }

  /** US-201 : intervalle entre deux purges (un jour ; plus court dans les tests d'intégration). */
  private intervallePurge(): number {
    const intervalle = Number(this.env.INTERVALLE_PURGE_MS);
    return intervalle > 0 ? intervalle : JOUR_MS;
  }

  /** US-201 : date de la prochaine purge, fixée au premier réveil du club. */
  private async prochainePurge(): Promise<number> {
    const date = await this.ctx.storage.get<number>('prochainePurge');
    if (date !== undefined) return date;
    const premiere = Date.now() + this.intervallePurge();
    await this.ctx.storage.put('prochainePurge', premiere);
    return premiere;
  }

  /**
   * US-201 CA-2 à CA-5 : efface ce dont la date de purge est atteinte, comme une suppression avec contenu (US-041,
   * US-042), même une épreuve en cours. Au plus `LIMITE_SUPPRESSION_CONTENU` épreuves par passage (sous-requêtes du plan
   * gratuit, ADR-0020) ; `reste` dit qu'il faut repasser. Les pierres tombales font effacer les copies des PC (US-039).
   */
  async purger(maintenant: number): Promise<{ purges: ElementPurge[]; reste: boolean }> {
    const elements = elementsAPurger(
      {
        manifestations: this.listeManifestations.obtenir(),
        competitions: this.listeCompetitions.obtenir(),
        epreuves: this.lignesIndex().map(({ id, nom, date, rattachement, modifieeLe }) => ({
          id,
          nom,
          date,
          rattachement: rattachement ?? null,
          modifieeLe,
        })),
      },
      jourDeInstant(maintenant),
    );
    let budget = LIMITE_SUPPRESSION_CONTENU;
    const purges: ElementPurge[] = [];
    for (const element of elements) {
      const lot = element.epreuves.slice(0, budget);
      if (lot.length > 0) {
        const aEffacer = await this.supprimerEpreuves(lot);
        await Promise.all(aEffacer.map((id) => this.objetEpreuve(id).supprimer()));
        budget -= lot.length;
      }
      if (lot.length < element.epreuves.length) return { purges, reste: true };
      if (element.sorte === 'manifestation') await this.supprimerManifestationEtCompetitions(element.id);
      if (element.sorte === 'competition' && this.lireCompetition(element.id))
        await this.supprimerCompetition(element.id);
      purges.push(element);
      console.log(JSON.stringify({ evenement: 'purge', sorte: element.sorte, id: element.id, epreuves: lot.length }));
      if (budget === 0) return { purges, reste: purges.length < elements.length };
    }
    return { purges, reste: false };
  }

  /** US-204 CA-2 : supprime les comptes désactivés depuis un an, avec leurs essais et leur lien de mot de passe. */
  async purgerComptes(maintenant: number): Promise<{ id: string; nom: string }[]> {
    const desactives = this.ctx.storage.sql
      .exec<{ id: string; nom: string; email: string; desactiveLe: number | null }>(
        'SELECT id, nom, email, desactive_le AS desactiveLe FROM comptes WHERE actif = 0',
      )
      .toArray()
      .map((compte) => ({ ...compte, actif: false }));
    const aSupprimer = comptesAPurger(desactives, maintenant);
    for (const { id, email } of aSupprimer) {
      this.ctx.storage.sql.exec('DELETE FROM comptes WHERE id = ?', id);
      this.ctx.storage.sql.exec('DELETE FROM demandes_reinitialisation WHERE compte_id = ?', id);
      await this.effacerEssaisCompte(email);
    }
    return aSupprimer.map(({ id, nom }) => ({ id, nom }));
  }

  /** US-205 CA-1 et CA-2 : ajoute une ligne au journal des actions. */
  async noterAction(auteur: string | null, action: ActionJournal, cible: string | null = null): Promise<void> {
    this.ctx.storage.sql.exec(
      'INSERT INTO journal_actions (date, auteur, action, cible) VALUES (?, ?, ?, ?)',
      Date.now(),
      auteur,
      action,
      cible,
    );
  }

  /** US-205 CA-5 : une page du journal, de la plus récente à la plus ancienne, avant la ligne `avant`. */
  /** US-207 : avec les filtres (auteur, famille d'actions, période) et la liste des auteurs pour le filtre « Par ». */
  async lireJournal(
    avant: number | null,
    filtre: FiltreJournal = {},
  ): Promise<{ lignes: LigneJournal[]; suite: boolean; auteurs: string[] }> {
    const conditions = ['id < ?'];
    const valeurs: (string | number)[] = [avant ?? Number.MAX_SAFE_INTEGER];
    if (filtre.par === null) conditions.push('auteur IS NULL');
    else if (filtre.par !== undefined) {
      conditions.push('auteur = ?');
      valeurs.push(filtre.par);
    }
    if (filtre.famille) {
      const actions = FAMILLES_JOURNAL[filtre.famille];
      conditions.push(`action IN (${actions.map(() => '?').join(', ')})`);
      valeurs.push(...actions);
    }
    if (filtre.du !== undefined) {
      conditions.push('date >= ?');
      valeurs.push(filtre.du);
    }
    if (filtre.au !== undefined) {
      conditions.push('date < ?');
      valeurs.push(filtre.au);
    }
    const lignes = this.ctx.storage.sql
      .exec<{ id: number; date: number; auteur: string | null; action: string; cible: string | null }>(
        `SELECT id, date, auteur, action, cible FROM journal_actions WHERE ${conditions.join(' AND ')}
         ORDER BY id DESC LIMIT ?`,
        ...valeurs,
        TAILLE_PAGE_JOURNAL + 1,
      )
      .toArray() as LigneJournal[];
    const auteurs = this.ctx.storage.sql
      .exec<{ auteur: string }>(
        'SELECT DISTINCT auteur FROM journal_actions WHERE auteur IS NOT NULL ORDER BY auteur COLLATE NOCASE',
      )
      .toArray()
      .map(({ auteur }) => auteur);
    return { lignes: lignes.slice(0, TAILLE_PAGE_JOURNAL), suite: lignes.length > TAILLE_PAGE_JOURNAL, auteurs };
  }

  /** US-205 CA-4 : efface les lignes du journal de plus d'un an. */
  private purgerJournal(maintenant: number): void {
    const seuil = new Date(maintenant);
    seuil.setUTCFullYear(seuil.getUTCFullYear() - 1);
    this.ctx.storage.sql.exec('DELETE FROM journal_actions WHERE date < ?', seuil.getTime());
  }

  /** US-205 : nom d'une manifestation ou d'une compétition, pour le journal ; null si elle n'existe pas. */
  async nomElement(sorte: 'manifestation' | 'competition', id: string): Promise<string | null> {
    return (sorte === 'manifestation' ? this.lireManifestation(id) : this.lireCompetition(id))?.nom ?? null;
  }

  /** DO d'une épreuve du club (même nom que dans le Worker, ADR-0014). */
  private objetEpreuve(epreuveId: string) {
    return this.env.EPREUVES.get(this.env.EPREUVES.idFromName(`epreuve:${this.env.CLUB_ID}:${epreuveId}`));
  }

  private lireEssais(email: string): Essais {
    const [ligne] = this.ctx.storage.sql
      .exec<{ echecs: string; bloqueJusqua: number }>(
        'SELECT echecs, bloque_jusqua AS bloqueJusqua FROM essais_comptes WHERE email = ?',
        email,
      )
      .toArray();
    return ligne ? { echecs: JSON.parse(ligne.echecs) as number[], bloqueJusqua: ligne.bloqueJusqua } : essaisVides();
  }

  /** Crée le premier administrateur ; refusé dès qu'un administrateur existe (US-002). */
  async creerPremierAdministrateur(compte: NouveauCompte): Promise<ResultatCreation> {
    const role: Role = 'administrateur';
    const [{ nombre }] = this.ctx.storage.sql
      .exec<{ nombre: number }>('SELECT COUNT(*) AS nombre FROM comptes WHERE role = ?', role)
      .toArray() as [{ nombre: number }];
    if (nombre > 0) return { ok: false, erreur: 'ADMINISTRATEUR_EXISTANT' };
    this.inserer(compte, role, false);
    return { ok: true, email: compte.email };
  }

  /** US-007 CA-2 / CA-3 : crée un compte actif au mot de passe temporaire ; l'e-mail (normalisé) est unique. */
  async creerCompte(compte: NouveauCompte & { role: Role }): Promise<ResultatCompte> {
    if (this.lireCompte('email', compte.email)) return { ok: false, erreur: 'EMAIL_DEJA_UTILISE' };
    const id = this.inserer(compte, compte.role, true);
    return { ok: true, compte: this.lireCompte('id', id) as CompteStocke };
  }

  /** US-007 CA-1 : tous les comptes du club, triés par nom. */
  async listerComptes(): Promise<CompteStocke[]> {
    return this.ctx.storage.sql
      .exec<LigneCompte>(`SELECT ${COLONNES} FROM comptes ORDER BY nom COLLATE NOCASE, email`)
      .toArray()
      .map(versCompte);
  }

  /**
   * US-007 CA-4 / CA-5, US-008 CA-1 / CA-2 / CA-4 : modifie le nom, le rôle ou l'état actif ; il doit rester au moins
   * un administrateur actif.
   */
  async modifierCompte(
    id: string,
    modification: { nom?: string; role?: Role; actif?: boolean },
  ): Promise<ResultatCompte> {
    const compte = this.lireCompte('id', id);
    if (!compte) return { ok: false, erreur: 'COMPTE_INCONNU' };
    const comptes = await this.listerComptes();
    if (
      (modification.role && verifierChangementRole(comptes, id, modification.role)) ||
      (modification.actif === false && verifierRetrait(comptes, id))
    ) {
      return { ok: false, erreur: 'DERNIER_ADMINISTRATEUR' };
    }
    this.ctx.storage.sql.exec(
      // US-204 CA-1 : la désactivation est datée (la première fois) ; une réactivation efface la date.
      `UPDATE comptes SET nom = ?, role = ?, actif = ?,
         desactive_le = CASE WHEN ? = 1 THEN NULL ELSE COALESCE(desactive_le, ?) END WHERE id = ?`,
      modification.nom ?? compte.nom,
      modification.role ?? compte.role,
      (modification.actif ?? compte.actif) ? 1 : 0,
      (modification.actif ?? compte.actif) ? 1 : 0,
      Date.now(),
      id,
    );
    return { ok: true, compte: this.lireCompte('id', id) as CompteStocke };
  }

  /** US-008 CA-3 / CA-4 : efface le compte et ses données ; il doit rester au moins un administrateur actif. */
  async supprimerCompte(
    id: string,
  ): Promise<{ ok: true } | { ok: false; erreur: 'COMPTE_INCONNU' | 'DERNIER_ADMINISTRATEUR' }> {
    const compte = this.lireCompte('id', id);
    if (!compte) return { ok: false, erreur: 'COMPTE_INCONNU' };
    if (verifierRetrait(await this.listerComptes(), id)) return { ok: false, erreur: 'DERNIER_ADMINISTRATEUR' };
    this.ctx.storage.sql.exec('DELETE FROM comptes WHERE id = ?', id);
    await this.effacerEssaisCompte(compte.email);
    this.ctx.storage.sql.exec('DELETE FROM demandes_reinitialisation WHERE compte_id = ?', id);
    return { ok: true };
  }

  /**
   * US-016 CA-3 / CA-4 : le compte modifie son propre nom ou la couleur de son avatar. Renvoie le compte à jour, ou
   * null s'il n'existe plus.
   */
  async modifierProfil(id: string, profil: { nom?: string; avatar?: CouleurAvatar }): Promise<CompteStocke | null> {
    const compte = this.lireCompte('id', id);
    if (!compte) return null;
    this.ctx.storage.sql.exec(
      'UPDATE comptes SET nom = ?, avatar = ? WHERE id = ?',
      profil.nom ?? compte.nom,
      profil.avatar ?? compte.avatar,
      id,
    );
    return this.lireCompte('id', id);
  }

  /** US-022 CA-3 : enregistre ou remplace la ligne d'une épreuve dans l'index du club. */
  async indexerEpreuve(ligne: EpreuveIndexee): Promise<void> {
    // US-039 CA-4 : un lot arrivé pendant la suppression ne recrée pas la ligne.
    if (this.estSupprimee(ligne.id)) return;
    this.ctx.storage.sql.exec(
      `INSERT INTO epreuves (id, club_id, contenu, modifiee_le) VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET contenu = excluded.contenu, modifiee_le = excluded.modifiee_le`,
      ligne.id,
      this.env.CLUB_ID,
      JSON.stringify(ligne),
      ligne.modifieeLe,
    );
    // CA-2 : la ligne est mise à jour dans la liste gardée, qui reste triée de la plus récente à la plus ancienne.
    this.index.modifier((lignes) =>
      [ligne, ...lignes.filter(({ id }) => id !== ligne.id)].sort((a, b) => b.modifieeLe - a.modifieeLe),
    );
  }

  private estSupprimee(epreuveId: string): boolean {
    return this.pierresTombales.obtenir().includes(epreuveId);
  }

  /** US-039 CA-4 : vrai si l’épreuve a été supprimée définitivement. */
  async supprimee(epreuveId: string): Promise<boolean> {
    return this.estSupprimee(epreuveId);
  }

  /** US-039 CA-5 : identifiants des épreuves supprimées, que les PC effacent de leurs copies. */
  async listerSupprimees(): Promise<string[]> {
    return [...this.pierresTombales.obtenir()];
  }

  /**
   * US-039 CA-1 : retire l’épreuve de l'index et pose sa pierre tombale. Refusée si le dernier résumé du pilote
   * la dit en cours (CA-3). `aEffacer` dit s'il reste un journal à effacer : la ligne existait, ou une suppression
   * précédente a été interrompue (CA-7) ; une épreuve inconnue ne produit aucune écriture.
   */
  async supprimerEpreuve(
    epreuveId: string,
  ): Promise<{ ok: true; aEffacer: boolean } | { ok: false; statut: 409; erreur: 'EPREUVE_EN_COURS' }> {
    const ligne = this.lireLigneIndex(epreuveId);
    const decision = deciderSuppression(ligne?.statut ?? null);
    if (!decision.ok) return decision;
    if (this.estSupprimee(epreuveId)) return { ok: true, aEffacer: true };
    if (!ligne) return { ok: true, aEffacer: false };
    this.ctx.storage.sql.exec(
      'INSERT OR IGNORE INTO epreuves_supprimees (id, supprimee_le) VALUES (?, ?)',
      epreuveId,
      Date.now(),
    );
    this.ctx.storage.sql.exec('DELETE FROM epreuves WHERE id = ?', epreuveId);
    this.pierresTombales.invalider();
    this.index.modifier((lignes) => lignes.filter(({ id }) => id !== epreuveId));
    this.fichiers.effacerDe('epreuve', [epreuveId]);
    this.retirerCompetitionsSeulesVides(ligne.rattachement ? [ligne.rattachement.competitionId] : []);
    return { ok: true, aEffacer: true };
  }

  /**
   * US-041 : la compétition existe-t-elle, et quelles épreuves de l'index s'y rattachent ? Le statut est celui du dernier
   * résumé du pilote (ADR-0016 §3) ; le serveur ne calcule rien d'escrime.
   */
  async contenuCompetition(competitionId: string): Promise<{ existe: boolean; epreuves: EpreuveASupprimer[] }> {
    const epreuves = this.lignesIndex()
      .filter(({ rattachement }) => rattachement?.competitionId === competitionId)
      .map(({ id, nom, statut }) => ({ id, nom, statut }));
    return { existe: this.lireCompetition(competitionId) !== null, epreuves };
  }

  /**
   * US-041 : supprime un lot d’épreuves (pierre tombale, retrait de l'index) en une seule requête vers ce DO, pour
   * ne pas épuiser les sous-requêtes du Worker (ADR-0020). Renvoie celles dont le DO `Epreuve` reste à vider : la
   * ligne existait, ou une suppression précédente a été interrompue. Une épreuve inconnue ne produit aucune écriture.
   */
  async supprimerEpreuves(epreuveIds: readonly string[]): Promise<string[]> {
    const aEffacer: string[] = [];
    const competitions = new Set<string>();
    for (const epreuveId of epreuveIds) {
      if (this.estSupprimee(epreuveId)) {
        aEffacer.push(epreuveId);
        continue;
      }
      const ligne = this.lireLigneIndex(epreuveId);
      if (!ligne) continue;
      this.ctx.storage.sql.exec(
        'INSERT OR IGNORE INTO epreuves_supprimees (id, supprimee_le) VALUES (?, ?)',
        epreuveId,
        Date.now(),
      );
      this.ctx.storage.sql.exec('DELETE FROM epreuves WHERE id = ?', epreuveId);
      if (ligne.rattachement) competitions.add(ligne.rattachement.competitionId);
      aEffacer.push(epreuveId);
    }
    this.pierresTombales.invalider();
    this.index.modifier((lignes) => lignes.filter(({ id }) => !epreuveIds.includes(id)));
    this.fichiers.effacerDe('epreuve', aEffacer);
    this.retirerCompetitionsSeulesVides([...competitions]);
    return aEffacer;
  }

  /**
   * US-045 CA-6 : une compétition seule n'a de sens que par ses épreuves ; la dernière épreuve supprimée l'emporte. Une
   * compétition d'une manifestation, elle, reste (vide) : elle se supprime à part.
   */
  private retirerCompetitionsSeulesVides(competitionIds: readonly string[]) {
    const restantes = new Set(this.lignesIndex().map(({ rattachement }) => rattachement?.competitionId));
    for (const id of competitionIds) {
      if (restantes.has(id) || this.lireCompetition(id)?.manifestationId !== null) continue;
      this.ctx.storage.sql.exec('DELETE FROM competitions WHERE id = ?', id);
      this.listeCompetitions.invalider();
      this.fichiers.effacerDe('competition', [id]);
    }
  }

  /** Identifiants des compétitions d'une manifestation. */
  private competitionsDe(manifestationId: string): string[] {
    return this.listeCompetitions
      .obtenir()
      .filter((competition) => competition.manifestationId === manifestationId)
      .map(({ id }) => id);
  }

  /** US-029 : ligne de l'index d'une épreuve, ou null. */
  async ligneEpreuve(epreuveId: string): Promise<EpreuveIndexee | null> {
    return this.lireLigneIndex(epreuveId);
  }

  /** CA-3 : une épreuve se lit par son identifiant (une ligne), jamais en parcourant tout l'index. */
  private lireLigneIndex(epreuveId: string): EpreuveIndexee | null {
    const [ligne] = this.ctx.storage.sql
      .exec<{ contenu: string }>('SELECT contenu FROM epreuves WHERE id = ?', epreuveId)
      .toArray();
    return ligne ? (JSON.parse(ligne.contenu) as EpreuveIndexee) : null;
  }

  /** US-029 CA-1 : l'index désigne le nouveau pilote, sans toucher au reste de la ligne. */
  async changerPilote(epreuveId: string, piloteAppareil: string, piloteNom: string): Promise<void> {
    const ligne = this.lireLigneIndex(epreuveId);
    if (!ligne) return;
    this.ctx.storage.sql.exec(
      'UPDATE epreuves SET contenu = ? WHERE id = ?',
      JSON.stringify({ ...ligne, piloteAppareil, piloteNom }),
      epreuveId,
    );
    this.index.modifier((lignes) =>
      lignes.map((courante) => (courante.id === epreuveId ? { ...courante, piloteAppareil, piloteNom } : courante)),
    );
  }

  /** US-022 CA-4 : index des épreuves du club, les plus récemment modifiées d'abord. */
  async listerEpreuves(): Promise<EpreuveIndexee[]> {
    return [...this.lignesIndex()];
  }

  /**
   * US-031 CA-2 à CA-5 : épreuves publiées non archivées, avec les seules manifestations et compétitions qui les
   * contiennent et leurs fichiers joints. Un filtre sur l'index, sans calcul métier : seuls des champs publics sont
   * copiés (aucun nom de compte, appareil, numéro de séquence ni commentaire).
   */
  async lirePublic(): Promise<Extract<ReponsePublique, { ok: true }>> {
    const epreuves = this.epreuvesPubliques();
    const competitionsVues = new Set(epreuves.map(({ competitionId }) => competitionId));
    const competitions = [...this.listeCompetitions.obtenir()]
      .filter(({ id }) => competitionsVues.has(id))
      .map(({ id, manifestationId, nom, arme }) => ({ id, manifestationId, nom, arme }));
    const manifestationsVues = new Set(competitions.map(({ manifestationId }) => manifestationId));
    const manifestations = [...this.listeManifestations.obtenir()]
      .filter(({ id }) => manifestationsVues.has(id))
      .map(({ id, nom, debut, fin, lieu }) => ({ id, nom, debut, fin, lieu }));
    const proprietaires = new Set([
      ...epreuves.map(({ id }) => `epreuve:${id}`),
      ...competitions.map(({ id }) => `competition:${id}`),
      ...manifestations.map(({ id }) => `manifestation:${id}`),
    ]);
    // Le nom du compte qui a joint le fichier reste réservé aux organisateurs.
    const fichiers = this.fichiers
      .lister()
      .filter(({ proprietaire, proprietaireId }) => proprietaires.has(`${proprietaire}:${proprietaireId}`))
      .map(({ proprietaire, proprietaireId, sorte, nom, type, taille, ajouteLe }) => ({
        proprietaire,
        proprietaireId,
        sorte,
        nom,
        type,
        taille,
        ajouteLe,
      }));
    return { ok: true, manifestations, competitions, epreuves, fichiers };
  }

  /** US-031 CA-4 : l'épreuve si elle est publiée et non archivée, sinon null (une inconnue répond de même). */
  async lireEpreuvePublique(epreuveId: string): Promise<EpreuvePublique | null> {
    return this.epreuvesPubliques().find(({ id }) => id === epreuveId) ?? null;
  }

  private epreuvesPubliques(): EpreuvePublique[] {
    return this.lignesIndex()
      .map((ligne) => completerResume(ligne))
      .filter((ligne) => estVisibleDuPublic(ligne) && ligne.rattachement?.competitionId)
      .map(({ id, nom, arme, categorie, sexe, date, horaires, lieu, rattachement, statut }) => ({
        id,
        nom,
        arme,
        categorie,
        sexe,
        date,
        horaires,
        lieu,
        competitionId: rattachement.competitionId,
        statut,
      }));
  }

  /** Lecture synchrone de l'index : aucune autre requête ne s'intercale avant l'écriture qui suit. */
  private lignesIndex(): readonly EpreuveIndexee[] {
    return this.index.obtenir();
  }

  /** Lecture complète d'un tableau, avec le nombre de lignes que la base a dû parcourir (CA-4). */
  private lireListe<T>(requete: string): Lecture<T> {
    const curseur = this.ctx.storage.sql.exec<{ contenu: string }>(requete);
    const valeurs = curseur.toArray().map(({ contenu }) => JSON.parse(contenu) as T);
    return { valeurs, lignesLues: curseur.rowsRead };
  }

  /** US-023 CA-1 : manifestations du club, par date de début. */
  async listerManifestations(): Promise<Manifestation[]> {
    return [...this.listeManifestations.obtenir()];
  }

  /** US-023 CA-1 : enregistre une nouvelle manifestation, en version 1. */
  async creerManifestation(donnees: DonneesManifestation, auteur: string): Promise<Manifestation> {
    const manifestation = {
      id: crypto.randomUUID(),
      ...donnees,
      version: 1,
      modifieeLe: Date.now(),
      modifieePar: auteur,
    };
    this.ctx.storage.sql.exec(
      'INSERT INTO manifestations (id, club_id, contenu, version, debut) VALUES (?, ?, ?, ?, ?)',
      manifestation.id,
      this.env.CLUB_ID,
      JSON.stringify(manifestation),
      manifestation.version,
      manifestation.debut,
    );
    this.listeManifestations.invalider();
    return manifestation;
  }

  private lireManifestation(id: string): Manifestation | null {
    const ligne = this.ctx.storage.sql
      .exec<{ contenu: string }>('SELECT contenu FROM manifestations WHERE id = ?', id)
      .toArray()[0];
    return ligne ? (JSON.parse(ligne.contenu) as Manifestation) : null;
  }

  /**
   * US-023 CA-2 : remplace les champs si la demande part de la version courante ; sinon, refus avec la version
   * courante (cas limite : pas d'écrasement silencieux d'une modification concurrente).
   */
  async modifierManifestation(
    id: string,
    { version, ...donnees }: DemandeModificationManifestation,
    auteur: string,
  ): Promise<
    | { ok: true; manifestation: Manifestation }
    | { ok: false; erreur: 'MANIFESTATION_INCONNUE' }
    | { ok: false; erreur: 'MODIFIEE_ENTRE_TEMPS'; manifestation: Manifestation }
  > {
    const courante = this.lireManifestation(id);
    if (!courante) return { ok: false, erreur: 'MANIFESTATION_INCONNUE' };
    if (courante.version !== version) return { ok: false, erreur: 'MODIFIEE_ENTRE_TEMPS', manifestation: courante };
    // US-033 : l'archivage ne se perd pas à la modification des champs.
    const archivage = courante.archivee === undefined ? {} : { archivee: courante.archivee };
    const manifestation = {
      id,
      ...donnees,
      ...archivage,
      version: version + 1,
      modifieeLe: Date.now(),
      modifieePar: auteur,
    };
    this.ctx.storage.sql.exec(
      'UPDATE manifestations SET contenu = ?, version = ?, debut = ? WHERE id = ?',
      JSON.stringify(manifestation),
      manifestation.version,
      manifestation.debut,
      id,
    );
    this.listeManifestations.invalider();
    return { ok: true, manifestation };
  }

  /**
   * US-033 CA-4 : archive ou désarchive la manifestation et toutes ses compétitions, en une seule écriture. Les épreuves
   * s'archivent dans leur journal, sur le PC pilote (ADR-0001) : le serveur ne décide rien à leur place.
   */
  async archiverManifestation(
    id: string,
    archivee: boolean,
    auteur: string,
  ): Promise<
    | { ok: true; manifestation: Manifestation; competitions: Competition[] }
    | { ok: false; erreur: 'MANIFESTATION_INCONNUE' }
  > {
    const courante = this.lireManifestation(id);
    if (!courante) return { ok: false, erreur: 'MANIFESTATION_INCONNUE' };
    const maintenant = Date.now();
    const manifestation: Manifestation = {
      ...courante,
      archivee,
      version: courante.version + 1,
      modifieeLe: maintenant,
      modifieePar: auteur,
    };
    const competitions = (await this.listerCompetitions())
      .filter(({ manifestationId }) => manifestationId === id)
      .map((competition) => ({
        ...competition,
        archivee,
        version: competition.version + 1,
        modifieeLe: maintenant,
        modifieePar: auteur,
      }));
    this.ctx.storage.transactionSync(() => {
      this.ctx.storage.sql.exec(
        'UPDATE manifestations SET contenu = ?, version = ? WHERE id = ?',
        JSON.stringify(manifestation),
        manifestation.version,
        id,
      );
      for (const competition of competitions) {
        this.ctx.storage.sql.exec(
          'UPDATE competitions SET contenu = ?, version = ? WHERE id = ?',
          JSON.stringify(competition),
          competition.version,
          competition.id,
        );
      }
    });
    this.listeManifestations.invalider();
    this.listeCompetitions.invalider();
    return { ok: true, manifestation, competitions };
  }

  /**
   * US-023 CA-5 : supprime une manifestation vide : une compétition qui s'y rattache l'en empêche (ses épreuves sont
   * dans ses compétitions, US-045).
   */
  async supprimerManifestation(
    id: string,
  ): Promise<{ ok: true } | { ok: false; erreur: 'MANIFESTATION_INCONNUE' | 'MANIFESTATION_NON_VIDE' }> {
    if (!this.lireManifestation(id)) return { ok: false, erreur: 'MANIFESTATION_INCONNUE' };
    if (!estVide(id, await this.listerCompetitions())) return { ok: false, erreur: 'MANIFESTATION_NON_VIDE' };
    this.ctx.storage.sql.exec('DELETE FROM manifestations WHERE id = ?', id);
    this.listeManifestations.invalider();
    this.fichiers.effacerDe('manifestation', [id]);
    return { ok: true };
  }

  /**
   * US-042 : la manifestation existe-t-elle, et quelles épreuves de l'index s'y rattachent, directement ou par une de
   * ses compétitions ? Le statut est celui du dernier résumé du pilote (ADR-0016 §3).
   */
  async contenuManifestation(manifestationId: string): Promise<{ existe: boolean; epreuves: EpreuveASupprimer[] }> {
    const competitions = new Set(this.competitionsDe(manifestationId));
    const epreuves = this.lignesIndex()
      .filter(({ rattachement }) => rattachement && competitions.has(rattachement.competitionId))
      .map(({ id, nom, statut }) => ({ id, nom, statut }));
    return { existe: this.lireManifestation(manifestationId) !== null, epreuves };
  }

  /**
   * US-042 : retire la manifestation et ses compétitions, une fois ses épreuves supprimées. Refusée si une épreuve
   * s'y rattache encore (rattachée entre-temps par un PC hors ligne) : la requête suivante la prendra. Une manifestation
   * inconnue donne un succès sans effet.
   */
  async supprimerManifestationEtCompetitions(
    manifestationId: string,
  ): Promise<{ ok: true } | { ok: false; erreur: 'MANIFESTATION_NON_VIDE' }> {
    if (!this.lireManifestation(manifestationId)) return { ok: true };
    const competitions = new Set(this.competitionsDe(manifestationId));
    if (this.lignesIndex().some(({ rattachement }) => rattachement && competitions.has(rattachement.competitionId))) {
      return { ok: false, erreur: 'MANIFESTATION_NON_VIDE' };
    }
    this.fichiers.effacerDe('competition', [...competitions]);
    this.ctx.storage.sql.exec('DELETE FROM competitions WHERE manifestation_id = ?', manifestationId);
    this.listeCompetitions.invalider();
    this.ctx.storage.sql.exec('DELETE FROM manifestations WHERE id = ?', manifestationId);
    this.listeManifestations.invalider();
    this.fichiers.effacerDe('manifestation', [manifestationId]);
    return { ok: true };
  }

  /** US-024 CA-1 : compétitions du club, regroupées par manifestation. */
  async listerCompetitions(): Promise<Competition[]> {
    return [...this.listeCompetitions.obtenir()];
  }

  /** US-024 CA-1 et CA-2 : enregistre une nouvelle compétition, en version 1, dans une manifestation existante. */
  async creerCompetition(
    donnees: DonneesCompetition,
    auteur: string,
  ): Promise<{ ok: true; competition: Competition } | { ok: false; erreur: 'MANIFESTATION_INCONNUE' }> {
    // US-045 CA-2 : une compétition seule (manifestation null) n'a rien à vérifier.
    if (donnees.manifestationId !== null && !this.lireManifestation(donnees.manifestationId)) {
      return { ok: false, erreur: 'MANIFESTATION_INCONNUE' };
    }
    const competition = {
      id: crypto.randomUUID(),
      ...donnees,
      version: 1,
      modifieeLe: Date.now(),
      modifieePar: auteur,
    };
    this.ctx.storage.sql.exec(
      'INSERT INTO competitions (id, club_id, manifestation_id, contenu, version) VALUES (?, ?, ?, ?, ?)',
      competition.id,
      this.env.CLUB_ID,
      competition.manifestationId,
      JSON.stringify(competition),
      competition.version,
    );
    this.listeCompetitions.invalider();
    return { ok: true, competition };
  }

  private lireCompetition(id: string): Competition | null {
    const ligne = this.ctx.storage.sql
      .exec<{ contenu: string }>('SELECT contenu FROM competitions WHERE id = ?', id)
      .toArray()[0];
    return ligne ? (JSON.parse(ligne.contenu) as Competition) : null;
  }

  /**
   * US-024 CA-3 : remplace nom, arme et commentaire si la demande part de la version courante ; sinon, refus avec la
   * version courante. La manifestation ne change pas, et les épreuves rattachées non plus.
   */
  async modifierCompetition(
    id: string,
    { version, ...donnees }: DemandeModificationCompetition,
    auteur: string,
  ): Promise<
    | { ok: true; competition: Competition }
    | { ok: false; erreur: 'COMPETITION_INCONNUE' }
    | { ok: false; erreur: 'MODIFIEE_ENTRE_TEMPS'; competition: Competition }
  > {
    const courante = this.lireCompetition(id);
    if (!courante) return { ok: false, erreur: 'COMPETITION_INCONNUE' };
    if (courante.version !== version) return { ok: false, erreur: 'MODIFIEE_ENTRE_TEMPS', competition: courante };
    const archivage = courante.archivee === undefined ? {} : { archivee: courante.archivee };
    const competition = {
      id,
      manifestationId: courante.manifestationId,
      ...donnees,
      ...archivage,
      version: version + 1,
      modifieeLe: Date.now(),
      modifieePar: auteur,
    };
    this.ctx.storage.sql.exec(
      'UPDATE competitions SET contenu = ?, version = ? WHERE id = ?',
      JSON.stringify(competition),
      competition.version,
      id,
    );
    this.listeCompetitions.invalider();
    return { ok: true, competition };
  }

  /** US-024 CA-5 : supprime une compétition vide. Une épreuve de l'index qui s'y rattache l'en empêche. */
  async supprimerCompetition(
    id: string,
  ): Promise<{ ok: true } | { ok: false; erreur: 'COMPETITION_INCONNUE' | 'COMPETITION_NON_VIDE' }> {
    if (!this.lireCompetition(id)) return { ok: false, erreur: 'COMPETITION_INCONNUE' };
    const epreuves = this.lignesIndex().map(({ rattachement }) => ({ rattachement: rattachement ?? null }));
    if (!estVideCompetition(id, epreuves)) return { ok: false, erreur: 'COMPETITION_NON_VIDE' };
    this.ctx.storage.sql.exec('DELETE FROM competitions WHERE id = ?', id);
    this.listeCompetitions.invalider();
    this.fichiers.effacerDe('competition', [id]);
    return { ok: true };
  }

  /** US-007 CA-1 : date de la dernière connexion par mot de passe. */
  async noterConnexion(id: string, date: number): Promise<void> {
    this.ctx.storage.sql.exec('UPDATE comptes SET derniere_connexion = ? WHERE id = ?', date, id);
  }

  /** Compte d'un e-mail normalisé, ou null s'il n'existe pas (US-003). */
  async compteParEmail(email: string): Promise<CompteStocke | null> {
    return this.lireCompte('email', email);
  }

  /** Compte d'un identifiant de session, ou null s'il a été supprimé depuis (US-003 CA-7). */
  async compteParId(id: string): Promise<CompteStocke | null> {
    return this.lireCompte('id', id);
  }

  /**
   * Remplace le mot de passe (US-010) : nouveau sel et nouveau vérificateur, version suivante, fin du mot de passe
   * temporaire. Renvoie le compte à jour, ou null s'il n'existe plus.
   */
  async changerMotDePasse(id: string, sel: string, verificateur: string): Promise<CompteStocke | null> {
    this.ctx.storage.sql.exec(
      'UPDATE comptes SET sel = ?, verificateur = ?, version_mdp = version_mdp + 1, temporaire = 0 WHERE id = ?',
      sel,
      verificateur,
      id,
    );
    return this.lireCompte('id', id);
  }

  /**
   * US-009 CA-1 : nouveau mot de passe temporaire. La version suivante invalide toutes les sessions de la personne.
   * Renvoie le compte à jour, ou null s'il n'existe pas.
   */
  async reinitialiserMotDePasse(id: string, sel: string, verificateur: string): Promise<CompteStocke | null> {
    this.ctx.storage.sql.exec(
      'UPDATE comptes SET sel = ?, verificateur = ?, version_mdp = version_mdp + 1, temporaire = 1 WHERE id = ?',
      sel,
      verificateur,
      id,
    );
    const compte = this.lireCompte('id', id);
    // US-009 CA-3 : le blocage du compte après trop d'essais (US-004) est levé.
    if (compte) await this.effacerEssaisCompte(compte.email);
    return compte;
  }

  private inserer(compte: NouveauCompte, role: Role, temporaire: boolean): string {
    const id = crypto.randomUUID();
    this.ctx.storage.sql.exec(
      `INSERT INTO comptes (id, club_id, email, nom, role, sel, verificateur, temporaire, cree_le)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      this.env.CLUB_ID,
      compte.email,
      compte.nom,
      role,
      compte.sel,
      compte.verificateur,
      temporaire ? 1 : 0,
      Date.now(),
    );
    return id;
  }

  /** US-133 : les écrans géants du club. */
  listerEcrans(): Ecran[] {
    return this.ctx.storage.sql
      .exec<{ contenu: string }>('SELECT contenu FROM ecrans ORDER BY id')
      .toArray()
      .map(({ contenu }) => JSON.parse(contenu) as Ecran);
  }

  private lireEcran(id: string): Ecran | null {
    const [ligne] = this.ctx.storage.sql
      .exec<{ contenu: string }>('SELECT contenu FROM ecrans WHERE id = ?', id)
      .toArray();
    return ligne ? (JSON.parse(ligne.contenu) as Ecran) : null;
  }

  private ecrireEcran(ecran: Ecran): Ecran {
    this.ctx.storage.sql.exec(
      'INSERT OR REPLACE INTO ecrans (id, contenu) VALUES (?, ?)',
      ecran.id,
      JSON.stringify(ecran),
    );
    return ecran;
  }

  /** CA-2 : deux écrans d'un même propriétaire ne portent pas le même nom. */
  private nomPris(ecran: Pick<Ecran, 'proprietaire' | 'nom'>, sauf?: string): boolean {
    const nom = ecran.nom.toLocaleLowerCase('fr');
    return this.listerEcrans().some(
      (autre) =>
        autre.id !== sauf &&
        autre.proprietaire.type === ecran.proprietaire.type &&
        autre.proprietaire.id === ecran.proprietaire.id &&
        autre.nom.toLocaleLowerCase('fr') === nom,
    );
  }

  /** CA-2 : crée un écran, avec un jeton tiré par le serveur (128 bits). */
  creerEcran(
    demande: DemandeEcran,
  ): { ok: true; ecran: Ecran } | { ok: false; erreur: 'PROPRIETAIRE_INCONNU' | 'NOM_EN_DOUBLE' } {
    const { proprietaire } = demande;
    const existe =
      proprietaire.type === 'manifestation'
        ? this.lireManifestation(proprietaire.id)
        : this.lireCompetition(proprietaire.id);
    if (!existe) return { ok: false, erreur: 'PROPRIETAIRE_INCONNU' };
    if (this.nomPris(demande)) return { ok: false, erreur: 'NOM_EN_DOUBLE' };
    return {
      ok: true,
      ecran: this.ecrireEcran({
        id: crypto.randomUUID(),
        ...demande,
        jeton: jetonEcran(),
        creeLe: Date.now(),
        ouvertLe: null,
        vueImposee: null,
      }),
    };
  }

  /** CA-5 : nouveaux réglages ; une vue imposée sur une épreuve décochée est levée. */
  modifierEcran(
    id: string,
    reglages: ReglagesEcran,
  ): { ok: true; ecran: Ecran } | { ok: false; erreur: 'ECRAN_INCONNU' | 'NOM_EN_DOUBLE' } {
    const ecran = this.lireEcran(id);
    if (!ecran) return { ok: false, erreur: 'ECRAN_INCONNU' };
    if (this.nomPris({ proprietaire: ecran.proprietaire, nom: reglages.nom }, id))
      return { ok: false, erreur: 'NOM_EN_DOUBLE' };
    const vueImposee =
      ecran.vueImposee && reglages.epreuves.includes(ecran.vueImposee.epreuveId) ? ecran.vueImposee : null;
    const modifie = this.ecrireEcran({ ...ecran, ...reglages, vueImposee });
    this.pousserEcran(modifie);
    return { ok: true, ecran: modifie };
  }

  /** CA-5 : supprime un écran ; renvoie ses épreuves (leurs lecteurs sont à fermer), ou null s'il est inconnu. */
  supprimerEcran(id: string): Ecran | null {
    const ecran = this.lireEcran(id);
    if (ecran) {
      this.ctx.storage.sql.exec('DELETE FROM ecrans WHERE id = ?', id);
      this.fermerEcran(id, 'Écran supprimé');
    }
    return ecran;
  }

  /** CA-4 : remplace le jeton ; l'ancien lien ne vaut plus rien. */
  regenererJetonEcran(id: string): Ecran | null {
    const ecran = this.lireEcran(id);
    if (!ecran) return null;
    this.fermerEcran(id, 'Lien régénéré');
    return this.ecrireEcran({ ...ecran, jeton: jetonEcran() });
  }

  /** US-135 : impose une vue à un écran (ou reprend le défilement avec null). */
  imposerVueEcran(id: string, vue: VueImposee | null): Ecran | null {
    const ecran = this.lireEcran(id);
    if (!ecran) return null;
    const modifie = this.ecrireEcran({ ...ecran, vueImposee: vue });
    this.pousserEcran(modifie);
    return modifie;
  }

  /** US-133 CA-1 : les écrans dont la socket de contrôle est ouverte (« Connecté »). */
  ecransConnectes(): string[] {
    const ids = this.ctx
      .getWebSockets()
      .flatMap((socket) => this.ctx.getTags(socket))
      .filter((etiquette) => etiquette.startsWith('ecran:'))
      .map((etiquette) => etiquette.slice('ecran:'.length));
    return [...new Set(ids)];
  }

  /** CA-5 : un écran ouvert reçoit ses nouveaux réglages sans rechargement. */
  private pousserEcran(ecran: Ecran): void {
    const message = messageEcran(ecranPublic(ecran));
    for (const socket of this.ctx.getWebSockets(`ecran:${ecran.id}`)) {
      try {
        socket.send(message);
      } catch {
        // socket en cours de fermeture
      }
    }
  }

  /** CA-4 et CA-5 : un lien régénéré ou un écran supprimé ferme sa socket de contrôle (`4003`). */
  private fermerEcran(id: string, raison: string): void {
    for (const socket of this.ctx.getWebSockets(`ecran:${id}`)) {
      try {
        socket.close(FERMETURES.EXCLUE, raison);
      } catch {
        // déjà fermée
      }
    }
  }

  /**
   * US-134 : socket de contrôle d'un écran, dont le Worker a vérifié le ticket. Elle reçoit aussitôt les réglages, puis
   * chacun de leurs changements ; un écran supprimé entre-temps est fermé (`4003`).
   */
  override async fetch(requete: Request): Promise<Response> {
    const id = new URL(requete.url).searchParams.get('ecran') ?? '';
    const [client, serveur] = Object.values(new WebSocketPair()) as [WebSocket, WebSocket];
    const ecran = this.lireEcran(id);
    if (!ecran) {
      this.ctx.acceptWebSocket(serveur, ['refuse']);
      serveur.close(FERMETURES.EXCLUE, 'Écran inconnu');
      return new Response(null, { status: 101, webSocket: client });
    }
    this.ctx.acceptWebSocket(serveur, [`ecran:${id}`]);
    serveur.send(messageBienvenue(id));
    serveur.send(messageEcran(ecranPublic(ecran)));
    return new Response(null, { status: 101, webSocket: client });
  }

  /** Un écran n'envoie que des pings (réponse automatique) : tout autre message est refusé. */
  override async webSocketMessage(ws: WebSocket): Promise<void> {
    ws.send(messageErreur('TYPE_INTERDIT'));
  }

  override async webSocketClose(ws: WebSocket): Promise<void> {
    try {
      ws.close();
    } catch {
      // déjà fermée
    }
  }

  /**
   * US-134 : un écran présente son jeton ; s'il est le bon, il est noté ouvert et reçoit ses réglages (sans le jeton).
   * Null pour un écran inconnu ou un mauvais jeton.
   */
  ouvrirEcran(id: string, jeton: string, maintenant: number): { ecran: EcranPublic; titre: string } | null {
    const ecran = this.lireEcran(id);
    if (!ecran || ecran.jeton !== jeton) return null;
    const { type, id: proprietaireId } = ecran.proprietaire;
    const proprietaire =
      type === 'manifestation' ? this.lireManifestation(proprietaireId) : this.lireCompetition(proprietaireId);
    return { ecran: ecranPublic(this.ecrireEcran({ ...ecran, ouvertLe: maintenant })), titre: proprietaire?.nom ?? '' };
  }

  private lireCompte(colonne: 'email' | 'id', valeur: string): CompteStocke | null {
    const [ligne] = this.ctx.storage.sql
      .exec<LigneCompte>(`SELECT ${COLONNES} FROM comptes WHERE ${colonne} = ?`, valeur)
      .toArray();
    return ligne ? versCompte(ligne) : null;
  }
}

/** US-133 : jeton d'un écran, 128 bits en base64url (22 caractères). */
function jetonEcran(): string {
  return encoderBase64Url(crypto.getRandomValues(new Uint8Array(16)));
}

function versCompte(ligne: LigneCompte): CompteStocke {
  return {
    ...ligne,
    actif: ligne.actif === 1,
    temporaire: ligne.temporaire === 1,
    avatar: estCouleurAvatar(ligne.avatar) ? ligne.avatar : null,
  };
}
