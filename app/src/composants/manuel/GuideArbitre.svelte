<script lang="ts">
  // Guide de l'arbitre (US-215, planche 66, panneau B2) : le chapitre « arbitre » du manuel au format smartphone. Ouvert
  // par « ? » depuis la saisie (par-dessus, « ‹ Retour à la saisie » le referme sans rien perdre), ou par le lien public
  // `/aide/arbitre`, sans compte. Le chapitre fait partie de l'application : il se lit hors ligne.
  import { chapitresDuManuel } from '../../lib/manuel';
  import { textes } from '../../lib/textes';
  import ContenuChapitre from './ContenuChapitre.svelte';

  interface Proprietes {
    /** Depuis la saisie : referme le guide. Absent sur le lien public. */
    surRetour?: () => void;
    naviguer?: (chemin: string) => void;
  }

  let { surRetour, naviguer = (chemin) => window.location.assign(chemin) }: Proprietes = $props();

  const t = textes.manuel;
  const chapitre = chapitresDuManuel({ organisation: textes.aide.titre }).find(({ id }) => id === 'arbitre');
</script>

<div class="guide">
  <header class="haut">
    {#if surRetour}
      <button type="button" class="retour" onclick={surRetour}>‹ {t.retourSaisie}</button>
    {:else}
      <span class="marque">{textes.saisie.marque}</span>
    {/if}
  </header>
  <main class="corps">
    <h1>{chapitre?.titre}</h1>
    {#if chapitre}<ContenuChapitre blocs={chapitre.blocs} {naviguer} />{/if}
  </main>
</div>

<style>
  .guide {
    min-height: 100%;
    background: var(--fond);
    color: var(--texte);
  }

  .haut {
    display: flex;
    align-items: center;
    min-height: 56px;
    padding: 0 16px;
    background: var(--marque);
    color: var(--sur-marque);
  }

  .retour {
    min-height: 44px;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: 700 1.0625rem var(--police-titre);
    cursor: pointer;
  }

  .marque {
    font: 700 1.0625rem var(--police-titre);
  }

  .corps {
    box-sizing: border-box;
    display: grid;
    gap: 0.9rem;
    width: min(100%, 40rem);
    margin: 0 auto;
    padding: 1.25rem 1rem 3rem;
    line-height: 1.55;
  }

  h1 {
    margin: 0;
    font-size: 1.5rem;
  }
</style>
