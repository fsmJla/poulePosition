<script lang="ts">
  // Entête des écrans de saisie par smartphone (planches 12 à 18) : la marque, l'épreuve, et l'état de la table (le PC
  // pilote), dit par un texte et pas seulement par la couleur (US-097 CA-5). Le choix du thème (clair, sombre, auto),
  // gardé sur le téléphone, vaut aussi pour la saisie d'un score et le mode arbitrage.
  import { textes } from '../lib/textes';
  import SelecteurTheme from './SelecteurTheme.svelte';

  interface Proprietes {
    /** « M13 Dames · Sabre », ou rien tant que la vue n'est pas reçue. */
    epreuve: string | null;
    table: boolean;
    /** US-215 : ouvre le guide de l'arbitre ; absent, pas de bouton « ? ». */
    aide?: () => void;
  }

  let { epreuve, table, aide }: Proprietes = $props();

  const t = textes.saisie;
</script>

<header class="entete">
  <div class="marque">
    <span class="nom">{t.marque}</span>
    {#if epreuve}<span class="epreuve">{epreuve}</span>{/if}
  </div>
  <span class="table" class:connectee={table} role="status">
    <span class="point" aria-hidden="true"></span>
    {table ? t.tableConnectee : t.tableDeconnectee}
  </span>
  {#if aide}
    <button
      type="button"
      class="aide"
      aria-label={textes.manuel.guideArbitre}
      title={textes.manuel.guideArbitre}
      onclick={aide}>?</button
    >
  {/if}
  <SelecteurTheme surMarque />
</header>

<style>
  .entete {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 16px;
    background: var(--marque);
    color: var(--sur-marque);
  }

  .marque {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }

  .nom {
    font-family: var(--police-titre);
    font-weight: 700;
    font-size: 1.0625rem;
  }

  .nom,
  .epreuve {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .epreuve {
    font-size: 0.8125rem;
    opacity: 0.9;
  }

  .table {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 28px;
    padding: 0 10px;
    border-radius: 999px;
    background: var(--etat-attente-fond);
    color: var(--sur-etat-attente-fond);
    font-size: 0.8125rem;
    font-weight: 600;
    white-space: nowrap;
  }

  .table.connectee {
    background: var(--etat-ok-fond);
    color: var(--sur-etat-ok-fond);
  }

  .point {
    width: 8px;
    height: 8px;
    border-radius: 999px;
    background: var(--etat-attente);
  }

  .connectee .point {
    background: var(--etat-ok);
  }

  /* US-215 (planche 66, panneau B1) : « ? » rond, cible de 44 px. */
  .aide {
    flex: none;
    width: 44px;
    height: 44px;
    border: 1px solid color-mix(in srgb, var(--sur-marque) 50%, transparent);
    border-radius: 999px;
    background: none;
    color: inherit;
    font: 700 1rem var(--police-texte);
    cursor: pointer;
  }
</style>
