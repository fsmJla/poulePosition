// Tests d'intégration des demandes d'accès par lien d'invitation (US-196 à US-199) : Worker, DO Club et DO Limiteur
// dans workerd, et le faux serveur SMTP local (faux-smtp.ts) qui reçoit réellement les e-mails. Aucun e-mail réel ne
// part. Les tests s'enchaînent dans l'ordre et partagent le club.
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { unstable_startWorker } from 'wrangler';
import {
  deriverCle,
  preparerChangementMotDePasse,
  preparerCreationCompte,
  preparerDemandeInstallation,
  preparerNouveauMotDePasse,
  type Session,
} from '@poule-position/protocole';
import { demarrerFauxSmtp, texteDuMessage, type CourrielRecu, type FauxSmtp } from './faux-smtp';

type Worker = Awaited<ReturnType<typeof unstable_startWorker>>;

const CONFIG = fileURLToPath(new URL('../wrangler.toml', import.meta.url).href);
const SECRET_INSTALLATION = 'secret-installation-de-test';
const ADMIN = { email: 'admin@club.fr', nom: 'Admin', motDePasse: 'mot-de-passe-admin' };
const ORIGINE = 'http://localhost:5280';

let worker: Worker;
let smtp: FauxSmtp;
let jetonAdmin = '';
let jetonOrganisateur = '';

function demarrer(port: number): Promise<Worker> {
  const texte = (value: string) => ({ type: 'plain_text' as const, value });
  return unstable_startWorker({
    config: CONFIG,
    bindings: {
      CLUB_ID: texte(`test-${crypto.randomUUID()}`),
      POIVRE: { type: 'secret_text', value: 'poivre-de-test' },
      SECRET_INSTALLATION: { type: 'secret_text', value: SECRET_INSTALLATION },
      SECRET_SESSION: { type: 'secret_text', value: 'secret-de-session-de-test' },
      SMTP_HOTE: texte('127.0.0.1'),
      SMTP_PORT: texte(String(port)),
      SMTP_UTILISATEUR: texte('no-reply@pessac-escrime.fr'),
      SMTP_MOT_DE_PASSE: texte('mot-de-passe-de-la-boite'),
    },
    dev: { server: { port: 0 }, inspector: false, persist: false },
  });
}

function appeler(chemin: string, corps?: unknown, { jeton = '', methode = 'POST', ip = crypto.randomUUID() } = {}) {
  return worker.fetch(`http://localhost${chemin}`, {
    method: methode,
    headers: {
      ...(corps !== undefined && { 'Content-Type': 'application/json' }),
      Origin: ORIGINE,
      'CF-Connecting-IP': ip,
      ...(jeton && { Authorization: `Bearer ${jeton}` }),
    },
    ...(corps !== undefined && { body: JSON.stringify(corps) }),
  });
}

async function session(email: string, motDePasse: string): Promise<Session> {
  const { sel } = (await (await appeler('/session/sel', { email })).json()) as { sel: string };
  const reponse = await appeler('/session', { email, cle: await deriverCle(motDePasse, sel) });
  expect(reponse.status, email).toBe(200);
  return (await reponse.json()) as Session;
}

/** Crée un compte au mot de passe définitif ; renvoie sa session. */
async function creerActif(email: string, role: 'administrateur' | 'organisateur'): Promise<Session> {
  const { demande, motDePasseTemporaire } = await preparerCreationCompte({ email, nom: email.split('@')[0]!, role });
  const reponse = await appeler('/comptes', demande, { jeton: jetonAdmin });
  expect(reponse.status).toBe(201);
  const temporaire = await session(email, motDePasseTemporaire);
  const { sel } = (await (await appeler('/session/sel', { email })).json()) as { sel: string };
  const changement = await preparerChangementMotDePasse(await deriverCle(motDePasseTemporaire, sel), 'definitif-123');
  const active = await appeler('/compte/mot-de-passe', changement, { jeton: temporaire.jeton });
  expect(active.status).toBe(200);
  return (await active.json()) as Session;
}

