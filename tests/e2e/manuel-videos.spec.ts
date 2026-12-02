// US-216 : les tutoriels vidéo produits par `npm run manuel:videos` sont dans le dépôt : six clips, chacun avec ses
// sous-titres WebVTT, de moins de 5 Mo. Vérifie les fichiers, sans navigateur.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

const DOSSIER = fileURLToPath(new URL('../../app/public/manuel/videos/', import.meta.url));
const TUTORIELS = [
  'creer-competition',
  'emargement-poules',
  'saisie-table',
  'guide-arbitre',
  'tableau',
  'ecran-direct',
];

test('US-216 CA-1 / CA-2 / CA-4 : six clips WebM de moins de 5 Mo, chacun avec ses sous-titres', () => {
  test.skip(test.info().project.name !== 'pc', 'Vérification de fichiers : une fois suffit');
  const fichiers = readdirSync(DOSSIER);
  expect(fichiers.filter((nom) => nom.endsWith('.webm')).sort()).toEqual(TUTORIELS.map((n) => `${n}.webm`).sort());
  for (const nom of TUTORIELS) {
    const video = readFileSync(`${DOSSIER}${nom}.webm`);
    // Signature EBML des fichiers WebM.
    expect(video.subarray(0, 4).toString('hex'), nom).toBe('1a45dfa3');
    expect(statSync(`${DOSSIER}${nom}.webm`).size, nom).toBeLessThan(5 * 1024 * 1024);
  }
});

test('US-216 CA-3 : les sous-titres ouvrent par un carton de titre, puis une phrase par étape', () => {
  test.skip(test.info().project.name !== 'pc', 'Vérification de fichiers : une fois suffit');
  for (const nom of TUTORIELS) {
    const vtt = readFileSync(`${DOSSIER}${nom}.vtt`, 'utf-8');
    expect(vtt.startsWith('WEBVTT\n'), nom).toBe(true);
    const repliques = [...vtt.matchAll(/^(\d\d:\d\d\.\d{3}) --> (\d\d:\d\d\.\d{3})$/gm)];
    expect(repliques.length, nom).toBeGreaterThanOrEqual(5);
    // Le carton de titre ouvre le clip (dès sa première seconde).
    expect((repliques[0]?.[1] as string) < '00:01.000', nom).toBe(true);
    // Les répliques se suivent sans se chevaucher.
    for (let i = 1; i < repliques.length; i++) {
      expect((repliques[i]?.[1] as string) >= (repliques[i - 1]?.[2] as string), nom).toBe(true);
    }
  }
});
