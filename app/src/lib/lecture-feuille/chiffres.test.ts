import { describe, expect, it } from 'vitest';
import { chiffreLu, scoresChiffres } from './chiffres';
import vignettes from './vignettes.test.json';

/** 40 chiffres manuscrits de deux vraies feuilles de poule, deux écritures (vignettes 28 × 28, sans nom). */
const jeu = vignettes.map(({ attendu, ort, logits, image }) => ({
  attendu,
  ort,
  logits,
  image: Float32Array.from(atob(image), (c) => c.charCodeAt(0)),
}));

describe('lecture des chiffres manuscrits (US-179)', () => {
  it('le réseau en TypeScript donne les mêmes scores que le moteur ONNX de référence', () => {
    for (const { image, logits } of jeu) {
      scoresChiffres(image).forEach((score, k) => expect(score).toBeCloseTo(logits[k]!, 1));
    }
  });

  it('CA-2 : au moins 38 chiffres sur 40 lus juste, parmi les touches possibles (0 à 5)', () => {
    const justes = jeu.filter(({ image, attendu }) => chiffreLu(image, 5) === attendu).length;
    expect(justes).toBeGreaterThanOrEqual(38);
  });
});
