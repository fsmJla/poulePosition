// US-179 : lecture d'une feuille de poule photographiée, dans le navigateur, hors ligne : OpenCV (chargé à la demande)
// trouve les cases de score et la grille et les redresse ; le réseau MNIST (`chiffres.ts`) lit les chiffres. Les
// règles de la poule (alertes, victoire au temps) sont dans le domaine (`scoresDeLaFeuille`).
import { ordreDesMatchs, type LectureMatch } from '@poule-position/domaine';
import adresseOpenCv from '@techstark/opencv-js/dist/opencv.js?url';
import { chiffreLu } from './chiffres';
import { cadresUniques, grilleRangee, pairesDansLOrdre, type Cadre } from './geometrie';

/** Une image en niveaux de gris (un octet par pixel). */
export interface ImageGrise {
  largeur: number;
  hauteur: number;
  pixels: Uint8Array;
}

/** Ce que la lecture donne pour un match : la lecture, et la zone de ses deux cases sur la photo (pour la vérification). */
export interface MatchLu extends LectureMatch {
  zone: { x: number; y: number; largeur: number; hauteur: number };
}

export type ResultatLecture = { ok: true; matchs: MatchLu[] } | { ok: false; erreur: 'FEUILLE_ILLISIBLE' };

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- OpenCV.js n'a pas de types utilisables ici.
type Cv = any;

/**
 * Le module OpenCV.js, initialisé. Il est chargé par une balise de script (fichier à part, non précaché) : l'importer
 * comme un module ferait boucler la page, car il est « thenable » et se résout en lui-même.
 */
export async function chargerOpenCv(): Promise<{ cv: Cv }> {
  const fenetre = window as unknown as { cv?: Cv };
  if (!fenetre.cv) {
    await new Promise<void>((ok, ko) => {
      const script = document.createElement('script');
      script.src = adresseOpenCv;
      script.async = true;
      script.onload = () => ok();
      script.onerror = () => ko(new Error('OpenCV indisponible'));
      document.head.append(script);
    });
  }
  // L'initialisation (WebAssembly) se termine après le chargement : on attend que ses fonctions existent.
  for (let essai = 0; essai < 600 && !fenetre.cv?.Mat; essai += 1) await new Promise((ok) => setTimeout(ok, 50));
  if (!fenetre.cv?.Mat) throw new Error('OpenCV non initialisé');
  // Emballé : renvoyé seul depuis une fonction asynchrone, ce « thenable » ferait boucler la page.
  return { cv: fenetre.cv };
}

/** Les cadres quadrilatères de la photo dont la taille (relative à la largeur) et les proportions conviennent. */
function cadres(cv: Cv, gris: Cv, taille: [number, number], proportions: [number, number]): Cadre[] {
  const seuil = new cv.Mat();
  cv.adaptiveThreshold(gris, seuil, 255, cv.ADAPTIVE_THRESH_MEAN_C, cv.THRESH_BINARY_INV, 31, 10);
  const contours = new cv.MatVector();
  const hierarchie = new cv.Mat();
  cv.findContours(seuil, contours, hierarchie, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE);
  const trouves: Cadre[] = [];
  for (let i = 0; i < contours.size(); i += 1) {
    const contour = contours.get(i);
    const approx = new cv.Mat();
    cv.approxPolyDP(contour, approx, 0.04 * cv.arcLength(contour, true), true);
    if (approx.rows === 4 && cv.isContourConvex(approx)) {
      const r = cv.boundingRect(approx);
      const rapport = r.width / r.height;
      const relative = r.width / gris.cols;
      if (rapport > proportions[0] && rapport < proportions[1] && relative > taille[0] && relative < taille[1]) {
        const coins = [0, 1, 2, 3].map((k) => ({ x: approx.data32S[2 * k], y: approx.data32S[2 * k + 1] }));
        trouves.push({ x: r.x, y: r.y, largeur: r.width, hauteur: r.height, coins });
      }
    }
    approx.delete();
    contour.delete();
  }
  seuil.delete();
  contours.delete();
  hierarchie.delete();
  return trouves;
}

