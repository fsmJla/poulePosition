<script lang="ts">
  // Logo du club organisateur (US-173 CA-2, US-174, US-175) : hérité de la compétition ou de la manifestation, montré
  // seul (le nom du club n'est affiché nulle part, il en est le nom accessible). Rien sans logo, ou s'il est illisible.
  import { onDestroy } from 'svelte';
  import type { ClientFichiers } from '../lib/fichiers';
  import { contenuLogo, type ChaineFichiers } from '../lib/logo-club';
  import { textes } from '../lib/textes';

  interface Proprietes {
    client: Pick<ClientFichiers, 'lister' | 'contenu'>;
    chaine: ChaineFichiers;
    /** Le club organisateur, nom accessible du logo (à défaut « Logo du club »). */
    club?: string | null;
    /** Hauteur, en unité CSS (« 56px », « 14mm »…). */
    hauteur?: string;
    /** Prévenu quand le logo est prêt ou absent (la page d'impression attend). */
    pret?: (present: boolean) => void;
  }

  let { client, chaine, club = null, hauteur = '56px', pret }: Proprietes = $props();

  let adresse = $state<string | null>(null);
  let illisible = $state(false);

  $effect(() => {
    const voulue = chaine;
    let annule = false;
    void contenuLogo(client, voulue).then((contenu) => {
      if (annule) return;
      if (adresse) URL.revokeObjectURL(adresse);
      adresse = contenu ? URL.createObjectURL(contenu) : null;
      illisible = false;
      if (!contenu) pret?.(false);
    });
    return () => {
      annule = true;
    };
  });

  onDestroy(() => {
    if (adresse) URL.revokeObjectURL(adresse);
  });
</script>

{#if adresse && !illisible}
  <img
    class="logo-club"
    src={adresse}
    alt={club?.trim() || textes.fichiers.logo}
    style:height={hauteur}
    onload={() => pret?.(true)}
    onerror={() => {
      illisible = true;
      pret?.(false);
    }}
  />
{/if}

<style>
  .logo-club {
    display: block;
    flex: none;
    width: auto;
    max-width: 12rem;
    object-fit: contain;
  }
</style>
