<script lang="ts">
  // Contenu d'un chapitre du manuel (US-208, planche 66, panneau A) : blocs issus du Markdown, affichés sans HTML libre.
  // Les captures (US-210) sont des images WebP de `public/manuel/captures/`, avec leur légende.
  import type { Bloc, Morceau } from '../../lib/markdown';
  import Lien from '../Lien.svelte';
  import TutorielVideo from './TutorielVideo.svelte';

  interface Proprietes {
    blocs: Bloc[];
    naviguer: (chemin: string) => void;
  }

  let { blocs, naviguer }: Proprietes = $props();
</script>

{#snippet enLigne(morceaux: Morceau[])}
  {#each morceaux as morceau, rang (rang)}
    {#if morceau.sorte === 'gras'}<strong>{morceau.texte}</strong>{:else if morceau.sorte === 'lien'}<Lien
        chemin={morceau.chemin}
        {naviguer}>{morceau.texte}</Lien
      >{:else}{morceau.texte}{/if}
  {/each}
{/snippet}

{#each blocs as bloc, rang (rang)}
  {#if bloc.sorte === 'intertitre'}
    <h2>{bloc.texte}</h2>
  {:else if bloc.sorte === 'titre'}
    <h2>{bloc.texte}</h2>
  {:else if bloc.sorte === 'paragraphe'}
    <p>{@render enLigne(bloc.morceaux)}</p>
  {:else if bloc.sorte === 'liste'}
    {#if bloc.ordonnee}
      <ol>
        {#each bloc.elements as element, n (n)}<li>{@render enLigne(element)}</li>{/each}
      </ol>
    {:else}
      <ul>
        {#each bloc.elements as element, n (n)}<li>{@render enLigne(element)}</li>{/each}
      </ul>
    {/if}
  {:else if bloc.sorte === 'encadre'}
    <aside class="encadre">{@render enLigne(bloc.morceaux)}</aside>
  {:else if bloc.sorte === 'capture'}
    <figure>
      <img src="/manuel/captures/{bloc.nom}.webp" alt={bloc.legende} loading="lazy" />
      <figcaption>{bloc.legende}</figcaption>
    </figure>
  {:else if bloc.sorte === 'video'}
    <TutorielVideo nom={bloc.nom} legende={bloc.legende} apercu={bloc.apercu} />
  {/if}
{/each}

<style>
  h2 {
    margin: 0.5rem 0 0;
    font-size: 1.25rem;
  }

  p,
  ol,
  ul {
    margin: 0;
  }

  ol,
  ul {
    display: grid;
    gap: 0.4rem;
    padding-left: 1.4rem;
  }

  .encadre {
    padding: 0.65rem 0.9rem;
    border-left: 4px solid var(--accent-fond);
    border-radius: 0 var(--rayon) var(--rayon) 0;
    background: var(--surface);
    font-size: 0.9rem;
  }

  figure {
    display: grid;
    gap: 0.4rem;
    margin: 0;
  }

  img {
    display: block;
    max-width: 100%;
    height: auto;
    border: 1px solid var(--bordure);
    border-radius: var(--rayon);
  }

  figcaption {
    color: var(--texte-discret);
    font-size: 0.85rem;
  }
</style>