/** L'intérieur d'un cadre, redressé, puis le chiffre centré en 28 × 28 comme MNIST (encre claire sur fond noir). */
function vignette(cv: Cv, gris: Cv, cadre: Cadre): Float32Array {
  const parY = [...cadre.coins].sort((a, b) => a.y - b.y);
  const [hg, hd] = parY.slice(0, 2).sort((a, b) => a.x - b.x);
  const [bg, bd] = parY.slice(2).sort((a, b) => a.x - b.x);
  const T = 80;
  const marge = 9;
  const source = cv.matFromArray(4, 1, cv.CV_32FC2, [hg!.x, hg!.y, hd!.x, hd!.y, bd!.x, bd!.y, bg!.x, bg!.y]);
  const cible = cv.matFromArray(4, 1, cv.CV_32FC2, [0, 0, T, 0, T, T, 0, T]);
  const M = cv.getPerspectiveTransform(source, cible);
  const redresse = new cv.Mat();
  cv.warpPerspective(gris, redresse, M, new cv.Size(T, T));
  const interieur = redresse.roi(new cv.Rect(marge, marge, T - 2 * marge, T - 2 * marge));
  const encre = new cv.Mat();
  cv.threshold(interieur, encre, 0, 255, cv.THRESH_BINARY_INV + cv.THRESH_OTSU);
  const contours = new cv.MatVector();
  const h = new cv.Mat();
  cv.findContours(encre, contours, h, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
  let [x0, y0, x1, y1] = [Infinity, Infinity, -1, -1];
  for (let i = 0; i < contours.size(); i += 1) {
    const r = cv.boundingRect(contours.get(i));
    if (r.width * r.height < 12) continue;
    x0 = Math.min(x0, r.x);
    y0 = Math.min(y0, r.y);
    x1 = Math.max(x1, r.x + r.width);
    y1 = Math.max(y1, r.y + r.height);
  }
  const sortie = new Float32Array(28 * 28);
  if (x1 > 0) {
    const boite = encre.roi(new cv.Rect(x0, y0, x1 - x0, y1 - y0));
    const echelle = 20 / Math.max(x1 - x0, y1 - y0);
    const w = Math.max(1, Math.round((x1 - x0) * echelle));
    const hh = Math.max(1, Math.round((y1 - y0) * echelle));
    const petit = new cv.Mat();
    cv.resize(boite, petit, new cv.Size(w, hh), 0, 0, cv.INTER_AREA);
    const ox = Math.floor((28 - w) / 2);
    const oy = Math.floor((28 - hh) / 2);
    for (let y = 0; y < hh; y += 1)
      for (let x = 0; x < w; x += 1) sortie[(oy + y) * 28 + ox + x] = petit.ucharPtr(y, x)[0];
    petit.delete();
    boite.delete();
  }
  [source, cible, M, redresse, interieur, encre, contours, h].forEach((m) => m.delete());
  return sortie;
}

/**
 * US-179 CA-1 à CA-3 : lit une feuille de poule de `taille` tireurs en `touches` touches : pour chaque match, dans l'ordre
 * de la feuille, les deux cases lues et les touches du perdant lues dans la grille. `FEUILLE_ILLISIBLE` si les cases de
 * l'ordre des matchs ne sont pas toutes trouvées (photo floue, coupée, de travers).
 */
export function lireFeuille(cv: Cv, image: ImageGrise, taille: number, touches: number): ResultatLecture {
  const gris = new cv.Mat(image.hauteur, image.largeur, cv.CV_8UC1);
  gris.data.set(image.pixels);
  try {
    const paires = pairesDansLOrdre(cadresUniques(cadres(cv, gris, [0.02, 0.05], [0.65, 1.5])));
    const attendus = (taille * (taille - 1)) / 2;
    if (paires.length !== attendus) return { ok: false, erreur: 'FEUILLE_ILLISIBLE' };
    const grille = grilleRangee(cadresUniques(cadres(cv, gris, [0.04, 0.08], [0.95, 1.7]), 0.4), taille);
    const ordre = ordreDesMatchs(taille);
    const matchs = paires.map(([a, b], i): MatchLu => {
      const lus = [chiffreLu(vignette(cv, gris, a), touches), chiffreLu(vignette(cv, gris, b), touches)] as const;
      // CA-3 : la grille donne les touches du perdant, dans sa ligne et la colonne du vainqueur.
      const [pa, pb] = ordre[i]!;
      const [perdant, gagnant] = lus[0] < lus[1] ? [pa, pb] : [pb, pa];
      const cellule = lus[0] === lus[1] ? undefined : grille[perdant - 1]?.[gagnant - 1];
      const zone = {
        x: Math.max(0, a.x - 4),
        y: Math.max(0, Math.min(a.y, b.y) - 4),
        largeur: b.x + b.largeur - a.x + 8,
        hauteur: Math.max(a.hauteur, b.hauteur) + 8,
      };
      return { lus, zone, grillePerdant: cellule ? chiffreLu(vignette(cv, gris, cellule), touches - 1) : null };
    });
    return { ok: true, matchs };
  } finally {
    gris.delete();
  }
}
