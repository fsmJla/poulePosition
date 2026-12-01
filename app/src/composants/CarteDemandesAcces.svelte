<script lang="ts">
  // Demandes d'accès en attente (US-199, planche 64, panneau A) : au-dessus de « Nouveau compte », une ligne par demande
  // confirmée (nom, e-mail, date, rôle, « Accepter », « ✕ » pour refuser après confirmation dans la ligne). La carte
  // n'apparaît pas sans demande. Exige le réseau, comme toute la page « Comptes ».
  import { onMount } from 'svelte';
  import { ROLES, type Role } from '@poule-position/domaine';
  import type { CompteResume, DemandeEnAttente } from '@poule-position/protocole';
  import type { ClientSession, ErreurComptes } from '../lib/session';
  import { textes } from '../lib/textes';

  interface Proprietes {
    client: ClientSession;
    surSessionPerdue: () => void;
    /** Un compte vient d'être créé par l'acceptation : la liste des comptes se met à jour. */
    surAcceptation: (compte: CompteResume) => void;
    horsLigne: boolean;
  }

  let { client, surSessionPerdue, surAcceptation, horsLigne }: Proprietes = $props();

  const t = textes.comptes.demandes;
  const tc = textes.comptes;
  const formatDate = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

  let demandes: DemandeEnAttente[] = $state([]);
  let roles: Record<string, Role> = $state({});
  let enCours: string | null = $state(null);
  let aRefuser: string | null = $state(null);
  let erreur: ErreurComptes | null = $state(null);
  let acceptee: string | null = $state(null);

  function traiter(resultat: { ok: false; erreur: ErreurComptes }) {
    if (resultat.erreur === 'SESSION_INVALIDE') surSessionPerdue();
    else erreur = resultat.erreur;
  }

  async function charger() {
    const resultat = await client.demandesAcces();
    if (resultat.ok) demandes = resultat.demandes;
    else traiter(resultat);
  }

  /** Vrai si l’appel a réussi ; sinon l’erreur s’affiche. CA-4 : une demande déjà traitée par un autre administrateur
   * disparaît, avec le message. */
  async function reussite(resultat: { ok: true } | { ok: false; erreur: ErreurComptes }) {
    if (!resultat.ok) {
      traiter(resultat);
      if (resultat.erreur === 'DEMANDE_TRAITEE') await charger();
      return false;
    }
    return true;
  }

  async function accepter(demande: DemandeEnAttente) {
    enCours = demande.id;
    erreur = null;
    acceptee = null;
    try {
      const resultat = await client.accepterDemandeAcces(demande.id, roles[demande.id] ?? 'organisateur');
      if (resultat.ok) {
        demandes = demandes.filter((d) => d.id !== demande.id);
        acceptee = demande.nom;
        surAcceptation(resultat.compte);
      } else await reussite(resultat);
    } finally {
      enCours = null;
    }
  }

  async function refuser(demande: DemandeEnAttente) {
    enCours = demande.id;
    erreur = null;
    acceptee = null;
    try {
      if (await reussite(await client.refuserDemandeAcces(demande.id))) {
        demandes = demandes.filter((d) => d.id !== demande.id);
      }
      aRefuser = null;
    } finally {
      enCours = null;
    }
  }

  onMount(() => {
    void charger();
  });
</script>

