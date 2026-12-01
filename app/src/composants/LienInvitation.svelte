<script lang="ts">
  // Lien d'invitation du club (US-196, planche 64, panneau A) : sous le formulaire « Nouveau compte », le lien à
  // partager pour demander un accès, « Copier le lien » et le menu « ⋯ » (régénérer, désactiver). Le jeton est dans le
  // fragment du lien (jamais envoyé à un hébergeur). Exige le réseau, comme toute la page « Comptes ».
  import { onMount } from 'svelte';
  import { lienInvitation } from '@poule-position/protocole';
  import MenuActions from './MenuActions.svelte';
  import type { ClientSession, ErreurComptes } from '../lib/session';
  import { textes } from '../lib/textes';

  interface Proprietes {
    client: ClientSession;
    surSessionPerdue: () => void;
    horsLigne: boolean;
  }

  let { client, surSessionPerdue, horsLigne }: Proprietes = $props();

  const t = textes.comptes.invitation;

  /** undefined : pas encore lu ; null : aucun lien actif. */
  let jeton: string | null | undefined = $state(undefined);
  let erreur: ErreurComptes | null = $state(null);
  let enCours = $state(false);
  let copie = $state(false);

  const lien = $derived(jeton ? lienInvitation(location.origin, jeton) : null);

  async function agir(action: 'lire' | 'regenerer' | 'desactiver') {
    enCours = true;
    erreur = null;
    try {
      const resultat = await client.invitation(action);
      if (resultat.ok) {
        jeton = resultat.jeton;
        copie = false;
      } else if (resultat.erreur === 'SESSION_INVALIDE') surSessionPerdue();
      else erreur = resultat.erreur;
    } finally {
      enCours = false;
    }
  }

  async function copier() {
    if (!lien) return;
    try {
      await navigator.clipboard.writeText(lien);
      copie = true;
      setTimeout(() => (copie = false), 2000);
    } catch {
      // CA limite : presse-papiers refusé, le lien reste affiché et sélectionnable.
    }
  }

  onMount(() => {
    void agir('lire');
  });
</script>

<div class="invitation" aria-labelledby="titre-invitation" role="group">
  <h3 id="titre-invitation">{t.titre}</h3>
  <p class="explication">{t.explication}</p>
  {#if horsLigne}
    <p class="discret" role="status">{textes.comptes.horsLigne}</p>
  {:else if erreur}
    <p class="erreur" role="alert">{textes.comptes.erreurs[erreur]}</p>
  {/if}
  {#if lien}
    <div class="ligne">
      <input
        class="lien"
        type="text"
        readonly
        value={lien}
        aria-label={t.lien}
        onfocus={(e) => e.currentTarget.select()}
      />
      <button type="button" class="secondaire" disabled={enCours || horsLigne} onclick={copier}>
        {copie ? t.copie : t.copier}
      </button>
      <MenuActions
        id="menu-invitation"
        etiquette={t.autresActions}
        actions={[
          {
            libelle: t.regenerer,
            surChoix: () => void agir('regenerer'),
            indisponible: horsLigne ? textes.comptes.horsLigne : undefined,
          },
          {
            libelle: t.desactiver,
            surChoix: () => void agir('desactiver'),
            indisponible: horsLigne ? textes.comptes.horsLigne : undefined,
          },
        ]}
      />
    </div>
  {:else if jeton === null}
    <div class="ligne">
      <p class="discret">{t.aucun}</p>
      <button type="button" class="secondaire" disabled={enCours || horsLigne} onclick={() => agir('regenerer')}>
        {t.creer}
      </button>
    </div>
  {/if}
</div>

<style>
  .invitation {
    display: grid;
    gap: 0.5rem;
    padding-top: 1rem;
    border-top: 1px solid var(--bordure);
  }

  h3 {
    margin: 0;
    font-size: 1rem;
  }

  .explication,
  .discret {
    margin: 0;
    color: var(--texte-discret);
    font-size: 0.9rem;
  }

  .erreur {
    margin: 0;
    color: var(--etat-erreur);
    font-size: 0.9rem;
  }

  .ligne {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem;
    align-items: center;
  }

  .lien {
    flex: 1 1 16rem;
    min-width: 0;
    min-height: 44px;
    box-sizing: border-box;
    padding: 0 0.75rem;
    border: 1px solid var(--bordure-champ);
    border-radius: var(--rayon);
    background: var(--surface-2);
    color: var(--texte-discret);
    font-family: ui-monospace, Consolas, monospace;
    font-size: 0.85rem;
  }

  button {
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

  button:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
</style>
