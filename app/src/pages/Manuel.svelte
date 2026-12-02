<script lang="ts">
  // Manuel utilisateur (US-208, planche 66, panneau A) : fil d'Ariane « ⌂ › Aide › chapitre », sommaire groupé à gauche
  // (au-dessus et repliable sur écran étroit), chapitre à droite, précédent et suivant en bas. Les chapitres font partie
  // du build : la page se lit hors ligne.
  import FilAriane from '../composants/FilAriane.svelte';
  import Lien from '../composants/Lien.svelte';
  import ContenuChapitre from '../composants/manuel/ContenuChapitre.svelte';
  import ExempleOrganisation from '../composants/manuel/ExempleOrganisation.svelte';
  import { filSousAccueil } from '../lib/fil-ariane';
  import { CHAPITRE_ACCUEIL, chapitresDuManuel, sommaire, voisins } from '../lib/manuel';
  import { CHEMINS, cheminChapitre } from '../lib/routes';
  import { textes } from '../lib/textes';

  interface Proprietes {
    /** Chapitre demandé par l'adresse ; absent : « Premiers pas ». */
    chapitre?: string;
    naviguer: (chemin: string) => void;
  }

  let { chapitre, naviguer }: Proprietes = $props();

  const t = textes.manuel;
  const chapitres = chapitresDuManuel({ organisation: textes.aide.titre });
  const groupes = sommaire(chapitres);

  const courant = $derived(chapitres.find(({ id }) => id === (chapitre ?? CHAPITRE_ACCUEIL)));
  const autour = $derived(courant ? voisins(chapitres, courant.id) : {});
  const fil = $derived(
    chapitre && courant
      ? filSousAccueil(courant.titre, [{ libelle: t.titre, chemin: CHEMINS.manuel }], textes.entete.accueil)
      : filSousAccueil(t.titre, [], textes.entete.accueil),
  );

  // Sur écran étroit, le sommaire se replie ; il se referme quand on choisit un chapitre.
  let sommaireOuvert = $state(false);

  function ouvrir(chemin: string) {
    sommaireOuvert = false;
    naviguer(chemin);
  }
</script>

<main>
  <FilAriane niveaux={fil} {naviguer} />
  <div class="manuel">
    <nav class="sommaire" aria-label={t.sommaire}>
      <button
        type="button"
        class="basculer"
        aria-expanded={sommaireOuvert}
        aria-controls="liste-sommaire"
        onclick={() => (sommaireOuvert = !sommaireOuvert)}
      >
        {t.basculerSommaire}
        <span aria-hidden="true">{sommaireOuvert ? '▴' : '▾'}</span>
      </button>
      <div id="liste-sommaire" class="liste" class:ouvert={sommaireOuvert}>
        {#each groupes as { groupe, chapitres: liste } (groupe)}
          <p class="groupe" id="groupe-{groupe}">{t.groupes[groupe]}</p>
          <ul aria-labelledby="groupe-{groupe}">
            {#each liste as element (element.id)}
              <li>
                <a
                  href={cheminChapitre(element.id)}
                  class:courant={element.id === courant?.id}
                  aria-current={element.id === courant?.id ? 'page' : undefined}
                  onclick={(evenement) => {
                    if (evenement.button !== 0 || evenement.ctrlKey || evenement.metaKey || evenement.shiftKey) return;
                    evenement.preventDefault();
                    ouvrir(cheminChapitre(element.id));
                  }}>{element.titre}</a
                >
              </li>
            {/each}
          </ul>
        {/each}
      </div>
    </nav>

    <article class="chapitre">
      {#if courant}
        <h1>{courant.titre}</h1>
        {#if courant.composant === 'organisation'}
          <ExempleOrganisation {naviguer} />
        {:else}
          <ContenuChapitre blocs={courant.blocs} {naviguer} />
        {/if}
        <nav class="voisins" aria-label={t.voisins}>
          {#if autour.precedent}
            <Lien
              chemin={cheminChapitre(autour.precedent.id)}
              {naviguer}
              etiquette="{t.precedent} : {autour.precedent.titre}">‹ {autour.precedent.titre}</Lien
            >
          {:else}<span></span>{/if}
          {#if autour.suivant}
            <Lien chemin={cheminChapitre(autour.suivant.id)} {naviguer} etiquette="{t.suivant} : {autour.suivant.titre}"
              >{autour.suivant.titre} ›</Lien
            >
          {/if}
        </nav>
      {:else}
        <h1>{t.titre}</h1>
        <p class="inconnu" role="alert">{t.inconnu}</p>
      {/if}
    </article>
  </div>
</main>

<style>
  main {
    box-sizing: border-box;
    display: grid;
    gap: 1.25rem;
    width: min(100%, 72rem);
    margin: 0 auto;
    padding: 1.25rem 1rem 4rem;
  }

  .manuel {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
    align-items: start;
  }

  .sommaire {
    display: grid;
    gap: 0.25rem;
    min-width: 0;
    padding: 0.75rem;
    border: 1px solid var(--bordure);
    border-radius: 14px;
    background: var(--surface);
    font-size: 0.9rem;
  }

  .basculer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    min-height: 44px;
    padding: 0 0.6rem;
    border: 0;
    background: none;
    color: var(--texte);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }

  .liste {
    display: none;
    gap: 0.15rem;
  }

  .liste.ouvert {
    display: grid;
  }

  .groupe {
    margin: 0.6rem 0 0.1rem;
    padding: 0 0.6rem;
    color: var(--texte-discret);
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .groupe:first-child {
    margin-top: 0;
  }

  ul {
    display: grid;
    gap: 0.15rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  ul a {
    display: block;
    padding: 0.4rem 0.6rem;
    border-radius: var(--rayon);
    color: var(--texte);
    text-decoration: none;
  }

  ul a:hover {
    background: var(--surface-2);
  }

  ul a.courant {
    background: var(--accent-teinte);
    font-weight: 600;
  }

  .chapitre {
    display: grid;
    gap: 0.9rem;
    min-width: 0;
    max-width: 48rem;
    line-height: 1.55;
  }

  h1 {
    margin: 0;
    font-size: 1.75rem;
  }

  .voisins {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    margin-top: 0.5rem;
    padding-top: 0.75rem;
    border-top: 1px solid var(--bordure);
    font-size: 0.9rem;
  }

  .inconnu {
    margin: 0;
  }

  /* Écran large : sommaire toujours visible, à gauche du chapitre. */
  @media (min-width: 52rem) {
    .manuel {
      grid-template-columns: 15.5rem minmax(0, 1fr);
      gap: 1.75rem;
    }

    .basculer {
      display: none;
    }

    .liste {
      display: grid;
    }
  }
</style>
