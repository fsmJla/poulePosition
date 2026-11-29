<script lang="ts">
  // Lecture d'une feuille de poule photographiée (US-179), sur le téléphone de l'arbitre : la photo est lue sur
  // l'appareil (OpenCV et réseau MNIST, hors ligne, sans service payant), puis chaque match montre l'image de ses deux
  // cases, le score lu (modifiable) et ses alertes (égalité, grille qui contredit les cases). « Envoyer » propose les
  // scores à la table comme des saisies ordinaires : le PC pilote les accepte ou les refuse. US-180 : la poule de la
  // feuille est lue sur son QR code (épreuve et poule) ; sans QR lisible, l'arbitre la confirme ou la choisit.
  import { onDestroy, onMount } from 'svelte';
  import {
    alerteScore,
    lireLienFeuille,
    pouleDuTitre,
    scoresDeLaFeuille,
    type ScoreLu,
    type VueSaisie,
  } from '@poule-position/domaine';
  import type { Accuse } from '@poule-position/protocole';
  import { chargerOpenCv, lireFeuille, type ImageGrise, type MatchLu } from '../lib/lecture-feuille/lecture';
  import { qrDeLaPhoto } from '../lib/lecture-feuille/qr';
  import { textes } from '../lib/textes';
  import Icone from './Icone.svelte';

  interface Proprietes {
    vue: VueSaisie;
    epreuveId: string;
    /** US-180 : la poule attendue (celle de la piste), ou null avant le choix de la piste ; le QR de la feuille fait foi. */
    poule: number | null;
    photo: File;
    table: boolean;
    accuses: Record<string, Accuse>;
    /** Propose un score à la table ; renvoie l'identifiant de la saisie, ou null si rien n'est parti. */
    envoyer: (
      match: { poule: number; tireurA: string; tireurB: string },
      score: { touchesA: number; touchesB: number; auTemps: boolean },
    ) => string | null;
    retour: () => void;
    /** Nom du bouton de retour (matchs de la piste, ou accès arbitre). */
    texteRetour?: string;
  }

  let { vue, epreuveId, poule, photo, table, accuses, envoyer, retour, texteRetour }: Proprietes = $props();

  const t = textes.saisie.lecture;
  const COTE_MAX = 2000;

  type Etat = 'lecture' | 'illisible' | 'autreEpreuve' | 'choixPoule' | 'verification' | 'envoye';
  let etat = $state<Etat>('lecture');
  let lus = $state<MatchLu[]>([]);
  let valeurs = $state<[number, number][]>([]);
  let images = $state<string[]>([]);
  let envois = $state<Record<number, string | null>>({});
  /** US-180 : la poule de la feuille (lue sur son QR, sinon celle attendue), et si son QR l'a confirmée. */
  // svelte-ignore state_referenced_locally
  let pouleLue = $state<number | null>(poule);
  let verifiee = $state(false);
  let preparee: { image: ImageGrise; canevas: HTMLCanvasElement } | null = null;

  // La vue suit la table : un score accepté s'y affiche « déjà enregistré ».
  const lapoule = $derived(vue.poules.find(({ numero }) => numero === pouleLue) ?? vue.poules[0]!);
  const touches = $derived(vue.touches);
  const taille = $derived(lapoule.tireurs.length);
  const ordre = $derived<ScoreLu[]>(scoresDeLaFeuille(taille, touches, lus));
  const nom = (position: number) => lapoule.tireurs[position - 1]?.nom ?? '';

  /** Le match de la vue entre ces deux positions, s'il existe (et son score s'il est déjà enregistré). */
  const matchDe = (positions: readonly [number, number]) => {
    const [a, b] = positions.map((p) => lapoule.tireurs[p - 1]?.id);
    return lapoule.matchs.find(
      ({ tireurA, tireurB }) => (tireurA === a && tireurB === b) || (tireurA === b && tireurB === a),
    );
  };
  const aEnvoyer = $derived(
    ordre.map((s, i) => ({ s, i, match: matchDe(s.positions) })).filter((x) => x.match && !x.match.touches),
  );
  const alerte = (i: number) => {
    const [a, b] = valeurs[i] ?? [0, 0];
    return alerteScore(a, b, touches, lus[i]?.grillePerdant ?? null);
  };
  const bloquant = $derived(aEnvoyer.some(({ i }) => ['EGALITE', 'TROP_DE_TOUCHES'].includes(alerte(i) ?? '')));

  /**
   * La photo, réduite et en niveaux de gris ; le canevas sert ensuite aux images des cases. US-180 : le QR de la feuille
   * est lu au passage.
   */
  async function preparer(): Promise<{ image: ImageGrise; canevas: HTMLCanvasElement; qr: string | null }> {
    const bitmap = await createImageBitmap(photo);
    const echelle = Math.min(1, COTE_MAX / Math.max(bitmap.width, bitmap.height));
    const canevas = document.createElement('canvas');
    canevas.width = Math.round(bitmap.width * echelle);
    canevas.height = Math.round(bitmap.height * echelle);
    const contexte = canevas.getContext('2d', { willReadFrequently: true })!;
    contexte.drawImage(bitmap, 0, 0, canevas.width, canevas.height);
    let qr: string | null = null;
    try {
      qr = qrDeLaPhoto(bitmap, canevas);
    } catch {
      // QR illisible : la poule n'est pas vérifiée, l'arbitre la confirme.
    }
    bitmap.close();
    const { data } = contexte.getImageData(0, 0, canevas.width, canevas.height);
    const pixels = new Uint8Array(canevas.width * canevas.height);
    for (let i = 0; i < pixels.length; i += 1) {
      pixels[i] = Math.round(0.299 * data[4 * i]! + 0.587 * data[4 * i + 1]! + 0.114 * data[4 * i + 2]!);
    }
    return { image: { largeur: canevas.width, hauteur: canevas.height, pixels }, canevas, qr };
  }

  function imageDe(canevas: HTMLCanvasElement, { x, y, largeur, hauteur }: MatchLu['zone']): string {
    const zone = document.createElement('canvas');
    zone.width = largeur;
    zone.height = hauteur;
    zone.getContext('2d')!.drawImage(canevas, x, y, largeur, hauteur, 0, 0, largeur, hauteur);
    return zone.toDataURL('image/jpeg', 0.8);
  }

  /** Les cases de la feuille, lues pour la poule `pouleLue`. */
  async function lire() {
    try {
      const { image, canevas } = preparee!;
      const { cv } = await chargerOpenCv();
      const resultat = lireFeuille(cv, image, taille, touches);
      if (!resultat.ok) {
        etat = 'illisible';
        return;
      }
      lus = resultat.matchs;
      valeurs = resultat.matchs.map(({ lus: [a, b] }) => [a, b]);
      images = resultat.matchs.map(({ zone }) => imageDe(canevas, zone));
      etat = 'verification';
    } catch {
      etat = 'illisible';
    }
  }

  /**
   * US-181 : la poule du titre imprimé, si elle existe dans l'épreuve (et sur la piste lue, si la piste est lue) ; null
   * sinon. La reconnaissance de texte est chargée à la demande.
   */
  async function pouleDuTitreDeLaPhoto(canevas: HTMLCanvasElement): Promise<number | null> {
    try {
      const { texteDeLEnTete } = await import('../lib/lecture-feuille/titre');
      const titre = pouleDuTitre(await texteDeLEnTete(canevas));
      const trouvee = titre && vue.poules.find(({ numero }) => numero === titre.poule);
      return trouvee && (titre.piste === null || titre.piste === trouvee.piste) ? trouvee.numero : null;
    } catch {
      return null;
    }
  }

  onMount(async () => {
    try {
      const { image, canevas, qr } = await preparer();
      preparee = { image, canevas };
      // US-180 CA-2 : le QR dit l'épreuve et la poule de la feuille.
      const lien = qr ? lireLienFeuille(qr, epreuveId) : null;
      if (lien && !lien.memeEpreuve) {
        etat = 'autreEpreuve';
        return;
      }
      if (lien?.poule && vue.poules.some(({ numero }) => numero === lien.poule)) {
        pouleLue = lien.poule;
        verifiee = true;
      }
      // US-181 : sinon, la poule est lue dans le titre imprimé (« Poule 3 · Piste 2 »).
      if (!verifiee) {
        const titre = await pouleDuTitreDeLaPhoto(canevas);
        if (titre !== null) {
          pouleLue = titre;
          verifiee = true;
        }
      }
      // US-180 CA-3 : sans poule lue et sans piste choisie, l'arbitre dit de quelle poule est la feuille.
      if (pouleLue === null) {
        etat = 'choixPoule';
        return;
      }
      await lire();
    } catch {
      etat = 'illisible';
    }
  });

  function choisirPoule(numero: number) {
    pouleLue = numero;
    etat = 'lecture';
    void lire();
  }

  onDestroy(() => (images = []));

  function changer(i: number, k: 0 | 1, texte: string) {
    const n = Number.parseInt(texte, 10);
    const copie = [...valeurs];
    const paire: [number, number] = [...(copie[i] ?? [0, 0])] as [number, number];
    paire[k] = Number.isNaN(n) ? 0 : Math.max(0, n);
    copie[i] = paire;
    valeurs = copie;
  }

  /** CA-4 : chaque score part comme une saisie ordinaire, orienté comme le match de la table. */
  function envoyerTout() {
    const parties: Record<number, string | null> = {};
    for (const { s, i, match } of aEnvoyer) {
      if (!match) continue;
      const [a, b] = valeurs[i]!;
      const idA = lapoule.tireurs[s.positions[0] - 1]!.id;
      const [touchesA, touchesB] = match.tireurA === idA ? [a, b] : [b, a];
      parties[i] = envoyer(
        { poule: lapoule.numero, tireurA: match.tireurA, tireurB: match.tireurB },
        { touchesA, touchesB, auTemps: Math.max(a, b) < touches },
      );
    }
    envois = parties;
    etat = 'envoye';
  }

  const statut = (i: number) => {
    const id = envois[i];
    if (id === undefined) return null;
    if (id === null) return t.nonParti;
    const accuse = accuses[id];
    if (!accuse) return t.enAttente;
    return accuse.decision === 'accepte' || accuse.decision === 'doublon'
      ? t.enregistre
      : (textes.saisie.match.motifs[accuse.motif as keyof typeof textes.saisie.match.motifs] ?? t.refuse);
  };
