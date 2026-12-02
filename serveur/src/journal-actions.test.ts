// Tests d'intégration du journal des actions (US-205) : Worker et DO Club dans workerd. L'intervalle de purge est
// réglé à 1,5 s pour voir la purge automatique écrire dans le journal.
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { unstable_startWorker } from 'wrangler';
import {
  deriverCle,
  preparerChangementMotDePasse,
  preparerCreationCompte,
  preparerDemandeInstallation,
  FAMILLES_JOURNAL,
  requeteJournal,
  type Competition,
  type FiltreJournal,
  type CompteResume,
  type LigneJournal,
  type Manifestation,
  type Session,
} from '@poule-position/protocole';

type Worker = Awaited<ReturnType<typeof unstable_startWorker>>;

const CONFIG = fileURLToPath(new URL('../wrangler.toml', import.meta.url).href);
const SECRET_INSTALLATION = 'secret-installation-de-test';
const ADMIN = { email: 'admin@club.fr', nom: 'Admin', motDePasse: 'mot-de-passe-admin' };
const IP = '203.0.113.42';

let worker: Worker;
let jeton = '';

function appeler(methode: string, chemin: string, corps?: unknown, auth: string | null = jeton) {
  return worker.fetch(`http://localhost${chemin}`, {
    method: methode,
    headers: {
      'CF-Connecting-IP': IP,
      ...(corps !== undefined && { 'Content-Type': 'application/json' }),
      ...(auth && { Authorization: `Bearer ${auth}` }),
    },
    ...(corps !== undefined && { body: JSON.stringify(corps) }),
  });
}

async function connexion(email: string, motDePasse: string) {
  const { sel } = (await (await appeler('POST', '/session/sel', { email }, null)).json()) as { sel: string };
  return appeler('POST', '/session', { email, cle: await deriverCle(motDePasse, sel) }, null);
}

async function seConnecter(email: string, motDePasse: string): Promise<Session> {
  const reponse = await connexion(email, motDePasse);
  expect(reponse.status).toBe(200);
  return (await reponse.json()) as Session;
}

async function journal(avant?: number, auth: string | null = jeton) {
  return appeler('GET', `/journal${avant ? `?avant=${avant}` : ''}`, undefined, auth);
}

async function lignes(): Promise<LigneJournal[]> {
  return ((await (await journal()).json()) as { lignes: LigneJournal[] }).lignes;
}

const resume = (l: LigneJournal) => [l.auteur, l.action, l.cible];

type PageJournal = { lignes: LigneJournal[]; suite: boolean; auteurs: string[] };

async function pageFiltree(filtre: FiltreJournal, avant?: number): Promise<PageJournal> {
  const reponse = await appeler('GET', `/journal${requeteJournal(avant, filtre)}`);
  expect(reponse.status).toBe(200);
  return (await reponse.json()) as PageJournal;
}

beforeAll(async () => {
  worker = await unstable_startWorker({
    config: CONFIG,
    bindings: {
      CLUB_ID: { type: 'plain_text', value: `test-${crypto.randomUUID()}` },
      POIVRE: { type: 'secret_text', value: 'poivre-de-test' },
      SECRET_INSTALLATION: { type: 'secret_text', value: SECRET_INSTALLATION },
      SECRET_SESSION: { type: 'secret_text', value: 'secret-de-session-de-test' },
      INTERVALLE_PURGE_MS: { type: 'plain_text', value: '1500' },
    },
    dev: { server: { port: 0 }, inspector: false, persist: false },
  });
  const installation = await appeler(
    'POST',
    '/installation/administrateur',
    await preparerDemandeInstallation(ADMIN),
    SECRET_INSTALLATION,
  );
  expect(installation.status).toBe(201);
  jeton = (await seConnecter(ADMIN.email, ADMIN.motDePasse)).jeton;
});

afterAll(async () => {
  await worker?.dispose();
});

