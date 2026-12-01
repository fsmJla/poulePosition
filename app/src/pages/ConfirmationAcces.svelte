<script lang="ts">
  // Confirmer une demande d'accès (US-197 CA-5 / CA-6, planche 64, panneau D), page publique ouverte par le lien reçu
  // par e-mail : elle montre le nom et l'e-mail de la demande, et seul le bouton confirme (certaines messageries ouvrent
  // les liens d'elles-mêmes pour les analyser). Le jeton est dans le fragment (#). Le réseau est exigé.
  import { onMount, untrack } from 'svelte';
  import { jetonDuFragment } from '@poule-position/protocole';
  import type { ClientSession, ErreurConfirmationAcces } from '../lib/session';
  import { textes } from '../lib/textes';

  interface Proprietes {
    client: ClientSession;
  }

  let { client }: Proprietes = $props();

  const t = textes.acces.confirmation;
  /** Jeton du lien, lu à l'ouverture de la page, puis relu si seul le fragment change (lien collé dans cet onglet). */
  let jeton = untrack(() => jetonDuFragment(location.hash));

  let demande: { nom: string; email: string } | null = $state(null);
  let erreur: ErreurConfirmationAcces | null = $state(jeton ? null : 'LIEN_INVALIDE');
  let enCours = $state(false);
  let confirmee = $state(false);
  let horsLigne = $state(!navigator.onLine);

  async function lireApercu() {
    if (!jeton || horsLigne) return;
    const resultat = await client.apercuDemandeAcces(jeton);
    if (resultat.ok) demande = { nom: resultat.nom, email: resultat.email };
    else erreur = resultat.erreur;
  }

  onMount(() => {
    const surReseau = () => {
      horsLigne = !navigator.onLine;
      if (!horsLigne && !demande && !erreur) void lireApercu();
    };
    const surFragment = () => {
      if (confirmee) return;
      jeton = jetonDuFragment(location.hash);
      demande = null;
      erreur = jeton ? null : 'LIEN_INVALIDE';
      void lireApercu();
    };
    window.addEventListener('online', surReseau);
    window.addEventListener('offline', surReseau);
    window.addEventListener('hashchange', surFragment);
    void lireApercu();
    return () => {
      window.removeEventListener('online', surReseau);
      window.removeEventListener('offline', surReseau);
      window.removeEventListener('hashchange', surFragment);
    };
  });

  async function confirmer() {
    if (!jeton || enCours || horsLigne) return;
    enCours = true;
    erreur = null;
    try {
      const resultat = await client.confirmerDemandeAcces(jeton);
      if (resultat.ok) {
        confirmee = true;
        // Le jeton ne sert plus : il ne doit pas rester dans l'historique.
        history.replaceState(null, '', location.pathname);
      } else erreur = resultat.erreur;
    } finally {
      enCours = false;
    }
  }
</script>

<main>
  {#if confirmee}
    <div class="pictogramme" aria-hidden="true">✓</div>
    <h1>{t.titreConfirmee}</h1>
    <p class="texte" role="status">{t.confirmee}</p>
  {:else}
    <h1>{t.titre}</h1>
    {#if erreur === 'LIEN_INVALIDE'}
      <p class="message" role="alert">{t.erreurs.LIEN_INVALIDE}</p>
    {:else}
      {#if demande}
        <p class="texte discret">{demande.nom} · {demande.email}</p>
      {/if}
      {#if horsLigne || erreur}
        <p class="message" role="alert">{horsLigne ? t.horsLigne : t.erreurs[erreur as ErreurConfirmationAcces]}</p>
      {/if}
      <button type="button" disabled={!demande || enCours || horsLigne} onclick={confirmer}>
        {enCours ? t.enCours : t.valider}
      </button>
    {/if}
  {/if}
</main>

<style>
  main {
    display: grid;
    justify-items: center;
    gap: 1.25rem;
    padding: 4rem 1rem;
  }

  h1 {
    margin: 0;
    text-align: center;
  }

  .texte {
    width: min(100%, 22rem);
    margin: 0;
    text-align: center;
  }

  .discret {
    color: var(--texte-discret);
  }

  .pictogramme {
    display: grid;
    place-items: center;
    width: 3.5rem;
    height: 3.5rem;
    border-radius: 999px;
    background: var(--accent-teinte);
    color: var(--accent);
    font-size: 1.6rem;
  }

  button {
    width: min(100%, 22rem);
    padding: 0.7rem;
    border: none;
    border-radius: var(--rayon);
    background: var(--accent-fond);
    color: var(--sur-accent);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }

  button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .message {
    width: min(100%, 22rem);
    margin: 0;
    padding: 0.6rem 0.75rem;
    border-left: 4px solid var(--etat-erreur);
    background: var(--surface);
  }
</style>
