<script lang="ts">
  // Journal des actions du club (US-206, planche 65, panneau B) : sous la liste des comptes, les 50 dernières actions
  // (date, auteur ou « Purge automatique », action en gras et sa cible), puis « Afficher plus ». Exige le réseau, comme
  // toute la page « Comptes ».
  import { onMount } from 'svelte';
  import type { LigneJournal } from '@poule-position/protocole';
  import type { ClientSession, ErreurComptes } from '../lib/session';
  import { textes } from '../lib/textes';

  interface Proprietes {
    client: ClientSession;
    surSessionPerdue: () => void;
  }

  let { client, surSessionPerdue }: Proprietes = $props();

  const t = textes.comptes.journal;
  const formatDate = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

  let lignes: LigneJournal[] | null = $state(null);
  let suite = $state(false);
  let enCours = $state(false);
  let erreur: ErreurComptes | null = $state(null);

  async function charger(avant?: number) {
    enCours = true;
    try {
      const resultat = await client.journalActions(avant);
      if (resultat.ok) {
        lignes = [...(lignes ?? []), ...resultat.lignes];
        suite = resultat.suite;
        erreur = null;
      } else if (resultat.erreur === 'SESSION_INVALIDE') surSessionPerdue();
      else erreur = resultat.erreur;
    } finally {
      enCours = false;
    }
  }

  onMount(() => {
    void charger();
  });
</script>

<section class="carte" aria-labelledby="titre-journal">
  <h2 id="titre-journal">{t.titre}</h2>
  <p class="explication">{t.explication}</p>
  {#if erreur}
    <p class="bandeau" role="alert">{textes.comptes.erreurs[erreur]}</p>
  {:else if lignes === null}
    <p role="status">{t.chargement}</p>
  {:else if lignes.length === 0}
    <p class="explication">{t.vide}</p>
  {:else}
    <div class="tableau">
      <table>
        <thead>
          <tr>
            <th scope="col">{t.colonnes.date}</th>
            <th scope="col">{t.colonnes.par}</th>
            <th scope="col">{t.colonnes.action}</th>
          </tr>
        </thead>
        <tbody>
          {#each lignes as ligne (ligne.id)}
            <tr>
              <td class="date">{formatDate.format(ligne.date)}</td>
              <td>{ligne.auteur ?? t.purgeAutomatique}</td>
              <td><strong>{t.actions[ligne.action]}</strong>{ligne.cible ? ` : ${ligne.cible}` : ''}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    {#if suite}
      <button type="button" class="secondaire" disabled={enCours} onclick={() => charger(lignes?.at(-1)?.id)}>
        {t.afficherPlus}
      </button>
    {/if}
  {/if}
</section>

<style>
  .carte {
    display: grid;
    gap: 1rem;
    min-width: 0;
    padding: 1.25rem;
    border: 1px solid var(--bordure);
    border-radius: 14px;
    background: var(--surface);
  }

  h2 {
    margin: 0;
    font-size: 1.15rem;
  }

  .explication {
    margin: 0;
    color: var(--texte-discret);
    font-size: 0.9rem;
  }

  .bandeau {
    margin: 0;
    padding: 0.7rem 0.9rem;
    border: 1px solid var(--etat-erreur);
    border-radius: var(--rayon);
    background: var(--surface-2);
  }

  /* Comme le tableau des comptes : il défile seul sur petit écran, jamais la page. */
  .tableau {
    overflow-x: auto;
  }

  table {
    width: 100%;
    min-width: 36rem;
    border-collapse: collapse;
  }

  th {
    padding: 0.6rem;
    color: var(--texte-discret);
    font-size: 0.8rem;
    letter-spacing: 0.04em;
    text-align: left;
    text-transform: uppercase;
  }

  td {
    padding: 0.6rem;
    border-top: 1px solid var(--bordure);
  }

  .date {
    color: var(--texte-discret);
    white-space: nowrap;
  }

  .secondaire {
    justify-self: start;
    min-height: 44px;
    padding: 0 1rem;
    border: 1px solid var(--accent);
    border-radius: var(--rayon);
    background: transparent;
    color: var(--accent);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }

  .secondaire:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
</style>
