<script lang="ts">
  // Demander un accès (US-197 CA-1 à CA-4, planche 64, panneaux B et C), page publique ouverte par le lien
  // d'invitation du club (US-196) : nom et e-mail, puis « Vérifiez votre boîte mail ». Le jeton d'invitation est dans
  // le fragment de l'adresse (#), jamais envoyé à un hébergeur. La réponse est la même quel que soit l'e-mail (CA-4).
  // La demande exige le réseau.
  import { onMount, untrack } from 'svelte';
  import { validerEmail, validerNom } from '@poule-position/domaine';
  import { jetonDuFragment } from '@poule-position/protocole';
  import Lien from '../composants/Lien.svelte';
  import { CHEMINS } from '../lib/routes';
  import type { ClientSession, ErreurDemandeAcces } from '../lib/session';
  import { textes } from '../lib/textes';

  interface Proprietes {
    client: ClientSession;
    naviguer: (chemin: string) => void;
  }

  let { client, naviguer }: Proprietes = $props();

  const t = textes.acces.demande;
  /**
   * Jeton du lien d'invitation, lu à l'ouverture de la page, puis relu si seul le fragment change (lien collé dans un
   * onglet déjà ouvert sur cette page : le navigateur ne la recharge pas).
   */
  let invitation = untrack(() => jetonDuFragment(location.hash));

  let nom = $state('');
  let email = $state('');
  let enCours = $state(false);
  let envoye = $state(false);
  let erreur: ErreurDemandeAcces | null = $state(invitation ? null : 'INVITATION_INVALIDE');
  let horsLigne = $state(!navigator.onLine);

  const valide = $derived(validerNom(nom) === null && validerEmail(email) === null);

  onMount(() => {
    const surReseau = () => (horsLigne = !navigator.onLine);
    const surFragment = () => {
      invitation = jetonDuFragment(location.hash);
      erreur = invitation ? null : 'INVITATION_INVALIDE';
      envoye = false;
    };
    window.addEventListener('online', surReseau);
    window.addEventListener('offline', surReseau);
    window.addEventListener('hashchange', surFragment);
    return () => {
      window.removeEventListener('online', surReseau);
      window.removeEventListener('offline', surReseau);
      window.removeEventListener('hashchange', surFragment);
    };
  });

  async function demander(evenement: SubmitEvent) {
    evenement.preventDefault();
    if (!invitation || !valide || enCours || horsLigne) return;
    enCours = true;
    erreur = null;
    try {
      const resultat = await client.demanderAcces({ invitation, nom, email });
      if (resultat.ok) envoye = true;
      else erreur = resultat.erreur;
    } finally {
      enCours = false;
    }
  }
</script>

<main>
  {#if envoye}
    <div class="pictogramme" aria-hidden="true">✉</div>
    <h1>{t.titreEnvoye}</h1>
    <p class="texte" role="status">{t.envoye}</p>
  {:else}
    <h1>{t.titre}</h1>
    <p class="texte">{t.explication}</p>
    {#if erreur === 'INVITATION_INVALIDE'}
      <p class="message" role="alert">{t.erreurs.INVITATION_INVALIDE}</p>
    {:else}
      <form onsubmit={demander} novalidate>
        <div class="champ">
          <label for="nom-acces">{t.nom}</label>
          <input id="nom-acces" type="text" autocomplete="name" bind:value={nom} disabled={enCours} />
        </div>
        <div class="champ">
          <label for="email-acces">{t.email}</label>
          <input id="email-acces" type="email" autocomplete="email" bind:value={email} disabled={enCours} />
        </div>
        {#if horsLigne || erreur}
          <p class="message" role="alert">{horsLigne ? t.horsLigne : t.erreurs[erreur as ErreurDemandeAcces]}</p>
        {/if}
        <button type="submit" disabled={!valide || enCours || horsLigne}>{enCours ? t.enCours : t.valider}</button>
      </form>
    {/if}
  {/if}
  <p class="texte discret">
    {t.dejaUnCompte}
    <Lien chemin={CHEMINS.connexion} {naviguer}>{t.seConnecter}</Lien>
  </p>
  <!-- US-200 : information sur les données, là où on les saisit. -->
  <p class="texte discret"><Lien chemin={CHEMINS.confidentialite} {naviguer}>{textes.confidentialite.lien}</Lien></p>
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
  }

  .discret {
    color: var(--texte-discret);
    font-size: 0.9rem;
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

  form {
    display: grid;
    gap: 1rem;
    width: min(100%, 22rem);
  }

  .champ {
    display: grid;
    gap: 0.3rem;
  }

  label {
    font-weight: 600;
  }

  input {
    padding: 0.6rem 0.75rem;
    border: 1px solid var(--bordure-champ);
    border-radius: var(--rayon);
    background: var(--fond);
    color: var(--texte);
    font: inherit;
  }

  button {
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
