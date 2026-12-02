<script lang="ts">
  // Annonce de la purge à un an (US-203, planche 65, panneau A) : sur l'accueil, une alerte du style « à rattacher » dit
  // combien de compétitions seront purgées d'ici 30 jours ; son détail donne leurs dates et un lien pour les ouvrir (et
  // exporter). Un administrateur, en ligne, peut les purger tout de suite (suppression avec contenu, US-041 et US-042).
  // Hors ligne, le bandeau se calcule sur les copies du PC.
  import {
    elementsAPurger,
    jourDeInstant,
    PREAVIS_PURGE_JOURS,
    type ElementPurge,
    type ElementASupprimer,
  } from '@poule-position/domaine';
  import Icone from './Icone.svelte';
  import Lien from './Lien.svelte';
  import type { DonneesAccueil } from '../lib/accueil';
  import { cheminEpreuve, cheminGrilleEpreuves, cheminManifestation } from '../lib/routes';
  import { supprimerSerieMixte, type ActionsLot, type CompteRenduLot } from '../lib/suppression';
  import { textes } from '../lib/textes';

  interface Proprietes {
    donnees: DonneesAccueil;
    administrateur: boolean;
    horsLigne: boolean;
    actions: ActionsLot;
    naviguer: (chemin: string) => void;
    /** Après une purge : la liste de l'accueil se recharge. */
    surPurge: () => Promise<void>;
    maintenant?: () => number;
  }

  let {
    donnees,
    administrateur,
    horsLigne,
    actions,
    naviguer,
    surPurge,
    maintenant = () => Date.now(),
  }: Proprietes = $props();

  const t = textes.purge;

  // Sans date connue, l'accueil ne sait pas quand l'élément a changé : il le tient pour récent (le serveur, lui, sait).
  const elements = $derived.by(() => {
    const instant = maintenant();
    return elementsAPurger(
      {
        manifestations: donnees.manifestations,
        competitions: donnees.competitions.map((c) => ({ ...c, modifieeLe: instant })),
        epreuves: donnees.epreuves.map((e) => ({ ...e, modifieeLe: instant })),
      },
      jourDeInstant(instant),
      PREAVIS_PURGE_JOURS,
    );
  });
  const nombreEpreuves = $derived(elements.reduce((total, { epreuves }) => total + epreuves.length, 0));

  let ouvert = $state(false);
  let confirmation = $state(false);
  let enCours = $state(false);
  let compteRendu: CompteRenduLot | null = $state(null);

  const jour = (date: string) => date.split('-').reverse().join('/');

  function contenu(element: ElementPurge): string {
    if (element.sorte === 'manifestation')
      return t.contenuManifestation(element.competitions.length, element.epreuves.length);
    if (element.sorte === 'competition') return t.contenuCompetition(element.epreuves.length);
    return t.contenuEpreuve;
  }

  function chemin(element: ElementPurge): string {
    if (element.sorte === 'manifestation') return cheminManifestation(element.id);
    if (element.sorte === 'competition') return cheminGrilleEpreuves(element.id);
    return cheminEpreuve(element.id);
  }

  async function purger() {
    if (enCours || horsLigne || !administrateur) return;
    enCours = true;
    const plan: ElementASupprimer[] = elements.map(({ sorte, id, nom }) => ({ type: sorte, id, nom }));
    try {
      compteRendu = await supprimerSerieMixte(plan, actions);
      confirmation = false;
      await surPurge();
    } finally {
      enCours = false;
    }
  }
</script>

