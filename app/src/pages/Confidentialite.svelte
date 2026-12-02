<script lang="ts">
  // Confidentialité et mentions légales (US-200) : page publique et statique, lisible sans compte et sans internet.
  // Information des personnes (RGPD art. 13, ADR-0014) et identification de l'éditeur et des hébergeurs (LCEN art. 6).
  import Lien from '../composants/Lien.svelte';
  import { RESPONSABLE } from '../lib/responsable';
  import { CHEMINS } from '../lib/routes';
  import { textes } from '../lib/textes';

  interface Proprietes {
    naviguer: (chemin: string) => void;
  }

  let { naviguer }: Proprietes = $props();

  const t = textes.confidentialite;
</script>

<main>
  <h1>{t.titre}</h1>

  <section aria-labelledby="titre-responsable">
    <h2 id="titre-responsable">{t.responsable.titre}</h2>
    <p>{t.responsable.texte(RESPONSABLE.nom)}</p>
    <p>{t.responsable.contact} <a href={`mailto:${RESPONSABLE.email}`}>{RESPONSABLE.email}</a></p>
  </section>

  <section aria-labelledby="titre-donnees">
    <h2 id="titre-donnees">{t.donnees.titre}</h2>
    {#each t.donnees.categories as categorie (categorie.nom)}
      <h3>{categorie.nom}</h3>
      <dl>
        <dt>{t.donnees.libelleContenu}</dt>
        <dd>{categorie.contenu}</dd>
        <dt>{t.donnees.libelleUsage}</dt>
        <dd>{categorie.usage}</dd>
        <dt>{t.donnees.libelleDuree}</dt>
        <dd>{categorie.duree}</dd>
      </dl>
    {/each}
    <p>{t.donnees.baseLegale}</p>
  </section>

  <section aria-labelledby="titre-navigateur">
    <h2 id="titre-navigateur">{t.navigateur.titre}</h2>
    <p>{t.navigateur.texte}</p>
  </section>

  <section aria-labelledby="titre-hebergement">
    <h2 id="titre-hebergement">{t.hebergement.titre}</h2>
    <p>{t.hebergement.texte}</p>
  </section>

  <section aria-labelledby="titre-droits">
    <h2 id="titre-droits">{t.droits.titre}</h2>
    <p>{t.droits.texte} <a href={`mailto:${RESPONSABLE.email}`}>{RESPONSABLE.email}</a></p>
    <p>{t.droits.cnil} <a href="https://www.cnil.fr/fr/plaintes" rel="noopener">www.cnil.fr</a></p>
  </section>

  <section aria-labelledby="titre-mentions">
    <h2 id="titre-mentions">{t.mentions.titre}</h2>
    <p>{t.mentions.editeur(RESPONSABLE.nom)}</p>
    <p>{t.mentions.hebergeurs}</p>
    <ul>
      <li>{t.mentions.vercel}</li>
      <li>{t.mentions.cloudflare}</li>
    </ul>
  </section>

  <p class="retour"><Lien chemin={CHEMINS.accueil} {naviguer}>{t.retour}</Lien></p>
</main>

<style>
  main {
    box-sizing: border-box;
    width: min(100%, 44rem);
    margin: 0 auto;
    padding: 2rem 1rem 4rem;
    overflow-wrap: anywhere;
  }

  h1 {
    margin: 0 0 1.5rem;
  }

  h2 {
    margin: 2rem 0 0.75rem;
    font-size: 1.2rem;
  }

  h3 {
    margin: 1.25rem 0 0.4rem;
    font-size: 1rem;
  }

  p,
  ul {
    margin: 0 0 0.75rem;
    line-height: 1.5;
  }

  dl {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 0.3rem 1rem;
    margin: 0;
  }

  dt {
    color: var(--texte-discret);
  }

  dd {
    margin: 0;
  }

  @media (max-width: 30rem) {
    dl {
      grid-template-columns: 1fr;
    }

    dd {
      margin-bottom: 0.4rem;
    }
  }

  a {
    color: var(--accent);
  }

  .retour {
    margin-top: 2rem;
  }
</style>
