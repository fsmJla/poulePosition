// US-162 CA-4 et CA-8 : signaux du mode arbitrage. À la fin du temps, le téléphone vibre et sonne (un bip court) ;
// tant que le chrono tourne, l'écran reste allumé. Un navigateur qui refuse l'un ou l'autre n'empêche rien : le chrono
// clignote à 0 (cas limite de l'US).

/** Vibre (si le navigateur le permet). */
export function vibrer(motif: number | number[] = 200) {
  try {
    navigator.vibrate?.(motif);
  } catch {
    // Vibration refusée.
  }
}

let contexteAudio: AudioContext | null = null;

/** Un bip court (Web Audio), sans fichier son. */
export function biper(duree = 0.35, frequence = 880) {
  try {
    const Contexte =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Contexte) return;
    contexteAudio ??= new Contexte();
    const debut = contexteAudio.currentTime;
    const oscillateur = contexteAudio.createOscillator();
    const volume = contexteAudio.createGain();
    oscillateur.frequency.value = frequence;
    volume.gain.setValueAtTime(0.25, debut);
    volume.gain.exponentialRampToValueAtTime(0.001, debut + duree);
    oscillateur.connect(volume).connect(contexteAudio.destination);
    oscillateur.start(debut);
    oscillateur.stop(debut + duree);
  } catch {
    // Son refusé.
  }
}

/** CA-4 : fin du temps. */
export function alerterFinDuTemps() {
  vibrer([300, 120, 300]);
  biper();
}

/**
 * CA-8 : garde l'écran allumé (Wake Lock) ; reprend le verrou au retour sur la page. Renvoie la fonction qui le rend.
 */
export function garderEcranAllume(): () => void {
  type Verrou = { release: () => Promise<void> };
  const api = (navigator as Navigator & { wakeLock?: { request: (type: 'screen') => Promise<Verrou> } }).wakeLock;
  if (!api) return () => {};
  let verrou: Verrou | null = null;
  let fini = false;
  const prendre = () => {
    if (fini || document.visibilityState !== 'visible') return;
    api
      .request('screen')
      .then((v) => {
        if (fini) void v.release();
        else verrou = v;
      })
      .catch(() => {});
  };
  prendre();
  document.addEventListener('visibilitychange', prendre);
  return () => {
    fini = true;
    document.removeEventListener('visibilitychange', prendre);
    void verrou?.release().catch(() => {});
  };
}
