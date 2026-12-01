<script lang="ts">
  // Fil d'Ariane (US-054 CA-3) : « Accueil › manifestation › compétition › épreuve ». Chaque niveau sauf le dernier est
  // un lien ; le dernier porte aria-current="page". Un nom trop long est tronqué à l'écran (points de suspension), mais
  // reste entier pour les lecteurs d'écran et en infobulle.
  // US-193 (planche 62) : bandeau segmenté sur fond de carte, l'accueil en maison, la page courante teintée.
  import type { NiveauFil } from '../lib/fil-ariane';
  import { textes } from '../lib/textes';
  import Icone from './Icone.svelte';

  interface Proprietes {
    niveaux: NiveauFil[];
    naviguer: (chemin: string) => void;
  }

  let { niveaux, naviguer }: Proprietes = $props();

  function suivre(evenement: MouseEvent, chemin: string) {
    if (evenement.button !== 0 || evenement.ctrlKey || evenement.metaKey || evenement.shiftKey) return;
    evenement.preventDefault();
    naviguer(chemin);
  }
</script>

<nav class="fil" aria-label={textes.entete.filAriane}>
  <ol>
    {#each niveaux as niveau, rang (rang)}
      <li>
        {#if niveau.chemin && rang < niveaux.length - 1}
          <a
            href={niveau.chemin}
            title={niveau.libelle}
            class:maison={rang === 0}
            onclick={(e) => suivre(e, niveau.chemin!)}
          >
            {#if rang === 0}<Icone nom="maison" taille={16} /><span class="masque">{niveau.libelle}</span
              >{:else}{niveau.libelle}{/if}
          </a>
        {:else}
          <span aria-current={rang === niveaux.length - 1 ? 'page' : undefined} title={niveau.libelle}
            >{niveau.libelle}</span
          >
        {/if}
      </li>
    {/each}
  </ol>
</nav>

<style>
  .fil {
    margin: 0 0 1rem;
    font-size: 0.9rem;
  }

  ol {
    display: flex;
    width: fit-content;
    max-width: 100%;
    margin: 0;
    padding: 0;
    overflow: hidden;
    list-style: none;
    border: 1px solid var(--bordure);
    border-radius: var(--rayon);
    background: var(--surface);
  }

  li {
    display: flex;
    min-width: 0;
    flex: 0 1 auto;
  }

  li + li {
    border-left: 1px solid var(--bordure);
  }

  /* La page courante garde sa place : les niveaux parents se tronquent d'abord. */
  li:last-child {
    flex-shrink: 0.2;
  }

  a,
  span {
    display: block;
    overflow: hidden;
    max-width: 24ch;
    padding: 0.45rem 0.9rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  a {
    color: var(--texte-discret);
    text-decoration: none;
  }

  a:hover {
    background: var(--accent-teinte);
    color: var(--accent);
  }

  a:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }

  a.maison {
    position: relative;
    display: flex;
    flex: none;
    align-items: center;
    padding-inline: 0.75rem;
  }

  span[aria-current='page'] {
    background: var(--accent-teinte);
    color: var(--texte);
    font-weight: 600;
  }

  span:not([aria-current]) {
    color: var(--texte-discret);
  }

  .masque {
    position: absolute;
    overflow: hidden;
    width: 1px;
    height: 1px;
    padding: 0;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
