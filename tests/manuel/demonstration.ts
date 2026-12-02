// Club de démonstration des captures du manuel (US-210) : données inventées, jamais de vraie personne ni d'e-mail réel
// (domaine réservé `.test`). Créé par l'API du serveur dédié aux captures, puis ouvert dans le navigateur.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { expect, type Page } from '@playwright/test';
import { deriverCle, preparerDemandeInstallation } from '@poule-position/protocole';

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

/** Installe l'administratrice et crée la manifestation et les compétitions de démonstration ; renvoie son jeton. */
export async function creerClubDemonstration(): Promise<void> {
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
  for (const [nom, arme] of [
    ['Sabre jeunes', 'sabre'],
    ['Épée', 'epee'],
  ] as const) {
    await verifier(
      await appeler('/competitions', { manifestationId: manifestation.id, nom, arme, commentaire: null }, jeton),
      201,
      `Compétition ${nom}`,
    );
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
}

/** Ouvre l'application à la date figée, en mode clair, et connecte l'administratrice. */
export async function connecter(page: Page): Promise<void> {
  await page.clock.setFixedTime(MAINTENANT);
  await page.goto('/connexion');
  await page.getByLabel('E-mail').fill(ADMINISTRATRICE.email);
  await page.getByLabel('Mot de passe', { exact: true }).fill(ADMINISTRATRICE.motDePasse);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/\/organisateur$/, { timeout: 20_000 });
}

/**
 * US-210 CA-1 : enregistre l'écran en WebP dans `app/public/manuel/captures/<nom>.webp`. Chromium convertit lui-même
 * la capture PNG (aucune dépendance) ; animations et curseur sont coupés (CA-4).
 */
export async function capturer(page: Page, nom: string): Promise<void> {
  await page.mouse.move(0, 0);
  const png = await page.screenshot({ animations: 'disabled', caret: 'hide' });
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
