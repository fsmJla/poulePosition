<script lang="ts">
  // Journal des actions du club (US-206, planche 65, panneau B) : sous la liste des comptes, les 50 dernières actions
  // (date, auteur ou « Purge automatique », action en gras et sa cible), puis « Afficher plus ». Exige le réseau, comme
  // toute la page « Comptes ». US-207 : filtres « Par », « Action » (par famille), « Du » et « Au », appliqués par le
  // serveur sur tout le journal ; changer un filtre recharge la première page.
  import { onMount } from 'svelte';
  import {
    FAMILLES_JOURNAL,
    type FamilleJournal,
    type FiltreJournal,
    type LigneJournal,
  } from '@poule-position/protocole';
  import type { ClientSession, ErreurComptes } from '../lib/session';
  import { textes } from '../lib/textes';

  interface Proprietes {
    client: ClientSession;
    surSessionPerdue: () => void;
  }

  let { client, surSessionPerdue }: Proprietes = $props();

  const t = textes.comptes.journal;
  const tf = t.filtres;
  const formatDate = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
  const familles = Object.keys(FAMILLES_JOURNAL) as FamilleJournal[];

  let lignes: LigneJournal[] | null = $state(null);
  let suite = $state(false);
  let enCours = $state(false);
  let erreur: ErreurComptes | null = $state(null);
  let auteurs: string[] = $state([]);

  // Filtres : `par` vaut undefined (tous), null (purge automatique) ou un nom ; les dates sont des jours AAAA-MM-JJ.
  let par: string | null | undefined = $state(undefined);
  let famille: FamilleJournal | '' = $state('');
  let du = $state('');
  let au = $state('');
  const filtreActif = $derived(par !== undefined || famille !== '' || du !== '' || au !== '');

  /** Minuit (heure de l'appareil) du jour AAAA-MM-JJ, décalé de `jours`. */
  function instantDuJour(jour: string, jours = 0): number | undefined {
    const [annee, mois, quantieme] = jour.split('-').map(Number);
    if (!annee || !mois || !quantieme) return undefined;
    return new Date(annee, mois - 1, quantieme + jours).getTime();
  }

  function filtre(): FiltreJournal {
    return {
      ...(par !== undefined && { par }),
      ...(famille && { famille }),
      ...(du && { du: instantDuJour(du) }),
      // « Au » inclut tout le jour choisi : la borne exclue est le minuit suivant.
      ...(au && { au: instantDuJour(au, 1) }),
    };
  }

  // Une réponse arrivée après un changement de filtre est ignorée.
  let generation = 0;

  async function charger(avant?: number) {
    const courante = ++generation;
    enCours = true;
    try {
      const resultat = await client.journalActions(avant, filtre());
      if (courante !== generation) return;
      if (resultat.ok) {
        lignes = [...(avant ? (lignes ?? []) : []), ...resultat.lignes];
        suite = resultat.suite;
        auteurs = resultat.auteurs;
        erreur = null;
      } else if (resultat.erreur === 'SESSION_INVALIDE') surSessionPerdue();
      else erreur = resultat.erreur;
    } finally {
      if (courante === generation) enCours = false;
    }
  }

  function effacer() {
    par = undefined;
    famille = '';
    du = '';
    au = '';
    void charger();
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
  {:else}
    <div class="filtres">
      <div class="champ">
        <label for="journal-par">{tf.par}</label>
        <select id="journal-par" bind:value={par} onchange={() => charger()}>
          <option value={undefined}>{tf.tous}</option>
          {#each auteurs as auteur (auteur)}
            <option value={auteur}>{auteur}</option>
          {/each}
          <option value={null}>{t.purgeAutomatique}</option>
        </select>
      </div>
      <div class="champ">
        <label for="journal-action">{tf.action}</label>
        <select id="journal-action" bind:value={famille} onchange={() => charger()}>
          <option value="">{tf.toutes}</option>
          {#each familles as cle (cle)}
            <option value={cle}>{tf.familles[cle]}</option>
          {/each}
        </select>
      </div>
      <div class="champ">
        <label for="journal-du">{tf.du}</label>
        <input id="journal-du" type="date" bind:value={du} max={au || undefined} onchange={() => charger()} />
      </div>
      <div class="champ">
        <label for="journal-au">{tf.au}</label>
        <input id="journal-au" type="date" bind:value={au} min={du || undefined} onchange={() => charger()} />
      </div>
      {#if filtreActif}
        <button type="button" class="lien" onclick={effacer}>✕ {tf.effacer}</button>
      {/if}
    </div>
    {#if lignes.length === 0}
      <p class="explication">{filtreActif ? tf.aucunResultat : t.vide}</p>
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

  /* US-207 : barre de filtres (planche 65, panneau B) ; elle passe à la ligne sur petit écran. */
  .filtres {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr));
    gap: 0.75rem;
    align-items: end;
    padding: 0.75rem 0.9rem;
    border-radius: var(--rayon);
    background: var(--surface-2);
  }

  .champ {
    display: grid;
    gap: 0.35rem;
    min-width: 0;
    font-size: 0.9rem;
    font-weight: 600;
  }

  .champ select,
  .champ input {
    min-height: 44px;
    min-width: 0;
    padding: 0 0.6rem;
    border: 1px solid var(--bordure-champ);
    border-radius: var(--rayon);
    background: var(--surface);
    color: var(--texte);
    font: inherit;
    font-weight: 400;
  }

  .lien {
    justify-self: start;
    min-height: 44px;
    padding: 0 0.4rem;
    border: 0;
    background: none;
    color: var(--accent);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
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
