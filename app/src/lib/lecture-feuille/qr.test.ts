import qrcode from 'qrcode-generator';
import { describe, expect, it } from 'vitest';
import { texteDuQr } from './qr';

/** Un QR code dessiné en pixels RGBA, noir sur blanc, `module` pixels par module, avec sa marge. */
function image(texte: string, module = 4) {
  const qr = qrcode(0, 'M');
  qr.addData(texte);
  qr.make();
  const cote = (qr.getModuleCount() + 8) * module;
  const pixels = new Uint8ClampedArray(cote * cote * 4).fill(255);
  for (let y = 0; y < cote; y += 1) {
    for (let x = 0; x < cote; x += 1) {
      const [l, c] = [Math.floor(y / module) - 4, Math.floor(x / module) - 4];
      const sombre = l >= 0 && c >= 0 && l < qr.getModuleCount() && c < qr.getModuleCount() && qr.isDark(l, c);
      if (sombre) pixels.fill(0, (y * cote + x) * 4, (y * cote + x) * 4 + 3);
    }
  }
  return { pixels, cote };
}

describe('US-180 : le QR de la feuille photographiée', () => {
  it('CA-2 : le lien du QR imprimé (épreuve et poule) se relit sur l’image', () => {
    const lien = 'https://poule-position.example/saisie/ep-1#j=abcdefghijklmnopqrstuv&p=3';
    const { pixels, cote } = image(lien);
    expect(texteDuQr(pixels, cote, cote)).toBe(lien);
  });

  it('CA-2 : une image sans QR ne donne rien', () => {
    expect(texteDuQr(new Uint8ClampedArray(100 * 100 * 4).fill(255), 100, 100)).toBeNull();
  });
});
