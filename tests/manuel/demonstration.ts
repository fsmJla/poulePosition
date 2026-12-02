// Club de démonstration des captures du manuel (US-210) : données inventées, jamais de vraie personne ni d'e-mail réel
// (domaine réservé `.test`). Créé par l'API du serveur dédié aux captures, puis complété dans le navigateur, qui est le
// PC pilote des épreuves.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { expect, type Locator, type Page } from '@playwright/test';
import { deriverCle, preparerCreationCompte, preparerDemandeInstallation } from '@poule-position/protocole';

export const PORT_SERVEUR_MANUEL = 8793;
export const PORT_APP_MANUEL = 4283;
export const SECRET_INSTALLATION_MANUEL = 'installation-manuel';
const SERVEUR = `http://localhost:${PORT_SERVEUR_MANUEL}`;

/** Administratrice fictive du club de démonstration. */
export const ADMINISTRATRICE = {
  email: 'claire.martin@club-demonstration.test',
  nom: 'Claire Martin',
  motDePasse: 'demonstration-du-manuel',
};

/** US-210 CA-4 : date et heure figées de toutes les captures (une semaine avant le week-end de démonstration). */
export const MAINTENANT = new Date('2027-03-06T10:00:00+01:00');

/** Formats des captures : PC (1280 × 800) ou smartphone (390 × 844). */
export const FORMATS = {
  pc: { width: 1280, height: 800 },
  smartphone: { width: 390, height: 844 },
} as const;
export type Format = keyof typeof FORMATS;

const DOSSIER_CAPTURES = fileURLToPath(new URL('../../app/public/manuel/captures/', import.meta.url));

async function appeler(chemin: string, corps: unknown, jeton?: string): Promise<Response> {
  return fetch(`${SERVEUR}${chemin}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: `http://localhost:${PORT_APP_MANUEL}`,
      ...(jeton && { Authorization: `Bearer ${jeton}` }),
    },
    body: JSON.stringify(corps),
  });
}

async function verifier(reponse: Response, attendu: number, quoi: string): Promise<unknown> {
  if (reponse.status !== attendu) throw new Error(`${quoi} : ${reponse.status} ${await reponse.text()}`);
  return reponse.json();
}

/** Identifiants des éléments du club de démonstration créés par l'API. */
export interface ClubDemonstration {
  manifestation: string;
  sabreJeunes: string;
  epee: string;
  /** Session de l'administratrice, pour les données ajoutées en cours de route (US-214). */
  jeton: string;
}

/** Installe l'administratrice et crée la manifestation et les compétitions de démonstration. */
export async function creerClubDemonstration(): Promise<ClubDemonstration> {
  await verifier(
    await appeler(
      '/installation/administrateur',
      await preparerDemandeInstallation(ADMINISTRATRICE),
      SECRET_INSTALLATION_MANUEL,
    ),
    201,
    'Installation du club de démonstration',
  );
  const { sel } = (await verifier(await appeler('/session/sel', { email: ADMINISTRATRICE.email }), 200, 'Sel')) as {
    sel: string;
  };
  const { jeton } = (await verifier(
    await appeler('/session', { email: ADMINISTRATRICE.email, cle: await deriverCle(ADMINISTRATRICE.motDePasse, sel) }),
    200,
    'Connexion',
  )) as { jeton: string };
  const { manifestation } = (await verifier(
    await appeler(
      '/manifestations',
      {
        nom: 'Week-end des Championnats',
        debut: '2027-03-13',
        fin: '2027-03-14',
        lieu: 'Salle d’armes du Bourg',
        commentaire: null,
      },
      jeton,
    ),
    201,
    'Manifestation',
  )) as { manifestation: { id: string } };
  const ids: string[] = [];
  for (const [nom, arme] of [
    ['Sabre jeunes', 'sabre'],
    ['Épée', 'epee'],
  ] as const) {
    const { competition } = (await verifier(
      await appeler('/competitions', { manifestationId: manifestation.id, nom, arme, commentaire: null }, jeton),
      201,
      `Compétition ${nom}`,
    )) as { competition: { id: string } };
    ids.push(competition.id);
  }
  await verifier(
    await appeler(
      '/competitions',
      { manifestationId: null, nom: 'Challenge de Noël', arme: 'fleuret', commentaire: null },
      jeton,
    ),
    201,
    'Compétition seule',
  );
  // US-214 : un second compte, organisateur fictif.
  const { demande } = await preparerCreationCompte({
    email: 'hugo.bernard@club-demonstration.test',
    nom: 'Hugo Bernard',
    role: 'organisateur',
  });
  await verifier(await appeler('/comptes', demande, jeton), 201, 'Compte organisateur');
  return { manifestation: manifestation.id, sabreJeunes: ids[0] as string, epee: ids[1] as string, jeton };
}

/**
 * US-214 : une manifestation passée, dont la date de purge tombe dans les 30 jours de la date figée : l'accueil
 * l'annonce. Côté serveur (date réelle), elle a moins d'un an : la purge automatique ne l'efface pas.
 */