async function invitation(methode: 'GET' | 'POST' | 'DELETE', jeton = jetonAdmin) {
  const reponse = await appeler('/acces/invitation', undefined, { jeton, methode });
  return { statut: reponse.status, corps: (await reponse.json()) as { ok: boolean; jeton?: string | null } };
}

beforeAll(async () => {
  smtp = await demarrerFauxSmtp();
  worker = await demarrer(smtp.port);
  const installation = await worker.fetch('http://localhost/installation/administrateur', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${SECRET_INSTALLATION}` },
    body: JSON.stringify(await preparerDemandeInstallation(ADMIN)),
  });
  expect(installation.status).toBe(201);
  jetonAdmin = (await session(ADMIN.email, ADMIN.motDePasse)).jeton;
  jetonOrganisateur = (await creerActif('orga@club.fr', 'organisateur')).jeton;
});

afterAll(async () => {
  await worker?.dispose();
  await smtp?.fermer();
});

describe('lien d’invitation (US-196)', () => {
  it('US-196 CA-1 : le lien est tiré à la première lecture, puis reste le même', async () => {
    const premier = await invitation('GET');
    expect(premier.statut).toBe(200);
    expect(premier.corps.jeton).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect((await invitation('GET')).corps.jeton).toBe(premier.corps.jeton);
  });

  it('US-196 CA-3 : régénérer remplace le lien', async () => {
    const avant = (await invitation('GET')).corps.jeton;
    const regenere = await invitation('POST');
    expect(regenere.statut).toBe(200);
    expect(regenere.corps.jeton).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(regenere.corps.jeton).not.toBe(avant);
    expect((await invitation('GET')).corps.jeton).toBe(regenere.corps.jeton);
  });

  it('US-196 CA-4 : désactiver retire le lien, qui reste absent jusqu’à un nouveau', async () => {
    expect((await invitation('DELETE')).corps).toEqual({ ok: true, jeton: null });
    expect((await invitation('GET')).corps).toEqual({ ok: true, jeton: null });
    const nouveau = await invitation('POST');
    expect(nouveau.corps.jeton).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('US-196 CA-5 : un organisateur reçoit 403, sans session 401', async () => {
    for (const methode of ['GET', 'POST', 'DELETE'] as const) {
      expect((await invitation(methode, jetonOrganisateur)).statut).toBe(403);
      expect((await invitation(methode, '')).statut).toBe(401);
    }
  });

  it('US-196 : CORS de /acces/invitation (méthode DELETE comprise)', async () => {
    const reponse = await worker.fetch('http://localhost/acces/invitation', {
      method: 'OPTIONS',
      headers: { Origin: ORIGINE, 'Access-Control-Request-Method': 'DELETE' },
    });
    expect(reponse.status).toBe(204);
    expect(reponse.headers.get('Access-Control-Allow-Methods')).toContain('DELETE');
  });
});

/** Lien d'invitation actif du club (US-196). */
async function invitationActive(): Promise<string> {
  return (await invitation('GET')).corps.jeton as string;
}

function demanderAcces(corps: { invitation: string; nom: string; email: string }, ip?: string) {
  return appeler('/acces/demande', corps, ip ? { ip } : {});
}

/** Jeton du lien de confirmation d'un e-mail reçu. */
function jetonConfirmation(courriel: CourrielRecu): string {
  const trouve = /\/acces\/confirmation#([A-Za-z0-9_-]{43})/.exec(texteDuMessage(courriel.donnees));
  if (!trouve?.[1]) throw new Error('Aucun lien de confirmation dans l’e-mail');
  return trouve[1];
}

/**
 * E-mails reçus par cette adresse. Ils se comptent par destinataire : chaque confirmation prévient aussi les
 * administrateurs (US-198), après la réponse du Worker.
 */
function recusPour(adresse: string): CourrielRecu[] {
  return smtp.recus.filter((courriel) => courriel.a.includes(`<${adresse}>`));
}

/** Attend qu'au moins `nombre` e-mails soient arrivés à cette adresse ; renvoie le dernier. */
async function attendrePour(adresse: string, nombre: number): Promise<CourrielRecu> {
  const fin = Date.now() + 10_000;
  while (recusPour(adresse).length < nombre) {
    if (Date.now() > fin) throw new Error(`Moins de ${nombre} e-mails reçus par ${adresse}`);
    await new Promise((resolu) => setTimeout(resolu, 50));
  }
  return recusPour(adresse).at(-1) as CourrielRecu;
}

/** Demande un accès et renvoie le jeton de l'e-mail de confirmation reçu. */
async function confirmationPour(email: string, nom = 'Camille Martin'): Promise<string> {
  const avant = recusPour(email).length;
  const reponse = await demanderAcces({ invitation: await invitationActive(), nom, email });
  expect(reponse.status).toBe(200);
  return jetonConfirmation(await attendrePour(email, avant + 1));
}

const confirmer = (jeton: string, route = '/acces/confirmation') => appeler(route, { jeton });

/** Attend un peu, puis vérifie qu'aucun e-mail de plus n'est arrivé à cette adresse. */
async function aucunEmailDePlus(adresse: string, avant: number) {
  await new Promise((resolu) => setTimeout(resolu, 1_500));
  expect(recusPour(adresse)).toHaveLength(avant);
}

describe('demande d’accès et confirmation (US-197)', () => {
  it('US-197 CA-2 : un lien d’invitation régénéré, désactivé ou inconnu est refusé', async () => {
    const ancien = await invitationActive();
    await invitation('POST');
    const corps = { invitation: ancien, nom: 'Camille', email: 'refus@club.fr' };
    const regenere = await demanderAcces(corps);
    expect(regenere.status).toBe(400);
    expect(await regenere.json()).toEqual({ ok: false, erreur: 'INVITATION_INVALIDE' });
    await invitation('DELETE');
    expect((await demanderAcces({ ...corps, invitation: ancien })).status).toBe(400);
    await invitation('POST');
    expect((await demanderAcces({ ...corps, invitation: 'x' })).status).toBe(400);
  });

  it('US-197 CA-3 : la demande répond aussitôt, et l’e-mail de confirmation part avec le lien', async () => {
    const avant = recusPour('camille@gmail.com').length;
    const reponse = await demanderAcces({
      invitation: await invitationActive(),
      nom: ' Camille Martin ',
      email: ' Camille@Gmail.com ',
    });
    expect(reponse.status).toBe(200);
    expect(await reponse.json()).toEqual({ ok: true });
    const courriel = await attendrePour('camille@gmail.com', avant + 1);
    expect(courriel!.a).toEqual(['<camille@gmail.com>']);
    const texte = texteDuMessage(courriel!.donnees);
    expect(texte).toContain('Bonjour Camille Martin,');
    expect(texte).toContain(`${ORIGINE}/acces/confirmation#`);
    expect(texte).toContain('Confirmer mon adresse e-mail');
    expect(texte).toContain('1 heure');
  });

  it('US-197 CA-5 : l’aperçu ne consomme pas le lien ; la confirmation met la demande en attente', async () => {
    const jeton = await confirmationPour('apercu@club.fr', 'Hugo Bernard');
    const apercu = await confirmer(jeton, '/acces/confirmation/apercu');
    expect(apercu.status).toBe(200);
    expect(await apercu.json()).toEqual({ ok: true, nom: 'Hugo Bernard', email: 'apercu@club.fr' });
    expect((await confirmer(jeton, '/acces/confirmation/apercu')).status).toBe(200);
    const confirmation = await confirmer(jeton);
    expect(confirmation.status).toBe(200);
    expect(await confirmation.json()).toEqual({ ok: true });
    // Une demande en attente n'est pas un compte : pas de connexion possible.
    const sel = (await (await appeler('/session/sel', { email: 'apercu@club.fr' })).json()) as { sel: string };
    const connexion = await appeler('/session', {
      email: 'apercu@club.fr',
      cle: await deriverCle('x'.repeat(12), sel.sel),
    });
    expect(connexion.status).toBe(401);
  });

  it('US-197 CA-6 : le lien ne sert qu’une fois, et une nouvelle demande annule le précédent', async () => {
    const premier = await confirmationPour('unique@club.fr');
    const second = await confirmationPour('unique@club.fr');
    const annule = await confirmer(premier);
    expect(annule.status).toBe(400);
    expect(await annule.json()).toEqual({ ok: false, erreur: 'LIEN_INVALIDE' });
    expect((await confirmer(premier, '/acces/confirmation/apercu')).status).toBe(400);
    expect((await confirmer(second)).status).toBe(200);
    expect((await confirmer(second)).status).toBe(400);
  });

  it('US-197 CA-4 : un compte existant reçoit « Vous avez déjà un compte » ; une demande en attente, rien', async () => {
    const avant = recusPour('orga@club.fr').length;
    const reponse = await demanderAcces({ invitation: await invitationActive(), nom: 'Orga', email: 'Orga@club.fr' });
    expect(reponse.status).toBe(200);
    expect(await reponse.json()).toEqual({ ok: true });
    const courriel = await attendrePour('orga@club.fr', avant + 1);
    expect(courriel!.a).toEqual(['<orga@club.fr>']);
    const texte = texteDuMessage(courriel!.donnees);
    expect(texte).toContain('vous avez déjà un compte');
    expect(texte).toContain(`${ORIGINE}/mot-de-passe-oublie`);
    expect(texte).not.toContain('/acces/confirmation#');

    // apercu@club.fr a confirmé sa demande (CA-5) : elle attend un administrateur.
    const avantEnAttente = recusPour('apercu@club.fr').length;
    const enAttente = await demanderAcces({
      invitation: await invitationActive(),
      nom: 'Hugo',
      email: 'apercu@club.fr',
    });
    expect(enAttente.status).toBe(200);
    expect(await enAttente.json()).toEqual({ ok: true });
    await aucunEmailDePlus('apercu@club.fr', avantEnAttente);
  });

  it('US-197 CA-7 : au-delà de 3 demandes dans l’heure, plus aucun e-mail ne part', async () => {
    const avant = recusPour('limite@club.fr').length;
    for (let i = 0; i < 3; i++) await confirmationPour('limite@club.fr');
    const quatrieme = await demanderAcces({ invitation: await invitationActive(), nom: 'X', email: 'limite@club.fr' });
    expect(quatrieme.status).toBe(200);
    await aucunEmailDePlus('limite@club.fr', avant + 3);
  });

  it('US-197 CA-2 / CA-7 : les demandes comptent pour la limite par adresse IP', async () => {
    const ip = crypto.randomUUID();
    const corps = { invitation: await invitationActive(), nom: 'Robot', email: 'robot@club.fr' };
    let statut = 0;
    for (let i = 0; i < 30 && statut !== 429; i++) statut = (await demanderAcces(corps, ip)).status;
    expect(statut).toBe(429);
  });
});

