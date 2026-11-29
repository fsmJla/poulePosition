// US-180 : le QR code imprimé sur la feuille de poule, lu sur la photo (bibliothèque jsQR, Apache-2.0, hors ligne). Il
// dit de quelle épreuve et de quelle poule est la feuille.
import jsQR from 'jsqr';

/** Le texte d'un QR code trouvé dans l'image (pixels RGBA), ou null. */
export function texteDuQr(pixels: Uint8ClampedArray, largeur: number, hauteur: number): string | null {
  return jsQR(pixels, largeur, hauteur, { inversionAttempts: 'dontInvert' })?.data ?? null;
}

/**
 * Le QR de la photo : d'abord sur l'image réduite, puis, s'il est trop petit, sur le haut de la photo en pleine
 * résolution (le QR est en haut à droite de la feuille).
 */
export function qrDeLaPhoto(bitmap: ImageBitmap, reduite: HTMLCanvasElement): string | null {
  const lire = (canevas: HTMLCanvasElement) => {
    const contexte = canevas.getContext('2d', { willReadFrequently: true })!;
    const { data } = contexte.getImageData(0, 0, canevas.width, canevas.height);
    return texteDuQr(data, canevas.width, canevas.height);
  };
  const trouve = lire(reduite);
  if (trouve || reduite.width >= bitmap.width) return trouve;
  const haut = document.createElement('canvas');
  const portrait = bitmap.height >= bitmap.width;
  // La feuille peut être photographiée en portrait ou couchée : on lit la moitié où se trouve l'en-tête.
  haut.width = portrait ? bitmap.width : Math.round(bitmap.width / 2);
  haut.height = portrait ? Math.round(bitmap.height / 2) : bitmap.height;
  const contexte = haut.getContext('2d', { willReadFrequently: true })!;
  contexte.drawImage(bitmap, 0, 0, haut.width, haut.height, 0, 0, haut.width, haut.height);
  const enHaut = lire(haut);
  if (enHaut || portrait) return enHaut;
  contexte.drawImage(bitmap, bitmap.width - haut.width, 0, haut.width, haut.height, 0, 0, haut.width, haut.height);
  return lire(haut);
}
