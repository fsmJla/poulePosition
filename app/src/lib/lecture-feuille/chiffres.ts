// US-179 : reconnaissance d'un chiffre manuscrit, entièrement dans le navigateur (hors ligne, sans service payant).
// Réseau MNIST du « ONNX Model Zoo » (mnist-12, licence Apache 2.0), poids extraits dans `mnist.json` (32 Ko) :
// convolution 5 × 5 (8 filtres), ReLU, max 2 × 2, convolution 5 × 5 (16 filtres), ReLU, max 3 × 3, couche dense 256 → 10.
// L'image d'entrée fait 28 × 28, encre claire (0 à 255) sur fond noir, chiffre centré dans 20 × 20, comme MNIST.
import poids from './mnist.json';

const decoder = (base64: string): Float32Array => {
  const binaire = atob(base64);
  const octets = new Uint8Array(binaire.length);
  for (let i = 0; i < binaire.length; i += 1) octets[i] = binaire.charCodeAt(i);
  return new Float32Array(octets.buffer);
};

let reseau: Record<keyof typeof poids, Float32Array> | null = null;
const charger = () =>
  (reseau ??= Object.fromEntries(Object.entries(poids).map(([cle, valeur]) => [cle, decoder(valeur)])) as Record<
    keyof typeof poids,
    Float32Array
  >);

/** Convolution 5 × 5, rembourrage « SAME » (2 de chaque côté), suivie du biais et de ReLU. */
function convolution(
  entree: Float32Array,
  canaux: number,
  cote: number,
  filtres: Float32Array,
  biais: Float32Array,
  sorties: number,
): Float32Array {
  const sortie = new Float32Array(sorties * cote * cote);
  for (let f = 0; f < sorties; f += 1) {
    for (let y = 0; y < cote; y += 1) {
      for (let x = 0; x < cote; x += 1) {
        let somme = biais[f]!;
        for (let c = 0; c < canaux; c += 1) {
          for (let ky = 0; ky < 5; ky += 1) {
            const yy = y + ky - 2;
            if (yy < 0 || yy >= cote) continue;
            for (let kx = 0; kx < 5; kx += 1) {
              const xx = x + kx - 2;
              if (xx < 0 || xx >= cote) continue;
              somme += entree[(c * cote + yy) * cote + xx]! * filtres[((f * canaux + c) * 5 + ky) * 5 + kx]!;
            }
          }
        }
        sortie[(f * cote + y) * cote + x] = Math.max(0, somme);
      }
    }
  }
  return sortie;
}

/** Maximum par blocs `pas` × `pas`, sans rembourrage. */
function maximum(entree: Float32Array, canaux: number, cote: number, pas: number): Float32Array {
  const reduit = Math.floor(cote / pas);
  const sortie = new Float32Array(canaux * reduit * reduit);
  for (let c = 0; c < canaux; c += 1) {
    for (let y = 0; y < reduit; y += 1) {
      for (let x = 0; x < reduit; x += 1) {
        let max = -Infinity;
        for (let dy = 0; dy < pas; dy += 1) {
          for (let dx = 0; dx < pas; dx += 1) {
            max = Math.max(max, entree[(c * cote + y * pas + dy) * cote + x * pas + dx]!);
          }
        }
        sortie[(c * reduit + y) * reduit + x] = max;
      }
    }
  }
  return sortie;
}

/** Les scores (non normalisés) des chiffres 0 à 9 pour une image 28 × 28. */
export function scoresChiffres(image: Float32Array): number[] {
  const r = charger();
  const c1 = maximum(convolution(image, 1, 28, r.conv1, r.biais1, 8), 8, 28, 2);
  const c2 = maximum(convolution(c1, 8, 14, r.conv2, r.biais2, 16), 16, 14, 3);
  return Array.from({ length: 10 }, (_, k) => {
    let somme = r.biais3[k]!;
    for (let i = 0; i < 256; i += 1) somme += c2[i]! * r.dense[i * 10 + k]!;
    return somme;
  });
}

/** Le chiffre le plus probable parmi 0 à `max` (les touches d'un match). */
export function chiffreLu(image: Float32Array, max: number): number {
  const scores = scoresChiffres(image).slice(0, max + 1);
  return scores.indexOf(Math.max(...scores));
}