{#if demandes.length > 0 || acceptee || erreur}
  <section class="carte attente" aria-labelledby="titre-demandes">
    <h2 id="titre-demandes">
      {t.titre}
      {#if demandes.length > 0}
        <span class="compteur" aria-label={t.nombre(demandes.length)}>{demandes.length}</span>
      {/if}
    </h2>
    {#if demandes.length > 0}<p class="explication">{t.explication}</p>{/if}
    {#if acceptee}<p class="succes" role="status">{t.acceptee(acceptee)}</p>{/if}
    {#if erreur}<p class="bandeau" role="alert">{tc.erreurs[erreur]}</p>{/if}
    {#if demandes.length > 0}
      <div class="tableau">
        <table>
          <thead>
            <tr>
              <th scope="col">{tc.colonnes.nom}</th>
              <th scope="col">{tc.colonnes.email}</th>
              <th scope="col">{t.demandeeLe}</th>
              <th scope="col">{tc.colonnes.role}</th>
              <th scope="col"><span class="masque">{tc.colonnes.actions}</span></th>
            </tr>
          </thead>
          <tbody>
            {#each demandes as demande (demande.id)}
              <tr>
                <td>{demande.nom}</td>
                <td>{demande.email}</td>
                <td>{formatDate.format(demande.demandeeLe)}</td>
                <td>
                  <select
                    aria-label={t.roleDe(demande.nom)}
                    value={roles[demande.id] ?? 'organisateur'}
                    onchange={(e) => (roles[demande.id] = e.currentTarget.value as Role)}
                    disabled={enCours === demande.id}
                  >
                    {#each ROLES as role (role)}<option value={role}>{textes.roles[role]}</option>{/each}
                  </select>
                </td>
                <td>
                  <div class="actions">
                    {#if aRefuser === demande.id}
                      <button
                        type="button"
                        class="danger"
                        onclick={() => refuser(demande)}
                        disabled={horsLigne || enCours === demande.id}
                      >
                        {t.confirmerRefus}
                      </button>
                      <button type="button" class="lien" onclick={() => (aRefuser = null)}>{tc.annuler}</button>
                    {:else}
                      <button
                        type="button"
                        class="principal"
                        onclick={() => accepter(demande)}
                        disabled={horsLigne || enCours === demande.id}
                        title={horsLigne ? tc.horsLigne : undefined}
                      >
                        {t.accepter}
                      </button>
                      <button
                        type="button"
                        class="secondaire danger-contour"
                        onclick={() => (aRefuser = demande.id)}
                        disabled={horsLigne || enCours === demande.id}
                        title={horsLigne ? tc.horsLigne : t.infobulleRefuser}
                      >
                        <span aria-hidden="true">✕</span><span class="masque">{t.refuser(demande.nom)}</span>
                      </button>
                    {/if}
                  </div>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </section>
{/if}

<style>
  .carte {
    display: grid;
    gap: 1rem;
    min-width: 0;
    padding: 1.25rem;
    border: 1px solid var(--accent-teinte-bordure);
    border-radius: 14px;
    background: var(--surface);
    box-shadow: inset 4px 0 0 var(--accent-fond);
  }

  h2 {
    display: flex;
    gap: 0.6rem;
    align-items: center;
    margin: 0;
    font-size: 1.15rem;
  }

  .compteur {
    padding: 0.1rem 0.55rem;
    border-radius: 999px;
    background: var(--accent-fond);
    color: var(--sur-accent);
    font-size: 0.85rem;
  }

  .explication {
    margin: 0;
    color: var(--texte-discret);
    font-size: 0.9rem;
  }

  .succes,
  .bandeau {
    margin: 0;
    padding: 0.7rem 0.9rem;
    border-radius: var(--rayon);
    background: var(--surface-2);
  }

  .succes {
    border: 1px solid var(--etat-ok);
  }

  .bandeau {
    border: 1px solid var(--etat-erreur);
  }

  /* Comme le tableau des comptes : il défile seul sur petit écran, jamais la page. */
  .tableau {
    position: relative;
    overflow-x: auto;
  }

  table {
    width: 100%;
    min-width: 40rem;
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
    vertical-align: middle;
  }

  select {
    box-sizing: border-box;
    min-height: 44px;
    padding: 0 0.75rem;
    border: 1px solid var(--bordure-champ);
    border-radius: var(--rayon);
    background: var(--fond);
    color: var(--texte);
    font: inherit;
  }

  .actions {
    display: flex;
    gap: 0.5rem;
    justify-content: flex-end;
  }

  button {
    min-height: 44px;
    padding: 0 1rem;
    border-radius: var(--rayon);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }

  button:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }

  .principal {
    border: none;
    background: var(--accent-fond);
    color: var(--sur-accent);
  }

  .secondaire {
    border: 1px solid var(--accent);
    background: transparent;
    color: var(--accent);
  }

  .danger-contour {
    border-color: var(--etat-erreur);
    color: var(--etat-erreur);
  }

  .danger {
    border: none;
    background: var(--etat-erreur);
    color: var(--fond);
  }

  .lien {
    border: none;
    background: none;
    color: var(--accent);
    text-decoration: underline;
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