describe('prévenir les administrateurs (US-198)', () => {
  it('US-198 CA-1 : chaque administrateur actif reçoit l’e-mail ; ni les organisateurs ni les comptes désactivés', async () => {
    await creerActif('admin2@club.fr', 'administrateur');
    await creerActif('ancien@club.fr', 'administrateur');
    const comptes = (await (await appeler('/comptes', undefined, { jeton: jetonAdmin, methode: 'GET' })).json()) as {
      comptes: { id: string; email: string }[];
    };
    const idInactif = comptes.comptes.find((compte) => compte.email === 'ancien@club.fr')!.id;
    const desactivation = await appeler(
      `/comptes/${idInactif}`,
      { actif: false },
      { jeton: jetonAdmin, methode: 'PATCH' },
    );
    expect(desactivation.status).toBe(200);

    const avant = Object.fromEntries(
      ['admin@club.fr', 'admin2@club.fr', 'ancien@club.fr', 'orga@club.fr'].map((a) => [a, recusPour(a).length]),
    );
    const jeton = await confirmationPour('nouvelle@club.fr', 'Nina Nouvelle');
    expect((await confirmer(jeton)).status).toBe(200);

    for (const adresse of ['admin@club.fr', 'admin2@club.fr']) {
      const courriel = await attendrePour(adresse, avant[adresse]! + 1);
      const texte = texteDuMessage(courriel.donnees);
      expect(texte).toContain('Nina Nouvelle (nouvelle@club.fr) demande un accès à Poule Position.');
      expect(texte).toContain('Son e-mail est vérifié.');
      expect(texte).toContain('cette personne n’a accès à rien');
      expect(texte).toContain(`Traiter la demande : ${ORIGINE}/comptes`);
    }
    await aucunEmailDePlus('ancien@club.fr', avant['ancien@club.fr']!);
    await aucunEmailDePlus('orga@club.fr', avant['orga@club.fr']!);
  });

  it('US-198 CA-2 : un e-mail qui ne peut pas partir ne bloque ni la confirmation ni les autres administrateurs', async () => {
    const avant = recusPour('admin2@club.fr').length;
    const jeton = await confirmationPour('echec@club.fr', 'Eva Echec');
    smtp.refuser('admin@club.fr');
    const confirmation = await confirmer(jeton);
    expect(confirmation.status).toBe(200);
    expect(await confirmation.json()).toEqual({ ok: true });
    expect(texteDuMessage((await attendrePour('admin2@club.fr', avant + 1)).donnees)).toContain('Eva Echec');
  });

  it('US-198 : un lien de confirmation déjà utilisé ne prévient personne une seconde fois', async () => {
    const jeton = await confirmationPour('une-fois@club.fr');
    const avant = recusPour('admin2@club.fr').length + 1;
    expect((await confirmer(jeton)).status).toBe(200);
    await attendrePour('admin2@club.fr', avant);
    expect((await confirmer(jeton)).status).toBe(400);
    await aucunEmailDePlus('admin2@club.fr', avant);
  });
});