export async function creerManifestationBientotPurgee(jeton: string): Promise<void> {
  const { manifestation } = (await verifier(
    await appeler(
      '/manifestations',
      { nom: 'Tournoi de printemps', debut: '2026-03-21', fin: '2026-03-22', lieu: null, commentaire: null },
      jeton,
    ),
    201,
    'Manifestation bientôt purgée',
  )) as { manifestation: { id: string } };
  await verifier(
    await appeler(
      '/competitions',
      { manifestationId: manifestation.id, nom: 'Sabre', arme: 'sabre', commentaire: null },
      jeton,
    ),
    201,
    'Compétition bientôt purgée',
  );
}

/** Tireuses inventées de l'épreuve de démonstration (nom, prénom, club fictif). */
export const TIREUSES_DEMONSTRATION: readonly (readonly [string, string, string])[] = [
  ['ARNAUD', 'Lina', 'CE Bourg'],
  ['BERTIN', 'Zoé', 'AS Vallon'],
  ['CHARRIER', 'Inès', 'Lames du Lac'],
  ['DELORME', 'Maëlle', 'CE Bourg'],
  ['ESNAULT', 'Camille', 'Cercle des Pins'],
  ['FAVIER', 'Jade', 'AS Vallon'],
  ['GUILLOU', 'Léonie', 'Lames du Lac'],
  ['HERVÉ', 'Nora', 'Cercle des Pins'],
  ['JOUBERT', 'Lou', 'CE Bourg'],
  ['LAMBERT', 'Rose', 'AS Vallon'],
  ['MARCHAND', 'Alice', 'Lames du Lac'],
  ['NOËL', 'Clara', 'Cercle des Pins'],
  ['PERRIN', 'Emma', 'CE Bourg'],
  ['RENAUD', 'Margot', 'AS Vallon'],
  ['SAUNIER', 'Anna', 'Lames du Lac'],
  ['VIDAL', 'Mila', 'Cercle des Pins'],
];

/** Fichier d'inscription XML (format Engarde / BellePoule) des tireuses de démonstration. */
export function fichierInscription() {
  const echapper = (texte: string) => texte.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  const lignes = TIREUSES_DEMONSTRATION.map(
    ([nom, prenom, club], i) =>
      `<Tireur ID="${i + 1}" Nom="${echapper(nom)}" Prenom="${echapper(prenom)}" Sexe="F" ` +
      `Licence="8${String(i + 1).padStart(5, '0')}" Club="${echapper(club)}" Classement="${i + 1}" />`,
  );
  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n<BaseCompetitionIndividuelle Arme="S" Sexe="F" Categorie="M15"><Tireurs>\n' +
    `${lignes.join('\n')}\n</Tireurs></BaseCompetitionIndividuelle>\n`;
  return { name: 'inscription.xml', mimeType: 'text/xml', buffer: Buffer.from(xml, 'utf-8') };
}

/**
 * Ouvre l'application en mode clair et connecte l'administratrice ; à la date figée pour les captures, à la date du jour
 * pour les vidéos (US-216), où les onglets suivants doivent retrouver la session.
 */
export async function connecter(page: Page, figer = true): Promise<void> {
  if (figer) await page.clock.setFixedTime(MAINTENANT);
  await page.goto('/connexion');
  await page.getByLabel('E-mail').fill(ADMINISTRATRICE.email);
  await page.getByLabel('Mot de passe', { exact: true }).fill(ADMINISTRATRICE.motDePasse);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/\/organisateur$/, { timeout: 20_000 });
}

/**
 * US-210 CA-1 : enregistre l'écran en WebP dans `app/public/manuel/captures/<nom>.webp`. Chromium convertit lui-même
 * la capture PNG (aucune dépendance) ; animations et curseur sont coupés (CA-4). Avec une cible, seule cette partie de
 * la page est capturée ; sinon, l'écran depuis le haut de la page.
 */
export async function capturer(page: Page, nom: string, cible?: Locator): Promise<void> {
  await page.mouse.move(0, 0);
  const options = { animations: 'disabled', caret: 'hide' } as const;
  if (!cible) await page.evaluate(() => window.scrollTo(0, 0));
  const png = cible ? await cible.screenshot(options) : await page.screenshot(options);
  const webp = await page.evaluate(async (base64) => {
    const octets = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const image = await createImageBitmap(new Blob([octets], { type: 'image/png' }));
    const toile = new OffscreenCanvas(image.width, image.height);
    toile.getContext('2d')?.drawImage(image, 0, 0);
    const blob = await toile.convertToBlob({ type: 'image/webp', quality: 0.85 });
    const tampon = new Uint8Array(await blob.arrayBuffer());
    let texte = '';
    for (const octet of tampon) texte += String.fromCharCode(octet);
    return btoa(texte);
  }, png.toString('base64'));
  await writeFile(`${DOSSIER_CAPTURES}${nom}.webp`, Buffer.from(webp, 'base64'));
}
