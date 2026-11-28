// US-162 CA-1 : le mode arbitrage n'est proposé que sur un smartphone (écran de moins de 700 px de large) ; il ne sert à
// rien sur le PC pilote.
export const MEDIA_TELEPHONE = '(max-width: 699px)';

/** Vrai sur un écran de smartphone ; suit les changements (rotation, fenêtre redimensionnée) par `surChangement`. */
export function suivreTelephone(surChangement: (telephone: boolean) => void): () => void {
  if (typeof matchMedia === 'undefined') {
    surChangement(false);
    return () => {};
  }
  const requete = matchMedia(MEDIA_TELEPHONE);
  const ecouter = () => surChangement(requete.matches);
  ecouter();
  requete.addEventListener('change', ecouter);
  return () => requete.removeEventListener('change', ecouter);
}