{#if compteRendu && compteRendu.restants.length > 0}
  <p class="compte-rendu" role="alert">
    {t.incomplete(compteRendu.restants.map(({ element }) => element.nom))}
    {#if compteRendu.restants.some(({ erreur }) => erreur === 'EPREUVE_EN_COURS')}{t.enCours}{/if}
  </p>
{:else if compteRendu}
  <p class="compte-rendu succes" role="status">{t.faite(compteRendu.supprimes.length)}</p>
{/if}

{#if elements.length > 0}
  <section class="alerte" aria-label={t.titre}>
    <div class="tete">
      <Icone nom="alerte" taille={22} />
      <p><strong>{t.alerte(elements.length)}</strong> {t.explication}</p>
      <button
        type="button"
        class="lien-alerte"
        aria-expanded={ouvert}
        aria-controls="detail-purge"
        onclick={() => (ouvert = !ouvert)}>{ouvert ? t.masquer : t.voir}</button
      >
    </div>
    {#if ouvert}
      <div id="detail-purge" class="detail">
        <div class="tableau">
          <table>
            <thead>
              <tr>
                <th scope="col">{t.colonnes.element}</th>
                <th scope="col">{t.colonnes.date}</th>
                <th scope="col">{t.colonnes.purgeeLe}</th>
                <th scope="col"><span class="masque">{t.colonnes.actions}</span></th>
              </tr>
            </thead>
            <tbody>
              {#each elements as element (element.id)}
                <tr>
                  <td>{element.nom} · <span class="discret">{contenu(element)}</span></td>
                  <td>{jour(element.date)}</td>
                  <td>{jour(element.datePurge)}</td>
                  <td class="action">
                    <Lien chemin={chemin(element)} {naviguer} etiquette={t.ouvrirNomme(element.nom)}>{t.ouvrir}</Lien>
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        <div class="pied">
          <p class="discret">{t.conseil}</p>
          {#if administrateur}
            <button
              type="button"
              class="danger-contour"
              disabled={horsLigne || enCours}
              title={horsLigne ? textes.comptes.horsLigne : undefined}
              onclick={() => (confirmation = true)}><Icone nom="croix" taille={18} />{t.purgerMaintenant}</button
            >
          {/if}
        </div>
        {#if horsLigne && administrateur}<p class="discret">{textes.comptes.horsLigne}</p>{/if}
        {#if confirmation && administrateur}
          <div class="confirmation">
            <span>{t.confirmation(elements.length, nombreEpreuves)}</span>
            <button type="button" class="danger" disabled={horsLigne || enCours} onclick={purger}
              >{enCours ? t.enCoursPurge : t.purger}</button
            >
            <button type="button" class="lien" onclick={() => (confirmation = false)}>{t.annuler}</button>
          </div>
        {/if}
      </div>
    {/if}
  </section>
{/if}

<style>
  .alerte {
    border: 1px solid var(--etat-attente-bordure);
    border-radius: var(--rayon);
    background: var(--etat-attente-fond);
    color: var(--texte);
  }

  .tete {
    display: flex;
    gap: 0.75rem;
    align-items: center;
    padding: 0.7rem 1rem;
  }

  .tete :global(svg) {
    flex: none;
    color: var(--etat-attente);
  }

  .tete p {
    flex: 1;
    margin: 0;
  }

  .lien-alerte,
  .lien {
    padding: 0.25rem 0;
    border: none;
    background: none;
    color: var(--accent);
    font: inherit;
    font-weight: 600;
    text-decoration: underline;
    cursor: pointer;
  }

  .detail {
    display: grid;
    gap: 0.75rem;
    padding: 0.25rem 1rem 1rem;
    border-top: 1px solid var(--etat-attente-bordure);
  }

  .tableau {
    overflow-x: auto;
  }

  table {
    width: 100%;
    min-width: 36rem;
    border-collapse: collapse;
  }

  th {
    padding: 0.5rem;
    color: var(--texte-discret);
    font-size: 0.85rem;
    text-align: left;
  }

  td {
    padding: 0.5rem;
    border-top: 1px solid var(--bordure);
  }

  .action {
    text-align: right;
    white-space: nowrap;
  }

  .discret {
    margin: 0;
    color: var(--texte-discret);
    font-size: 0.9rem;
  }

  .pied {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    align-items: center;
    justify-content: space-between;
  }

  button.danger-contour,
  button.danger {
    display: inline-flex;
    gap: 0.4rem;
    align-items: center;
    min-height: 44px;
    padding: 0 1rem;
    border-radius: var(--rayon);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }

  .danger-contour {
    border: 1px solid var(--etat-erreur);
    background: var(--surface);
    color: var(--etat-erreur);
  }

  .danger {
    border: none;
    background: var(--etat-erreur);
    color: var(--fond);
  }

  button:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }

  .confirmation {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    align-items: center;
    padding: 0.6rem 0.75rem;
    border-radius: var(--rayon);
    background: var(--surface-2);
  }

  .compte-rendu {
    margin: 0;
    padding: 0.7rem 0.9rem;
    border: 1px solid var(--etat-erreur);
    border-radius: var(--rayon);
    background: var(--surface);
  }

  .compte-rendu.succes {
    border-color: var(--etat-ok);
  }

  .masque {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