</script>

<main class="lecture">
  <div class="tete">
    <button
      type="button"
      class="retour"
      aria-label={texteRetour ?? t.retour}
      title={texteRetour ?? t.retour}
      onclick={retour}><Icone nom="flecheGauche" /></button
    >
    <h1>{pouleLue === null ? t.titreSansPoule : t.titre(pouleLue)}</h1>
  </div>

  {#if etat === 'lecture'}
    <p role="status">{t.enCours}</p>
  {:else if etat === 'illisible'}
    <p class="alerte" role="alert">{t.illisible}</p>
    <button type="button" class="neutre" onclick={retour}>{t.reprendre}</button>
  {:else if etat === 'autreEpreuve'}
    <p class="alerte" role="alert">{t.autreEpreuve}</p>
    <button type="button" class="neutre" onclick={retour}>{t.reprendre}</button>
  {:else if etat === 'choixPoule'}
    <p role="status">{t.qrIllisible}</p>
    <div class="poules" role="group" aria-label={t.quellePoule}>
      {#each vue.poules as p (p.numero)}
        <button type="button" class="neutre" onclick={() => choisirPoule(p.numero)}>{t.poule(p.numero, p.piste)}</button
        >
      {/each}
    </div>
  {:else}
    {#if verifiee && poule !== null && pouleLue !== poule}
      <p class="avertissement" role="alert">{t.autrePoule(pouleLue ?? 0, poule)}</p>
    {:else if !verifiee && poule !== null}
      <p class="avertissement" role="alert">{t.pouleNonVerifiee(poule)}</p>
    {/if}
    <p class="discret">{t.aide}</p>
    <ol class="matchs">
      {#each ordre as s, i (s.numero)}
        {@const match = matchDe(s.positions)}
        {@const a = alerte(i)}
        <li
          class:alerte={a !== null && envois[i] === undefined && !match?.touches}
          aria-label={t.match(s.numero, nom(s.positions[0]), nom(s.positions[1]))}
        >
          <div class="noms">
            <span class="numero">{s.numero}.</span>
            <span>{nom(s.positions[0])} – {nom(s.positions[1])}</span>
          </div>
          {#if images[i]}<img src={images[i]} alt={t.cases(s.numero)} />{/if}
          {#if match?.touches && envois[i] === undefined}
            <span class="discret">{t.dejaEnregistre(match.touches[0], match.touches[1])}</span>
          {:else}
            <div class="score">
              <input
                type="number"
                inputmode="numeric"
                min="0"
                max={touches}
                value={valeurs[i]?.[0] ?? 0}
                disabled={etat === 'envoye'}
                aria-label={t.touchesDe(nom(s.positions[0]), s.numero)}
                oninput={(e) => changer(i, 0, e.currentTarget.value)}
              />
              <span>–</span>
              <input
                type="number"
                inputmode="numeric"
                min="0"
                max={touches}
                value={valeurs[i]?.[1] ?? 0}
                disabled={etat === 'envoye'}
                aria-label={t.touchesDe(nom(s.positions[1]), s.numero)}
                oninput={(e) => changer(i, 1, e.currentTarget.value)}
              />
            </div>
            {#if a}<p class="message">{t.alertes[a](lus[i]?.grillePerdant ?? 0)}</p>{/if}
            {#if statut(i)}<p class="statut" role="status">{statut(i)}</p>{/if}
          {/if}
        </li>
      {/each}
    </ol>
    {#if etat === 'verification'}
      <button
        type="button"
        class="principal"
        disabled={!table || bloquant || aEnvoyer.length === 0}
        onclick={envoyerTout}>{t.envoyer(aEnvoyer.length)}</button
      >
      {#if !table}<p class="discret" role="status">{textes.saisie.arbitre.suspendue}</p>{/if}
    {:else}
      <button type="button" class="neutre" onclick={retour}>{texteRetour ?? t.retourMatchs}</button>
    {/if}
  {/if}
</main>

<style>
  .lecture {
    display: grid;
    gap: 12px;
    padding: 12px 16px 24px;
  }

  .tete {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  h1 {
    margin: 0;
    font-family: var(--police-titre);
    font-size: 1.25rem;
  }

  .retour {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border: none;
    border-radius: var(--rayon);
    background: transparent;
    color: inherit;
  }

  .matchs {
    display: grid;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .matchs li {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 6px 10px;
    align-items: center;
    padding: 10px 12px;
    border: 1px solid var(--bordure);
    border-radius: var(--rayon);
    background: var(--surface);
  }

  .matchs li.alerte {
    border-color: var(--etat-attente);
    background: var(--etat-attente-fond);
  }

  .noms {
    grid-column: 1 / -1;
    display: flex;
    gap: 6px;
    font-weight: 600;
  }

  .numero {
    color: var(--texte-discret);
  }

  img {
    max-width: 100%;
    height: 44px;
    border-radius: 4px;
  }

  .score {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .score input {
    width: 3.2rem;
    min-height: 44px;
    border: 1px solid var(--bordure-champ);
    border-radius: var(--rayon);
    background: var(--fond);
    color: var(--texte);
    font: inherit;
    font-size: 1.25rem;
    text-align: center;
  }

  .message,
  .statut {
    grid-column: 1 / -1;
    margin: 0;
    font-size: 0.875rem;
  }

  .message {
    color: var(--sur-etat-attente-fond);
  }

  .poules {
    display: grid;
    gap: 8px;
  }

  .avertissement {
    margin: 0;
    padding: 10px 12px;
    border: 1px solid var(--etat-attente);
    border-radius: var(--rayon);
    background: var(--etat-attente-fond);
    color: var(--sur-etat-attente-fond);
    font-weight: 600;
  }

  .alerte[role='alert'] {
    margin: 0;
  }

  .principal,
  .neutre {
    min-height: 48px;
    border-radius: var(--rayon);
    font: inherit;
    font-weight: 600;
  }

  .principal {
    border: none;
    background: var(--accent-fond);
    color: var(--sur-accent);
  }

  .principal:disabled {
    opacity: 0.5;
  }

  .neutre {
    border: 1px solid var(--bordure-champ);
    background: var(--surface);
    color: var(--texte);
  }
</style>
