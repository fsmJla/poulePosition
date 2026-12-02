// Tutoriels vidéo du manuel (US-216) : un onglet enregistré par Playwright, un carton de titre au début, et une phrase
// de sous-titre par étape, synchronisée avec l'action, écrite en WebVTT à côté de la vidéo. La vidéo brute (VP8, lourde)
// est recompressée en VP9 par le ffmpeg installé avec Playwright. Les fichiers ne remplacent les précédents qu'une fois
// le scénario réussi : un échec n'écrase rien.
import { execFile } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { mkdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import type { BrowserContext, Page } from '@playwright/test';

export const DOSSIER_VIDEOS = fileURLToPath(new URL('../../app/public/manuel/videos/', import.meta.url));
const DOSSIER_TEMPORAIRE = fileURLToPath(new URL('../../test-results/videos-manuel/', import.meta.url));

/** Tailles d'enregistrement : PC (16:9) ou smartphone. */
export const TAILLES_VIDEO = {
  pc: { width: 1280, height: 720 },
  smartphone: { width: 390, height: 844 },
} as const;
export type FormatVideo = keyof typeof TAILLES_VIDEO;

/** US-216 CA-4 : poids maximal d'un clip. */
export const POIDS_MAX_VIDEO = 5 * 1024 * 1024;

interface Sous {
  debut: number;
  fin: number;
  texte: string;
}

/** Instant WebVTT « mm:ss.mmm » (ou « hh:mm:ss.mmm »). */
export function instantVtt(ms: number): string {
  const total = Math.max(0, Math.round(ms));
  const heures = Math.floor(total / 3_600_000);
  const minutes = Math.floor((total % 3_600_000) / 60_000);
  const secondes = Math.floor((total % 60_000) / 1000);
  const millis = total % 1000;
  const deux = (n: number) => String(n).padStart(2, '0');
  return `${heures > 0 ? `${deux(heures)}:` : ''}${deux(minutes)}:${deux(secondes)}.${String(millis).padStart(3, '0')}`;
}

/** Fichier WebVTT des sous-titres. */
export function fichierVtt(sous: readonly Sous[]): string {
  const repliques = sous.map((s, i) => `${i + 1}\n${instantVtt(s.debut)} --> ${instantVtt(s.fin)}\n${s.texte}\n`);
  return `WEBVTT\n\n${repliques.join('\n')}`;
}

/** Le ffmpeg installé avec les navigateurs de Playwright (il sait encoder en VP9) ; null s'il est introuvable. */
export function cheminFfmpeg(): string | null {
  const racines = [
    process.env.PLAYWRIGHT_BROWSERS_PATH,
    process.env.LOCALAPPDATA ? join(process.env.LOCALAPPDATA, 'ms-playwright') : undefined,
    join(homedir(), '.cache', 'ms-playwright'),
    join(homedir(), 'Library', 'Caches', 'ms-playwright'),
  ].filter((racine): racine is string => racine !== undefined && existsSync(racine));
  for (const racine of racines) {
    for (const dossier of readdirSync(racine).filter((nom) => nom.startsWith('ffmpeg-'))) {
      for (const executable of ['ffmpeg-win64.exe', 'ffmpeg-linux', 'ffmpeg-mac']) {
        const chemin = join(racine, dossier, executable);
        if (existsSync(chemin)) return chemin;
      }
    }
  }
  return null;
}

export class Tutoriel {
  readonly page: Page;
  private readonly debut: number;
  private readonly sous: Sous[] = [];

  private constructor(page: Page) {
    this.page = page;
    this.debut = Date.now();
  }

  /** Ouvre l'onglet enregistré : la vidéo commence ici. */
  static async ouvrir(contexte: BrowserContext): Promise<Tutoriel> {
    return new Tutoriel(await contexte.newPage());
  }

  private maintenant() {
    return Date.now() - this.debut;
  }

  /** Carton de titre, par-dessus la page, pendant 3 s ; il est aussi le premier sous-titre. */
  async titre(titre: string, sousTitre: string): Promise<void> {
    const debut = this.maintenant();
    await this.page.evaluate(
      ([t, s]) => {
        const carton = document.createElement('div');
        carton.id = 'carton-tutoriel';
        carton.style.cssText =
          'position:fixed;inset:0;z-index:99999;display:grid;place-content:center;gap:12px;text-align:center;' +
          'background:#2f4b4a;color:#f7f4ef;font-family:system-ui,sans-serif;padding:24px';
        for (const [texte, style] of [
          ['Poule Position · tutoriel', 'font-size:15px;letter-spacing:.12em;text-transform:uppercase;opacity:.8'],
          [t, 'font-size:34px;font-weight:700'],
          [s, 'font-size:18px;opacity:.9'],
        ] as const) {
          const ligne = document.createElement('div');
          ligne.style.cssText = style;
          ligne.textContent = texte;
          carton.append(ligne);
        }
        document.body.append(carton);
      },
      [titre, sousTitre] as const,
    );
    await this.page.waitForTimeout(3000);
    await this.page.evaluate(() => document.getElementById('carton-tutoriel')?.remove());
    this.sous.push({ debut, fin: this.maintenant(), texte: titre });
  }

  /** Une étape : sa phrase de sous-titre couvre l'action, puis une pause de lecture. */
  async etape(texte: string, action: () => Promise<unknown>, pause = 4000): Promise<void> {
    const debut = this.maintenant();
    await action();
    await this.page.waitForTimeout(pause);
    this.sous.push({ debut, fin: this.maintenant(), texte });
  }

  /** Ferme l'onglet, recompresse la vidéo et range-la avec ses sous-titres sous `nom` (remplace les précédents). */
  async enregistrer(nom: string): Promise<void> {
    const video = this.page.video();
    await this.page.close();
    if (!video) throw new Error('Onglet non enregistré : créez le contexte avec recordVideo.');
    const ffmpeg = cheminFfmpeg();
    if (!ffmpeg) throw new Error('ffmpeg de Playwright introuvable : lancez « npx playwright install chromium ».');
    await mkdir(DOSSIER_TEMPORAIRE, { recursive: true });
    await mkdir(DOSSIER_VIDEOS, { recursive: true });
    const brute = join(DOSSIER_TEMPORAIRE, `${nom}-brute.webm`);
    const compressee = join(DOSSIER_TEMPORAIRE, `${nom}.webm`);
    await video.saveAs(brute);
    await video.delete();
    // VP9 à qualité constante : lisible par Chrome, Edge, Firefox et Safari récents, environ 1 Mo la minute.
    await promisify(execFile)(ffmpeg, [
      ...['-hide_banner', '-loglevel', 'error', '-y', '-i', brute],
      ...['-c:v', 'libvpx-vp9', '-crf', '42', '-b:v', '0', '-deadline', 'good', '-cpu-used', '4', '-row-mt', '1'],
      ...['-an', compressee],
    ]);
    const { size } = await stat(compressee);
    if (size > POIDS_MAX_VIDEO) {
      throw new Error(`${nom}.webm pèse ${Math.round(size / 1024)} Ko : plus de 5 Mo (US-216 CA-4).`);
    }
    await rm(join(DOSSIER_VIDEOS, `${nom}.webm`), { force: true });
    await rename(compressee, join(DOSSIER_VIDEOS, `${nom}.webm`));
    await writeFile(join(DOSSIER_VIDEOS, `${nom}.vtt`), fichierVtt(this.sous));
    await rm(brute, { force: true });
  }
}