/** Demande confirmée pour cet e-mail ; renvoie son identifiant dans la liste des demandes en attente. */
async function demandeEnAttente(email: string, nom = 'Camille Martin'): Promise<string> {
  expect((await confirmer(await confirmationPour(email, nom))).status).toBe(200);
  const demande = (await listerDemandes()).find((d) => d.email === email);
  if (!demande) throw new Error(`Aucune demande en attente pour ${email}`);
  return demande.id;
}

async function listerDemandes(jeton = jetonAdmin) {
  const reponse = await appeler('/acces/demandes', undefined, { jeton, methode: 'GET' });
  expect(reponse.status).toBe(200);
  return ((await reponse.json()) as { demandes: { id: string; nom: string; email: string; demandeeLe: number }[] })
    .demandes;
}

const accepter = (id: string, role: string, jeton = jetonAdmin) =>
  appeler(`/acces/demandes/${id}/acceptation`, { role }, { jeton });
const refuser = (id: string, jeton = jetonAdmin) =>
  appeler(`/acces/demandes/${id}`, undefined, { jeton, methode: 'DELETE' });

describe('accepter ou refuser une demande (US-199)', () => {
  it('US-199 CA-1 : la liste donne les demandes confirmées seulement, les plus récentes d’abord', async () => {
    await confirmationPour('pas-confirmee@club.fr');
    const id = await demandeEnAttente('liste@club.fr', 'Léa Liste');
    const demandes = await listerDemandes();
    expect(demandes[0]).toMatchObject({ id, nom: 'Léa Liste', email: 'liste@club.fr' });
    expect(demandes[0]!.demandeeLe).toBeGreaterThan(Date.now() - 60_000);
    expect(demandes.some((d) => d.email === 'pas-confirmee@club.fr')).toBe(false);
  });

  it('US-199 CA-2 : accepter crée le compte et envoie le lien de 7 jours, qui ouvre une session', async () => {
    const id = await demandeEnAttente('acceptee@club.fr', 'Ana Acceptée');
    const avant = recusPour('acceptee@club.fr').length;
    const reponse = await accepter(id, 'administrateur');
    expect(reponse.status).toBe(201);
    const { compte } = (await reponse.json()) as { compte: Record<string, unknown> };
    expect(compte).toMatchObject({
      email: 'acceptee@club.fr',
      nom: 'Ana Acceptée',
      role: 'administrateur',
      actif: true,
      temporaire: true,
      derniereConnexion: null,
    });
    expect((await listerDemandes()).some((d) => d.id === id)).toBe(false);

    const courriel = await attendrePour('acceptee@club.fr', avant + 1);
    const texte = texteDuMessage(courriel.donnees);
    expect(texte).toContain('Bonjour Ana Acceptée,');
    expect(texte).toContain('7 jours');
    const jeton = /\/reinitialisation#([A-Za-z0-9_-]{43})/.exec(texte)?.[1];
    expect(jeton).toBeDefined();
    const choix = await appeler(
      '/mot-de-passe-oublie/nouveau',
      await preparerNouveauMotDePasse(jeton!, 'mon-mot-de-passe'),
    );
    expect(choix.status).toBe(200);
    expect(((await choix.json()) as Session).compte).toMatchObject({ role: 'administrateur', temporaire: false });
    expect((await session('acceptee@club.fr', 'mon-mot-de-passe')).compte.email).toBe('acceptee@club.fr');
  });

  it('US-199 CA-3 : refuser supprime la demande et envoie l’e-mail de refus ; on peut redemander', async () => {
    const id = await demandeEnAttente('refusee@club.fr', 'Rémi Refusé');
    const avant = recusPour('refusee@club.fr').length;
    const reponse = await refuser(id);
    expect(reponse.status).toBe(200);
    expect(await reponse.json()).toEqual({ ok: true });
    expect((await listerDemandes()).some((d) => d.id === id)).toBe(false);
    const texte = texteDuMessage((await attendrePour('refusee@club.fr', avant + 1)).donnees);
    expect(texte).toContain('Bonjour Rémi Refusé,');
    expect(texte).toContain('n’a pas été acceptée');
    expect(await confirmationPour('refusee@club.fr')).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('US-199 CA-4 : une demande déjà traitée donne 404 DEMANDE_TRAITEE', async () => {
    const id = await demandeEnAttente('deux-fois@club.fr');
    expect((await accepter(id, 'organisateur')).status).toBe(201);
    const encore = await accepter(id, 'organisateur');
    expect(encore.status).toBe(404);
    expect(await encore.json()).toEqual({ ok: false, erreur: 'DEMANDE_TRAITEE' });
    expect((await refuser(id)).status).toBe(404);
  });

  it('US-199 : un compte créé entre-temps avec le même e-mail donne 409, la demande reste', async () => {
    const id = await demandeEnAttente('doublon@club.fr');
    const { demande } = await preparerCreationCompte({
      email: 'doublon@club.fr',
      nom: 'Doublon',
      role: 'organisateur',
    });
    expect((await appeler('/comptes', demande, { jeton: jetonAdmin })).status).toBe(201);
    const reponse = await accepter(id, 'organisateur');
    expect(reponse.status).toBe(409);
    expect(await reponse.json()).toEqual({ ok: false, erreur: 'EMAIL_DEJA_UTILISE' });
    expect((await listerDemandes()).some((d) => d.id === id)).toBe(true);
    expect((await refuser(id)).status).toBe(200);
  });

  it('US-199 CA-5 : un organisateur reçoit 403 ; un rôle inconnu 400', async () => {
    const id = await demandeEnAttente('droits@club.fr');
    expect((await appeler('/acces/demandes', undefined, { jeton: jetonOrganisateur, methode: 'GET' })).status).toBe(
      403,
    );
    expect((await accepter(id, 'organisateur', jetonOrganisateur)).status).toBe(403);
    expect((await refuser(id, jetonOrganisateur)).status).toBe(403);
    expect((await accepter(id, 'arbitre')).status).toBe(400);
    expect((await listerDemandes()).some((d) => d.id === id)).toBe(true);
  });
});