describe('journal des actions (US-205)', () => {
  it('US-205 CA-1 / CA-3 : les actions réussies sont notées, sans secret ni échec de connexion', async () => {
    // Comptes : création, modification, désactivation, réactivation, réinitialisation, suppression.
    const { demande, motDePasseTemporaire } = await preparerCreationCompte({
      email: 'camille@club.fr',
      nom: 'Camille',
      role: 'organisateur',
    });
    expect((await appeler('POST', '/comptes', demande)).status).toBe(201);
    const comptes = ((await (await appeler('GET', '/comptes')).json()) as { comptes: CompteResume[] }).comptes;
    const camille = comptes.find(({ email }) => email === 'camille@club.fr') as CompteResume;
    expect((await appeler('PATCH', `/comptes/${camille.id}`, { nom: 'Camille M' })).status).toBe(200);
    expect((await appeler('PATCH', `/comptes/${camille.id}`, { actif: false })).status).toBe(200);
    expect((await appeler('PATCH', `/comptes/${camille.id}`, { actif: true })).status).toBe(200);
    // Un échec de connexion n'est pas noté.
    expect((await connexion('camille@club.fr', 'mauvais-mot-de-passe')).status).toBe(401);
    // Invitation : régénérée puis désactivée ; son jeton n'apparaît pas.
    const invitation = (await (await appeler('POST', '/acces/invitation')).json()) as { jeton: string };
    expect((await appeler('DELETE', '/acces/invitation')).status).toBe(200);
    // Manifestation et compétition vides, supprimées ; archivage.
    const creation = await appeler('POST', '/manifestations', {
      nom: 'Grand Week-end',
      debut: '2027-03-14',
      fin: '2027-03-15',
      lieu: null,
      commentaire: null,
    });
    const manifestation = ((await creation.json()) as { manifestation: Manifestation }).manifestation;
    const reponseCompetition = await appeler('POST', '/competitions', {
      manifestationId: null,
      nom: 'Challenge Orpi',
      arme: 'epee',
      commentaire: null,
    });
    const competition = ((await reponseCompetition.json()) as { competition: Competition }).competition;
    expect((await appeler('POST', `/manifestations/${manifestation.id}/archivage`, { archivee: true })).status).toBe(
      200,
    );
    expect((await appeler('DELETE', `/competitions/${competition.id}`)).status).toBe(200);
    expect((await appeler('DELETE', `/manifestations/${manifestation.id}`)).status).toBe(200);
    expect((await appeler('DELETE', `/comptes/${camille.id}`)).status).toBe(200);

    const toutes = await lignes();
    expect(toutes.map(resume).reverse()).toEqual([
      ['Admin', 'connexion', null],
      ['Admin', 'compteCree', 'Camille'],
      ['Admin', 'compteModifie', 'Camille M'],
      ['Admin', 'compteDesactive', 'Camille M'],
      ['Admin', 'compteReactive', 'Camille M'],
      ['Admin', 'invitationRegeneree', null],
      ['Admin', 'invitationDesactivee', null],
      ['Admin', 'manifestationArchivee', 'Grand Week-end'],
      ['Admin', 'competitionSupprimee', 'Challenge Orpi'],
      ['Admin', 'manifestationSupprimee', 'Grand Week-end'],
      ['Admin', 'compteSupprime', 'Camille M'],
    ]);
    const texte = JSON.stringify(toutes);
    for (const secret of [invitation.jeton, IP, motDePasseTemporaire, jeton]) expect(texte).not.toContain(secret);
  });

  it('US-205 CA-5 : par pages de 50, de la plus récente à la plus ancienne ; refusé à un organisateur', async () => {
    for (let i = 0; i < 50; i++) expect((await appeler('POST', '/acces/invitation')).status).toBe(200);
    const premiere = (await (await journal()).json()) as { lignes: LigneJournal[]; suite: boolean };
    expect(premiere.lignes).toHaveLength(50);
    expect(premiere.suite).toBe(true);
    const ids = premiere.lignes.map(({ id }) => id);
    expect([...ids].sort((a, b) => b - a)).toEqual(ids);
    const derniere = premiere.lignes.at(-1)?.id;
    const suivante = (await (await journal(derniere)).json()) as { lignes: LigneJournal[]; suite: boolean };
    expect(suivante.lignes[0]?.id).toBeLessThan(derniere as number);
    expect(suivante.suite).toBe(false);

    const { demande, motDePasseTemporaire } = await preparerCreationCompte({
      email: 'orga@club.fr',
      nom: 'Orga',
      role: 'organisateur',
    });
    expect((await appeler('POST', '/comptes', demande)).status).toBe(201);
    const temporaire = await seConnecter('orga@club.fr', motDePasseTemporaire);
    const { sel } = (await (await appeler('POST', '/session/sel', { email: 'orga@club.fr' }, null)).json()) as {
      sel: string;
    };
    const changement = await preparerChangementMotDePasse(await deriverCle(motDePasseTemporaire, sel), 'mdp-orga-1');
    const orga = (await (
      await appeler('POST', '/compte/mot-de-passe', changement, temporaire.jeton)
    ).json()) as Session;
    const refus = await journal(undefined, orga.jeton);
    expect(refus.status).toBe(403);
    expect(await refus.json()).toMatchObject({ ok: false, erreur: 'ACCES_REFUSE' });
  });

  it('US-205 CA-2 : la purge automatique note ce qu’elle efface', async () => {
    const ancienne = await appeler('POST', '/manifestations', {
      nom: 'Challenge 2024',
      debut: '2024-03-14',
      fin: '2024-03-15',
      lieu: null,
      commentaire: null,
    });
    expect(ancienne.status).toBe(201);
    await expect
      .poll(async () => (await lignes()).find(({ action }) => action === 'purgeManifestation'), { timeout: 10_000 })
      .toMatchObject({ auteur: null, cible: 'Challenge 2024' });
  });

  it('US-207 CA-1 à CA-4 : filtres par auteur, famille d’actions et période, appliqués à tout le journal', async () => {
    // Par auteur : un nom, ou la purge automatique (auteur null).
    const admin = await pageFiltree({ par: 'Admin' });
    expect(admin.lignes.length).toBeGreaterThan(0);
    expect(admin.lignes.every(({ auteur }) => auteur === 'Admin')).toBe(true);
    expect(admin.auteurs).toContain('Admin');
    const purge = await pageFiltree({ par: null });
    expect(purge.lignes.map(({ action }) => action)).toContain('purgeManifestation');
    expect(purge.lignes.every(({ auteur }) => auteur === null)).toBe(true);
    expect((await pageFiltree({ par: 'Personne' })).lignes).toEqual([]);

    // Par famille, avec la pagination : 51 régénérations et 1 désactivation du lien.
    const acces = await pageFiltree({ famille: 'acces' });
    expect(acces.lignes).toHaveLength(50);
    expect(acces.suite).toBe(true);
    expect(acces.lignes.every(({ action }) => (FAMILLES_JOURNAL.acces as readonly string[]).includes(action))).toBe(
      true,
    );
    const suite = await pageFiltree({ famille: 'acces' }, acces.lignes.at(-1)?.id);
    expect(suite.lignes.map(({ action }) => action)).toEqual(['invitationDesactivee', 'invitationRegeneree']);
    expect(suite.suite).toBe(false);
    const comptes = await pageFiltree({ famille: 'comptes', par: 'Admin' });
    expect(comptes.lignes.map(({ action }) => action)).toContain('compteSupprime');
    expect(comptes.lignes.map(({ action }) => action)).not.toContain('connexion');

    // Par période : `du` inclus, `au` exclu.
    const maintenant = Date.now();
    expect((await pageFiltree({ du: maintenant + 3_600_000 })).lignes).toEqual([]);
    expect((await pageFiltree({ au: 1 })).lignes).toEqual([]);
    const periode = await pageFiltree({ du: maintenant - 3_600_000, au: maintenant + 3_600_000, famille: 'purge' });
    expect(periode.lignes.length).toBeGreaterThan(0);
  });
});
