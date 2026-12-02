// Tests d'intégration de la purge à un an (US-201) : Worker, DO Club et DO Epreuve dans workerd. L'intervalle de purge
// est réglé à 1,5 s (INTERVALLE_PURGE_MS) au lieu d'un jour : l'alarme du club passe pendant le test.
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { unstable_startWorker } from 'wrangler';
import type { Evenement } from '@poule-position/domaine';
import {
  deriverCle,
  preparerCreationCompte,
  preparerDemandeInstallation,
  type CompteResume,
  type Competition,
  type DemandeEnvoi,
  type EpreuveIndexee,
  type Manifestation,
  type ResumeEpreuve,
  type Session,
} from '@poule-position/protocole';

type Worker = Awaited<ReturnType<typeof unstable_startWorker>>;

const CONFIG = fileURLToPath(new URL('../wrangler.toml', import.meta.url).href);
const SECRET_INSTALLATION = 'secret-installation-de-test';
const ADMIN = { email: 'admin@club.fr', nom: 'Admin', motDePasse: 'mot-de-passe-admin' };

let worker: Worker;
let clubId = '';
let jeton = '';

function appeler(methode: string, chemin: string, corps?: unknown, auth: string | null = jeton) {
  return worker.fetch(`http://localhost${chemin}`, {
    method: methode,
    headers: {
      'CF-Connecting-IP': crypto.randomUUID(),
      ...(corps !== undefined && { 'Content-Type': 'application/json' }),
      ...(auth && { Authorization: `Bearer ${auth}` }),
    },
    ...(corps !== undefined && { body: JSON.stringify(corps) }),
  });
}

async function seConnecter(email: string, motDePasse: string): Promise<Session> {
  const { sel } = (await (await appeler('POST', '/session/sel', { email }, null)).json()) as { sel: string };
  const reponse = await appeler('POST', '/session', { email, cle: await deriverCle(motDePasse, sel) }, null);
  expect(reponse.status).toBe(200);
  return (await reponse.json()) as Session;
}

async function creerManifestation(debut: string, fin: string): Promise<string> {
  const reponse = await appeler('POST', '/manifestations', {
    nom: `Manifestation ${fin}`,
    debut,
    fin,
    lieu: null,
    commentaire: null,
  });
  expect(reponse.status).toBe(201);
  return ((await reponse.json()) as { manifestation: Manifestation }).manifestation.id;
}

async function creerCompetition(manifestationId: string | null): Promise<string> {
  const reponse = await appeler('POST', '/competitions', {
    manifestationId,
    nom: 'Compétition',
    arme: 'sabre',
    commentaire: null,
  });
  expect(reponse.status).toBe(201);
  return ((await reponse.json()) as { competition: Competition }).competition.id;
}

/** Épreuve envoyée par un pilote, datée `date`, rattachée à `competitionId` : elle est dans l'index. */
async function epreuve(
  competitionId: string,
  date: string,
  statut: ResumeEpreuve['statut'] = 'terminee',
): Promise<string> {
  const id = crypto.randomUUID();
  const rattachement = { competitionId };
  const nom = `Épreuve ${id.slice(0, 6)}`;
  const champs = { nom, arme: 'sabre' as const, categorie: null, sexe: null, date, lieu: null, rattachement };
  const horaires = { appel: null, scratch: null, debutPoules: null };
  const evenement: Evenement = {
    epreuveId: id,
    clubId,
    seq: 1,
    version: 1,
    date: 1_700_000_000_000,
    auteur: ADMIN.email,
    source: 'clavier',
    type: 'EpreuveCreee',
    donnees: { ...champs, typeEpreuve: 'individuelle', horaires, commentaire: null },
  };
  const lot: DemandeEnvoi = {
    appareilId: 'pc-a',
    depuis: 0,
    evenements: [evenement],
    resume: { ...champs, statut, horaires, publiee: true },
  };
  expect((await appeler('POST', `/epreuves/${id}/evenements`, lot)).status).toBe(200);
  return id;
}

