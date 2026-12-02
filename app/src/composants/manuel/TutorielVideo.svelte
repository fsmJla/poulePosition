<script lang="ts">
  // Tutoriel vidéo d'un chapitre du manuel (US-217, planche 66, panneaux A, B2 et C) : lecteur avec une capture comme
  // aperçu, sous-titres français activés par défaut, jamais de lecture automatique. Les vidéos ne sont pas précachées :
  // sans réseau (ou s'il tombe pendant la lecture), un message remplace le lecteur ; le texte du chapitre reste lisible.
  import { onMount } from 'svelte';
  import { textes } from '../../lib/textes';

  interface Proprietes {
    nom: string;
    legende: string;
    /** Capture affichée avant la lecture. */
    apercu: string | null;
  }

  let { nom, legende, apercu }: Proprietes = $props();

  const t = textes.manuel;
  let enLigne = $state(navigator.onLine);
  let echec = $state(false);

  onMount(() => {
    const surReseau = () => {
      enLigne = navigator.onLine;
      if (enLigne) echec = false;
    };
    window.addEventListener('online', surReseau);
    window.addEventListener('offline', surReseau);
    return () => {
      window.removeEventListener('online', surReseau);
      window.removeEventListener('offline', surReseau);
    };
  });
</script>

<figure class="tutoriel">
  {#if enLigne && !echec}
    <video controls preload="none" poster={apercu ? `/manuel/captures/${apercu}.webp` : undefined} aria-label={legende}>
      <source src="/manuel/videos/{nom}.webm" type="video/webm" onerror={() => (echec = true)} />
      <track kind="captions" srclang="fr" label={t.sousTitres} src="/manuel/videos/{nom}.vtt" default />
    </video>
  {:else}
    <p class="hors-ligne" role="note">
      <span aria-hidden="true">▶</span>
      {t.videoHorsLigne}<br />{t.videoHorsLigneDetail}
    </p>
  {/if}
  <figcaption>{legende}</figcaption>
</figure>

<style>
  .tutoriel {
    display: grid;
    gap: 0.4rem;
    margin: 0;
  }

  video {
    display: block;
    width: 100%;
    max-height: 70vh;
    border: 1px solid var(--bordure);
    border-radius: var(--rayon);
    background: var(--marque);
  }

  .hors-ligne {
    margin: 0;
    padding: 1.5rem 1rem;
    border: 1px dashed var(--bordure-champ);
    border-radius: var(--rayon);
    background: var(--surface-2);
    color: var(--texte-discret);
    font-size: 0.9rem;
    text-align: center;
  }

  figcaption {
    color: var(--texte-discret);
    font-size: 0.85rem;
  }
</style>
