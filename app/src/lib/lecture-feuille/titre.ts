// US-181 : le titre imprimé de la feuille (« Poule 3 · Piste 2 »), lu sur la photo par reconnaissance de texte
// (Tesseract.js, Apache-2.0, et son modèle français « fast », Apache-2.0), sur le téléphone, sans service en ligne.
// Chargé à la demande (environ 5 Mo, non précachés), seulement quand le QR de la feuille ne dit pas sa poule.
import { createWorker } from 'tesseract.js';
import adresseWorker from 'tesseract.js/dist/worker.min.js?url';
import adresseCoeur from 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url';

/** Part du haut de la photo lue : l'en-tête de la feuille, où est le titre. */
const PART_EN_TETE = 0.25;

const absolue = (adresse: string) => new URL(adresse, location.href).href;

/** Le texte de l'en-tête de la photo (le quart du haut). */
export async function texteDeLEnTete(photo: HTMLCanvasElement): Promise<string> {
  const haut = document.createElement('canvas');
  haut.width = photo.width;
  haut.height = Math.round(photo.height * PART_EN_TETE);
  haut.getContext('2d')!.drawImage(photo, 0, 0, haut.width, haut.height, 0, 0, haut.width, haut.height);
  const lecteur = await createWorker('fra', 1, {
    workerPath: absolue(adresseWorker),
    corePath: absolue(adresseCoeur),
    langPath: absolue('/ocr'),
    gzip: false,
  });
  try {
    const { data } = await lecteur.recognize(haut);
    return data.text;
  } finally {
    await lecteur.terminate();
  }
}