const ids = (elements: { id: string }[]) => elements.map(({ id }) => id);
const manifestations = async () =>
  ids(((await (await appeler('GET', '/manifestations')).json()) as { manifestations: Manifestation[] }).manifestations);
const competitions = async () =>
  ids(((await (await appeler('GET', '/competitions')).json()) as { competitions: Competition[] }).competitions);
const index = async () =>
  (await (await appeler('GET', '/epreuves')).json()) as { epreuves: EpreuveIndexee[]; supprimees: string[] };

beforeAll(async () => {
  clubId = `test-${crypto.randomUUID()}`;
  worker = await unstable_startWorker({
    config: CONFIG,
    bindings: {
      CLUB_ID: { type: 'plain_text', value: clubId },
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

describe('purge à un an (US-201)', () => {
  it('US-201 CA-2 / CA-3 / CA-4 / CA-5 / CA-6 : efface ce qui a plus d’un an, garde le reste', async () => {
    // Plus d'un an : une manifestation (avec une épreuve encore « en cours ») et une compétition seule de 32 épreuves.
    const ancienne = await creerManifestation('2024-03-14', '2024-03-15');
    const ancienneCompetition = await creerCompetition(ancienne);
    const enCours = await epreuve(ancienneCompetition, '2024-03-15', 'enCours');
    const seule = await creerCompetition(null);
    const nombreuses: string[] = [];
    for (let i = 0; i < 32; i++) nombreuses.push(await epreuve(seule, '2024-01-10'));
    // Moins d'un an : rien n'est touché.
    const recente = await creerManifestation('2027-03-14', '2027-03-15');
    const recenteCompetition = await creerCompetition(recente);
    const gardee = await epreuve(recenteCompetition, '2027-03-15');

    // CA-5 : 33 épreuves, plus qu'un passage n'en traite (30) : la purge reprend jusqu'à la fin.
    await expect.poll(async () => (await index()).epreuves.length, { timeout: 20_000, interval: 500 }).toBe(1);
    const apres = await index();
    expect(ids(apres.epreuves)).toEqual([gardee]);
    expect(apres.supprimees).toEqual(expect.arrayContaining([enCours, ...nombreuses]));
    expect(await manifestations()).toEqual([recente]);
    expect(await competitions()).toEqual([recenteCompetition]);
    // CA-4 : la pierre tombale refuse l'épreuve purgée (un PC l'efface de sa copie, US-039 CA-5).
    expect((await appeler('GET', `/epreuves/${enCours}/evenements`)).status).toBe(410);
    // La page publique ne la montre plus.
    const publique = (await (await appeler('GET', '/public', undefined, null)).json()) as {
      epreuves?: { id: string }[];
    };
    expect(JSON.stringify(publique)).not.toContain(enCours);
  });
});

describe('comptes désactivés (US-204)', () => {
  it('US-204 CA-1 / CA-2 / CA-4 : un compte désactivé depuis moins d’un an et l’administrateur restent après la purge', async () => {
    const { demande } = await preparerCreationCompte({ email: 'parti@club.fr', nom: 'Parti', role: 'organisateur' });
    expect((await appeler('POST', '/comptes', demande)).status).toBe(201);
    const comptes = async () =>
      ((await (await appeler('GET', '/comptes')).json()) as { comptes: CompteResume[] }).comptes;
    const parti = (await comptes()).find(({ email }) => email === 'parti@club.fr');
    expect((await appeler('PATCH', `/comptes/${parti?.id}`, { actif: false })).status).toBe(200);
    // Deux passages de purge (1,5 s chacun) : la règle d’un an (domaine, purge.test.ts) ne le touche pas encore.
    await new Promise((fin) => setTimeout(fin, 3500));
    const restants = await comptes();
    expect(restants.map(({ email }) => email).sort()).toEqual([ADMIN.email, 'parti@club.fr']);
    // Réactivé : il reste actif.
    expect((await appeler('PATCH', `/comptes/${parti?.id}`, { actif: true })).status).toBe(200);
    expect((await comptes()).find(({ email }) => email === 'parti@club.fr')?.actif).toBe(true);
  });
});
