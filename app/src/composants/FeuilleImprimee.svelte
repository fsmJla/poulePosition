<script lang="ts">
  // Gabarit commun d'une page imprimée (US-120 CA-3, ADR-0009, planches 23 à 30) : une feuille A4 (portrait ou paysage)
  // ou A3 paysage, avec l'en-tête (Poule Position, épreuve, arme, compétition, date, titre) et le pied (« Imprimé le … »,
  // « Page n / N »). À l'écran, la feuille se montre comme du papier ; à l'impression, chaque feuille est une page.
  import type { Snippet } from 'svelte';
  import { identiteImpression } from '../lib/identite-impression';
  import { logoImpression } from '../lib/logo-impression';
  import { textes } from '../lib/textes';

  interface Proprietes {
    /** Ligne discrète de l'en-tête : épreuve, arme, compétition, date. */
    contexte: string;
    titre: string;
    numero: number;
    total: number;
    imprimeLe: Date;
    /** Texte du pied, après la date d'impression. */
    pied?: string;
    /** Numérotation propre au document (« Poule 2 / 4 ») à la place de « Page n / N ». */
    pagination?: string;
    orientation?: 'portrait' | 'paysage';
    papier?: 'a4' | 'a3';
    /** À droite du titre (mention « Provisoire », QR code…). */
    aDroite?: Snippet;
    children: Snippet;
  }

  let {
    contexte,
    titre,
    numero,
    total,
    imprimeLe,
    pied,
    pagination,
    orientation = 'portrait',
    papier = 'a4',
    aDroite,
    children,
  }: Proprietes = $props();

  const t = textes.impressions;
  /** US-174 : le logo du club organisateur, à gauche de l'en-tête. */
  const logo = logoImpression();
  /**
   * US-183 (option B) : la couleur de l'épreuve en liseré sur toute la hauteur et sur la pastille de l'arme ; les
   * pastilles arme, catégorie, genre, individuel ou équipes en tête ; la couleur de la compétition en petit carré.
   */
  const identite = identiteImpression();
</script>

<section
  class="feuille {orientation} {papier}"
  aria-label={`${titre} · ${pagination ?? t.page(numero, total)}`}
  data-page={numero}
  style:--couleur-epreuve={identite ? `var(--epreuve-${identite.couleur})` : null}
>
  {#if identite}<div class="lisere" aria-hidden="true"></div>{/if}
  <header>
    {#if logo}<img class="logo" src={logo} alt={textes.fichiers.logo} />{/if}
    <div class="titres">
      <p class="contexte">
        {#if identite}
          <span class="pastilles">
            {#each identite.pastilles as pastille, i (i)}<span class="pastille" class:pleine={i === 0}>{pastille}</span
              >{/each}
          </span>
          {#if identite.couleurCompetition !== null}<span
              class="carre"
              style:background="var(--plan-{identite.couleurCompetition})"
              aria-hidden="true"
            ></span>{/if}
        {/if}
        <span>{t.marque} · {contexte}</span>
      </p>
      <h1>{titre}</h1>
    </div>
    {#if aDroite}<div class="droite">{@render aDroite()}</div>{/if}
  </header>
  <div class="contenu">{@render children()}</div>
  <footer>
    <span>{t.imprimeLe(imprimeLe)}{pied ? ` · ${pied}` : ''}</span>
    <span>{pagination ?? t.page(numero, total)}</span>
  </footer>
</section>

<style>
  /* Le papier reste noir sur blanc, quel que soit le thème de l'application. */
  .feuille {
    --encre: var(--papier-encre);
    --encre-discrete: var(--papier-encre-discrete);
    --trait: var(--papier-trait);
    --marque-papier: var(--papier-marque);
    display: flex;
    flex-direction: column;
    gap: 4mm;
    box-sizing: border-box;
    width: 210mm;
    height: 297mm;
    padding: 12mm 13mm 10mm;
    overflow: hidden;
    background: var(--papier-fond);
    color: var(--encre);
    font-family: var(--police-texte);
    font-size: 10pt;
    line-height: 1.35;
    box-shadow: var(--papier-ombre);
    page: a4portrait;
    position: relative;
  }

  /* US-183 : le liseré de la couleur de l'épreuve, sur toute la hauteur. US-184 : à 6 mm du bord, hors de la marge que
     les imprimantes n'impriment pas (il y était presque entièrement coupé). */
  .lisere {
    position: absolute;
    top: 6mm;
    bottom: 6mm;
    left: 6mm;
    width: 5mm;
    border-radius: 1mm;
    background: var(--couleur-epreuve);
    print-color-adjust: exact;
  }

  .feuille.paysage {
    width: 297mm;
    height: 210mm;
    page: a4paysage;
  }

  .feuille.paysage.a3 {
    width: 420mm;
    height: 297mm;
    page: a3paysage;
  }

  header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 6mm;
    padding-bottom: 2.5mm;
    border-bottom: 2px solid var(--marque-papier);
  }

  /* US-174 : le logo du club organisateur, 14 mm de haut au plus. */
  .logo {
    flex: none;
    align-self: center;
    width: auto;
    max-width: 40mm;
    max-height: 14mm;
    object-fit: contain;
  }

  .titres {
    flex: 1;
    min-width: 0;
  }

  .contexte {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 1mm 2mm;
    margin: 0;
    color: var(--encre-discrete);
    font-size: 9pt;
  }

  /* US-183 : arme (pleine, couleur de l'épreuve), puis catégorie, genre, individuel ou équipes (cerclées). */
  .pastilles {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 1.2mm;
  }

  .pastille {
    padding: 0.3mm 2.4mm;
    border: 0.5mm solid var(--couleur-epreuve);
    border-radius: 999px;
    color: var(--encre);
    font-family: var(--police-titre);
    font-size: 10pt;
    font-weight: 800;
    line-height: 1.3;
  }

  .pastille.pleine {
    background: var(--couleur-epreuve);
    color: var(--papier-fond);
    text-transform: uppercase;
    print-color-adjust: exact;
  }

  .carre {
    width: 2.6mm;
    height: 2.6mm;
    border-radius: 0.5mm;
    print-color-adjust: exact;
  }

  h1 {
    margin: 1mm 0 0;
    color: var(--marque-papier);
    font-family: var(--police-titre);
    font-size: 21pt;
    line-height: 1.15;
  }

  .contenu {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 4mm;
    min-height: 0;
  }

  footer {
    display: flex;
    justify-content: space-between;
    gap: 6mm;
    padding-top: 2mm;
    border-top: 1px solid var(--trait);
    color: var(--encre-discrete);
    font-size: 9pt;
  }

  @media print {
    /* US-184 : un rien sous la hauteur de la page, pour qu'un arrondi du navigateur n'ajoute pas une page vide (imprimée
       avec le fond sombre de l'application). */
    .feuille {
      height: 296mm;
      box-shadow: none;
      break-after: page;
    }

    .feuille.paysage {
      height: 209mm;
    }

    .feuille.paysage.a3 {
      height: 296mm;
    }

    .feuille:last-child {
      break-after: auto;
    }
  }

  @page a4portrait {
    size: A4 portrait;
    margin: 0;
  }

  @page a4paysage {
    size: A4 landscape;
    margin: 0;
  }

  @page a3paysage {
    size: A3 landscape;
    margin: 0;
  }
</style>
