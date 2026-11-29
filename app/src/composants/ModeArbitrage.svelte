<script lang="ts" module>
  /** Un tireur (ou une équipe) tel que l'écran d'arbitrage le montre. */
  export interface TireurArbitre {
    nom: string;
    prenom: string;
    /** Club (poule) ou rang (tableau) ; le côté de piste s'y ajoute. */
    detail: string;
  }

  /** US-162 CA-6 : le score de fin, dans l'ordre tireurA puis tireurB. */
  export interface FinArbitre {
    touchesA: number;
    touchesB: number;
    auTemps: boolean;
    /** US-166 CA-3 : à égalité, le vainqueur par priorité (0 : tireurA, 1 : tireurB). */
    priorite: 0 | 1 | null;
  }
</script>

<script lang="ts">
  // Mode arbitrage d'un match sur smartphone (US-162, planches 45 et 49) : le score touche après touche et le chrono,
  // puis l'envoi à la table par la saisie existante. L'état est gardé sur le téléphone à chaque changement (veille,
  // rechargement, réseau coupé : CA-8) ; l'écran reste allumé tant que le chrono tourne.
  import type { Snippet } from 'svelte';
  import { onMount } from 'svelte';
  import { arbitrage } from '@poule-position/domaine';
  import { alerterFinDuTemps, garderEcranAllume, vibrer } from '../lib/alerte-arbitrage';
  import { effacerArbitrage, lireArbitrage, ecrireArbitrage } from '../lib/memoire-arbitrage';
  import { textes } from '../lib/textes';
  import Icone from './Icone.svelte';
  import SelecteurTheme from './SelecteurTheme.svelte';
  import { coteDePiste, ordreDePiste } from './PaveScore.svelte';

  interface Proprietes {
    titre: string;
    sousTitre: string;
    table: boolean;
    /** Dans l'ordre tireurA, tireurB. */
    tireurs: [TireurArbitre, TireurArbitre];
    regles: arbitrage.ReglesArbitrage;
    /** Clé de l'arbitrage gardé sur le téléphone (épreuve et match). */
    cle: string;
    /** US-159 : côtés de piste inversés (un gaucher), partagé avec la saisie. */
    inverse: boolean;
    inverser: () => void;
    /** Vrai une fois le score envoyé : la suite (en attente, enregistré) remplace les boutons. */
    envoye: boolean;
    envoyer: (fin: FinArbitre) => void;
    /** US-162 CA-7 : retour à la saisie, préremplie avec le score en cours (tireurA, tireurB). */
    retour: (scores: [number, number]) => void;
    /** Ce que la saisie montre après l'envoi (en attente, enregistré, match suivant). */
    suite: Snippet;
    /** US-167 : par équipes, les titulaires de chaque équipe (tireurA, tireurB), null s'ils ne sont pas connus. */
    titulaires?: [Titulaire[] | null, Titulaire[] | null];
  }

  type Titulaire = { nom: string; prenom: string };

  let {
    titre,
    sousTitre,
    table,
    tireurs,
    regles,
    cle,
    inverse,
    inverser,
    envoye,
    envoyer,
    retour,
    suite,
    titulaires = [null, null],
  }: Proprietes = $props();

  const t = textes.saisie.arbitrage;
  const tm = textes.saisie.match;

  // svelte-ignore state_referenced_locally
  let etat = $state<arbitrage.EtatArbitrage>(lireArbitrage(cle) ?? arbitrage.nouvelArbitrage(regles));
  let maintenant = $state(Date.now());
  let feuille = $state<'menu' | 'zero' | 'temps' | 'noir' | 'retirer' | 'relais' | null>(null);
  /** US-164 : le tireur (et le carton) visé par la feuille « noir » ou « retirer ». */
  let cible = $state<{ tireur: 0 | 1; index: number }>({ tireur: 0, index: 0 });
  let pulse = $state<0 | 1 | 2 | null>(null);

  const reste = $derived(arbitrage.tempsRestant(etat, maintenant));
  /** US-163 : le repos entre deux périodes. */
  const repos = $derived(arbitrage.reposRestant(etat, maintenant));
  const enMarche = $derived(etat.marcheDepuis !== null);
  const actif = $derived(etat.phase === 'combat' && !envoye);

  /** Chaque changement d'état est gardé sur le téléphone (CA-8). */
  function changer(nouvel: arbitrage.EtatArbitrage) {
    if (nouvel === etat) return;
    etat = nouvel;
    ecrireArbitrage(cle, nouvel);
  }

  onMount(() => {
    let precedent = 0;
    let dernierSans = arbitrage.sansTouche(etat, Date.now());
    const tic = setInterval(() => {
      maintenant = Date.now();
      // US-165 CA-1 : une vibration au passage de la minute sans touche.
      const sans = arbitrage.sansTouche(etat, maintenant);
      if (
        etat.marcheDepuis !== null &&
        dernierSans < arbitrage.RAPPEL_SANS_TOUCHE_MS &&
        sans >= arbitrage.RAPPEL_SANS_TOUCHE_MS
      ) {
        vibrer();
      }
      dernierSans = sans;
      const avance = arbitrage.avancer(etat, regles, maintenant);
      if (avance !== etat) {
        if (arbitrage.tempsEcoule(etat, avance)) alerterFinDuTemps();
        changer(avance);
      } else if (etat.marcheDepuis !== null && maintenant - precedent > 1_000) {
        // Chrono en marche : l'instant est gardé chaque seconde, pour le reprendre arrêté après un rechargement.
        precedent = maintenant;
        ecrireArbitrage(cle, etat);
      }
    }, 100);
    return () => clearInterval(tic);
  });

  // L'écran reste allumé tant que le chrono tourne (CA-8).
  $effect(() => {
    if (!enMarche) return;
    return garderEcranAllume();
  });

  const toucher = (tireur: 0 | 1, delta: 1 | -1) => {
    const nouvel = arbitrage.marquer(etat, regles, tireur, delta, Date.now());
    if (nouvel !== etat && delta > 0) pulse = tireur;
    changer(nouvel);
  };
  const double = () => {
    pulse = 2;
    changer(arbitrage.coupDouble(etat, regles, Date.now()));
  };

  // Chrono : toucher bascule « Allez » / « Halte » ; un appui long ouvre la correction du temps.
  let appuiLong: ReturnType<typeof setTimeout> | null = null;
  let longDetecte = false;
  function appuyerChrono() {
    longDetecte = false;
    appuiLong = setTimeout(() => {
      longDetecte = true;
      changer(arbitrage.arreter(etat, Date.now()));
      feuille = 'temps';
    }, 500);
  }
  const relacherChrono = () => {
    if (appuiLong) clearTimeout(appuiLong);
    appuiLong = null;
  };
  function toucherChrono() {
    if (longDetecte) {
      longDetecte = false;
      return;
    }
    changer(arbitrage.basculerChrono(etat, Date.now()));
  }
  const corriger = (secondes: number) =>
    changer(arbitrage.corrigerTemps(etat, regles, etat.resteMs + secondes * 1_000));

  function remettreAZero() {
    effacerArbitrage(cle);
    etat = arbitrage.nouvelArbitrage(regles);
    feuille = null;
  }

  const finTexte = $derived.by(() => {
    if (!etat.fin) return '';
    const [a, b] = etat.scores;
    const nom = tireurs[etat.fin.vainqueur].nom;
    const [haut, bas] = [Math.max(a, b), Math.min(a, b)];
    if (etat.fin.mode === 'exclusion') return t.exclusion(tireurs[etat.fin.vainqueur === 0 ? 1 : 0].nom);
    if (etat.fin.mode === 'priorite') return t.victoirePriorite(nom, a);
    if (etat.fin.mode === 'minute') return t.victoireMinute(nom, haut, bas);
    return etat.fin.mode === 'temps' ? tm.victoireAuTemps(nom, haut, bas) : tm.victoire(nom, haut, bas);
  });

  // US-166 CA-1 : tirage au sort animé : la lumière passe d'un tireur à l'autre en ralentissant (environ 5 s).
  let eclaire = $state<0 | 1 | null>(null);
  let tirage = $state(false);
  function tirerAuSort(
    fin: (gagnant: 0 | 1) => arbitrage.EtatArbitrage = (g) => arbitrage.tirerPriorite(etat, regles, g),
  ) {
    if (tirage) return;
    const gagnant = (crypto.getRandomValues(new Uint32Array(1))[0]! % 2) as 0 | 1;
    const delais: number[] = [];
    let delai = 60;
    let total = 0;
    while (total + delai < 4_700) {
      delais.push(delai);
      total += delai;
      delai = Math.min(Math.round(delai * 1.18), 550);
    }
    delais.push(5_000 - total);
    let courant: 0 | 1 = delais.length % 2 === 1 ? gagnant : gagnant === 0 ? 1 : 0;
    let pas = 0;
    tirage = true;
    const suivant = () => {
      if (pas >= delais.length) {
        eclaire = null;
        tirage = false;
        changer(fin(gagnant));
        return;
      }
      eclaire = courant;
      courant = courant === 0 ? 1 : 0;
      setTimeout(suivant, delais[pas++]);
    };
    suivant();
  }

  // US-167 : relais par équipes : qui tire, son numéro ; sans les titulaires (vue ancienne), « Tireur n ».
  const taille = $derived(regles.relais?.taille ?? 3);
  const nomTitulaire = (equipe: 0 | 1, indice: number) => {
    const titulaire = titulaires[equipe]?.[indice];
    return titulaire ? `${titulaire.nom} ${titulaire.prenom}`.trim() : t.tireurNumero(indice + 1);
  };
  const nomCourt = (equipe: 0 | 1, indice: number) => titulaires[equipe]?.[indice]?.nom || t.tireurNumero(indice + 1);
  const enRelais = $derived(arbitrage.tireursDuRelais(etat, regles));
  const relaisCourant = $derived(regles.relais?.liste[etat.relais] ?? null);
  /** US-170 CA-4 : les repères d'une équipe (A, B / C, D à deux ; 1 à 3 / 4 à 6 à trois), une fois le tirage fait. */
  const reperes = (equipe: 0 | 1) => {
    const premiere = etat.equipes?.premiere;
    if (premiere === null || premiere === undefined) return null;
    const de = equipe === premiere ? 1 : taille + 1;
    return Array.from({ length: taille }, (_, i) => arbitrage.repereNumero(taille, de + i));
  };
  const repere = (numero: number) => arbitrage.repereNumero(taille, numero);

  /** US-164 : jaune et rouge tout de suite ; le noir après confirmation. */
  function carton(tireur: 0 | 1, couleur: arbitrage.Carton) {
    if (couleur === 'noir') {
      cible = { tireur, index: 0 };
      feuille = 'noir';
      return;
    }
    const avant = etat.scores;
    const nouvel = arbitrage.donnerCarton(etat, regles, tireur, couleur, Date.now());
    if (nouvel.scores !== avant) pulse = tireur === 0 ? 1 : 0;
    changer(nouvel);
  }
  // US-164 CA-4 : un appui long sur un carton reçu propose de le retirer.
  let appuiCarton: ReturnType<typeof setTimeout> | null = null;
  function appuyerCarton(tireur: 0 | 1, index: number) {
    appuiCarton = setTimeout(() => {
      cible = { tireur, index };
      feuille = 'retirer';
    }, 500);
  }
  const relacherCarton = () => {
    if (appuiCarton) clearTimeout(appuiCarton);
    appuiCarton = null;
  };
  const nomsCartons = { jaune: t.cartonJaune, rouge: t.cartonRouge, noir: t.cartonNoir };

  function envoyerScore() {
    const score = arbitrage.scoreAEnvoyer(etat, regles);
    if (score) envoyer(score);
  }

  /** mm:ss, et les dixièmes sous les 10 dernières secondes (CA-4). */
  function formater(ms: number): { principal: string; dixiemes: string | null } {
    if (ms > 0 && ms < 10_000) {
      const dixiemes = Math.ceil(ms / 100);
      return { principal: `0:0${Math.floor(dixiemes / 10)}`, dixiemes: `.${dixiemes % 10}` };
    }
    const secondes = Math.ceil(ms / 1_000);
    return { principal: `${Math.floor(secondes / 60)}:${String(secondes % 60).padStart(2, '0')}`, dixiemes: null };
  }
  const affiche = $derived(formater(reste));
  const afficheRepos = $derived(formater(repos));
  /** US-165 : le temps de match depuis la dernière touche, et le rappel à 1 min. */
  const sans = $derived(arbitrage.sansTouche(etat, maintenant));
  const rappel = $derived(!envoye && arbitrage.rappelSansTouche(etat, maintenant));
  const minSec = (ms: number) => {
    const s = Math.floor(ms / 1_000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  const minutes = $derived(Math.round(regles.dureeMs / 60_000));
</script>

{#snippet cadre(k: 0 | 1)}
  {@const tireur = tireurs[k]}
  {@const cote = coteDePiste(k, inverse)}
  <section
    class="cote {cote}"
    class:vainqueur={etat.fin?.vainqueur === k}
    class:eclaire={eclaire === k}
    aria-label={tireur.nom}
    data-tireur={k === 0 ? 'A' : 'B'}
  >
    {#if etat.priorite === k && etat.phase !== 'egalite'}<span class="marque-priorite">{t.priorite}</span>{/if}
    {#if enRelais}
      <div class="equipe-nom">{tireur.nom}</div>
      <div class="nom">
        <span class="num">{repere(enRelais[k].numero)}</span>{nomCourt(k, enRelais[k].titulaire)}
      </div>
    {:else}
      <div class="nom">
        {tireur.nom}{#if tireur.prenom}&nbsp;<span>{tireur.prenom}</span>{/if}
      </div>
    {/if}
    <div class="detail">{t.cote(tireur.detail, cote)}</div>
    <div class="cartons-recus" role="group" aria-label={t.cartonsRecus(tireur.nom)}>
      {#each etat.cartons[k] as recu, i (i)}
        <button
          type="button"
          class="carton {recu}"
          aria-label={t.cartonRecu(nomsCartons[recu])}
          title={t.cartonRecu(nomsCartons[recu])}
          disabled={envoye}
          onpointerdown={() => appuyerCarton(k, i)}
          onpointerup={relacherCarton}
          onpointerleave={relacherCarton}
          onpointercancel={relacherCarton}
          oncontextmenu={(e) => e.preventDefault()}
        ></button>
      {/each}
    </div>
    {#key `${etat.scores[k]}-${pulse}`}
      <div class="score" class:pulse={pulse === k || pulse === 2} aria-live="polite" data-score>
        {etat.scores[k]}
      </div>
    {/key}
    <div class="boutons-score">
      <button
        type="button"
        class="moins"
        disabled={!actif}
        aria-label={t.moinsUn(tireur.nom)}
        title={t.moinsUn(tireur.nom)}
        onclick={() => toucher(k, -1)}>−</button
      >
      <button
        type="button"
        class="plus"
        disabled={!actif}
        aria-label={t.plusUn(tireur.nom)}
        title={t.plusUn(tireur.nom)}
        onclick={() => toucher(k, 1)}>+1</button
      >
    </div>
    <div class="donner">
      {#each ['jaune', 'rouge', 'noir'] as const as couleur (couleur)}
        <button
          type="button"
          disabled={!actif}
          aria-label={t.donnerCarton(nomsCartons[couleur], tireur.nom)}
          title={t.donnerCarton(nomsCartons[couleur], tireur.nom)}
          onclick={() => carton(k, couleur)}><i class="carton {couleur}"></i></button
        >
      {/each}
    </div>
  </section>
{/snippet}

<header class="entete">
  <button
    type="button"
    class="icone"
    aria-label={t.retourSaisieAide}
    title={t.retourSaisieAide}
    onclick={() => retour(etat.scores)}
  >
    <Icone nom="flecheGauche" />
  </button>
  <div class="titres">
    <span class="titre">{titre}</span>
    <span class="sous-titre">{sousTitre}</span>
  </div>
  <span
    class="point"
    class:connectee={table}
    role="status"
    aria-label={table ? textes.saisie.tableConnectee : textes.saisie.tableDeconnectee}
    title={table ? textes.saisie.tableConnectee : textes.saisie.tableDeconnectee}
  ></span>
  <button
    type="button"
    class="icone"
    aria-label={t.autresActions}
    title={t.autresActions}
    onclick={() => (feuille = 'menu')}
  >
    <Icone nom="troisPoints" />
  </button>
</header>

<main class="arbitrage">
  <div class="bande">
    {#if regles.relais && etat.phase === 'preparation'}
      <span class="pastille">{t.relaisA(regles.relais.liste.length, regles.touches)}</span>
    {:else if etat.minuteSupplementaire}
      <span class="pastille accent">{t.minuteSupplementaire}</span>
      <span class="pastille">{t.premiereTouche}</span>
    {:else if regles.relais && relaisCourant}
      <span class="pastille accent">{t.relais(etat.relais + 1, regles.relais.liste.length)}</span>
      <span class="pastille">{t.jusqua(relaisCourant.jusqua)}</span>
    {:else if regles.periodes > 1}
      <span class="pastille accent">{t.periode(etat.periode, regles.periodes)}</span>
      <span class="pastille">{t.tempsPeriodes(minutes, Math.round(regles.reposMs / 60_000))}</span>
    {:else}
      <span class="pastille">{t.touchesTemps(regles.touches, minutes)}</span>
    {/if}
  </div>

  {#if rappel}
    <div class="rappel" role="status">
      <span>{t.rappelSansTouche}</span>
      <button
        type="button"
        aria-label={t.fermerRappel}
        title={t.fermerRappel}
        onclick={() => changer(arbitrage.fermerRappel(etat))}><Icone nom="croix" /></button
      >
    </div>
  {/if}

  {#if etat.phase === 'preparation' && etat.equipes}
    {@const prep = etat.equipes}
    <section class="bloc" aria-labelledby="titre-alternance">
      <h2 id="titre-alternance">{t.tirageTitre}</h2>
      <p class="aide-tirage">{t.tirageAide(taille)}</p>
      <div class="choix-equipes" role="group" aria-label={t.tirageTitre}>
        {#each [0, 1] as const as k (k)}
          {@const r = reperes(k)}
          <button
            type="button"
            class:eclaire={eclaire === k}
            aria-pressed={prep.premiere === k}
            aria-label={t.designerGagnante(tireurs[k].nom)}
            disabled={tirage}
            onclick={() => changer(arbitrage.choisirPremiere(etat, k))}
            >{tireurs[k].nom}<small
              >{prep.premiere === k
                ? t.gagnante
                : prep.premiere === null
                  ? t.designer
                  : ''}{#if r && taille === 3}{` · ${t.reperes(r)}`}{/if}</small
            ></button
          >
        {/each}
      </div>
      {#if prep.premiere === null}
        <button
          type="button"
          class="neutre tirer"
          disabled={tirage}
          onclick={() => tirerAuSort((g) => arbitrage.choisirPremiere(etat, g))}
          ><Icone nom="de" />{tirage ? t.tirageEnCours : t.tirerAuSort}</button
        >
      {:else if etat.scores[0] + etat.scores[1] === 0}
        <button type="button" class="lien-tirage" onclick={() => changer(arbitrage.refaireTirage(etat))}
          >{t.refaireTirageEquipes}</button
        >
      {/if}
    </section>
    {#if taille === 2 && prep.premiere !== null}
      {@const gagnante = prep.premiere}
      {@const autre = gagnante === 0 ? 1 : 0}
      <section class="bloc" aria-labelledby="titre-schema">
        <h2 id="titre-schema">{t.schemaTitre(tireurs[gagnante].nom)}</h2>
        <div class="choix-equipes schemas">
          {#each ['ABAB', 'ABBA'] as const as schema (schema)}
            <button
              type="button"
              aria-pressed={prep.schema === schema}
              onclick={() => changer(arbitrage.choisirSchema(etat, schema))}
              >{schema}<small>{t.schemaAutre(tireurs[autre].nom, schema === 'ABAB' ? 'CDDC' : 'CDCD')}</small></button
            >
          {/each}
        </div>
      </section>
    {/if}
    {#each [0, 1] as const as k (k)}
      {@const r = reperes(k)}
      <section class="bloc" aria-label={t.ordreDe(tireurs[k].nom)}>
        <h2>
          {t.ordreDe(tireurs[k].nom)}{#if r}&nbsp;· {t.reperes(r)}{/if}
        </h2>
        <ol class="ordre">
          {#each prep.ordres[k] as indice, rang (indice)}
            <li>
              <b>{r ? r[rang] : '·'}</b>
              <span>{nomTitulaire(k, indice)}</span>
              <button
                type="button"
                disabled={rang === 0}
                aria-label={t.monter(nomTitulaire(k, indice))}
                title={t.monter(nomTitulaire(k, indice))}
                onclick={() => changer(arbitrage.deplacerTitulaire(etat, k, rang, -1))}><Icone nom="chevron" /></button
              >
              <button
                type="button"
                class="descendre"
                disabled={rang === prep.ordres[k].length - 1}
                aria-label={t.descendre(nomTitulaire(k, indice))}
                title={t.descendre(nomTitulaire(k, indice))}
                onclick={() => changer(arbitrage.deplacerTitulaire(etat, k, rang, 1))}><Icone nom="chevron" /></button
              >
            </li>
          {/each}
        </ol>
      </section>
    {/each}
    <div class="pied">
      <button type="button" class="neutre" onclick={() => retour(etat.scores)}>{t.retourSaisie}</button>
      <button
        type="button"
        class="principal"
        disabled={!arbitrage.pretACommencer(etat)}
        onclick={() => changer(arbitrage.commencerRencontre(etat))}
        >{etat.scores[0] + etat.scores[1] > 0 ? t.reprendreRencontre : t.commencer}</button
      >
    </div>
  {:else}
    <div class="duel">
      {@render cadre(ordreDePiste(inverse)[0] as 0 | 1)}
      <div class="milieu">
        <button type="button" class="echange" aria-label={t.inverser} title={t.inverser} onclick={inverser}>
          <Icone nom="echange" taille={18} />
        </button>
        {#if regles.coupDouble}
          <button
            type="button"
            class="double"
            disabled={!actif || etat.minuteSupplementaire}
            aria-label={t.coupDoubleAide}
            title={t.coupDoubleAide}
            onclick={double}><span>{t.coupDouble}</span></button
          >
        {/if}
      </div>
      {@render cadre(ordreDePiste(inverse)[1] as 0 | 1)}
    </div>

    {#if etat.phase === 'combat'}
      <button
        type="button"
        class="chrono"
        class:tourne={enMarche}
        class:zero={reste === 0}
        aria-label={enMarche ? t.chronoEnMarche : t.chronoArrete}
        onpointerdown={appuyerChrono}
        onpointerup={relacherChrono}
        onpointerleave={relacherChrono}
        onpointercancel={relacherChrono}
        oncontextmenu={(e) => e.preventDefault()}
        onclick={toucherChrono}
      >
        <span class="etat">{enMarche ? t.allez : t.halte}</span>
        <span class="temps" role="timer" data-temps
          >{affiche.principal}{#if affiche.dixiemes}<small>{affiche.dixiemes}</small>{/if}</span
        >
        {#if !etat.minuteSupplementaire}
          <span class="sans" class:alerte={sans >= arbitrage.RAPPEL_SANS_TOUCHE_MS} data-sans
            >{t.sansTouche(minSec(sans))}</span
          >
        {/if}
      </button>
      <p class="aide">{t.aideChrono}</p>
    {:else if etat.phase === 'repos'}
      <button
        type="button"
        class="chrono repos"
        aria-label={etat.reposDepuis !== null ? t.reposSuspendre : t.reposReprendre}
        onclick={() => changer(arbitrage.basculerRepos(etat, Date.now()))}
      >
        <span class="etat">{t.repos(etat.periode + 1)}</span>
        <span class="temps" role="timer" data-repos
          >{afficheRepos.principal}{#if afficheRepos.dixiemes}<small>{afficheRepos.dixiemes}</small>{/if}</span
        >
        <span class="etat">{etat.reposDepuis !== null ? t.reposSuspendre : t.reposSuspendu}</span>
      </button>
      <button type="button" class="neutre passer" onclick={() => changer(arbitrage.passerRepos(etat, regles))}
        >{t.passerRepos}</button
      >
    {:else if etat.phase === 'egalite'}
      <div class="carte-fin" role="status">
        <strong>{t.egalite(etat.scores[0], etat.scores[1])}</strong>
        <span>{t.egaliteAide}</span>
      </div>
      {#if !envoye}
        <button type="button" class="principal tirer" disabled={tirage} onclick={() => tirerAuSort()}>
          <Icone nom="de" />{tirage ? t.tirageEnCours : t.tirerPriorite}
        </button>
      {/if}
    {:else}
      <div class="carte-fin" role="status">
        <span>{t.termine}</span>
        <strong>{finTexte}</strong>
      </div>
    {/if}

    {#if envoye}
      {@render suite()}
    {:else if etat.fin?.mode === 'exclusion'}
      <p class="note">{t.exclusionAide}</p>
      <div class="pied">
        <button type="button" class="neutre" onclick={() => retour(etat.scores)}>{t.retourSaisie}</button>
      </div>
    {:else if etat.phase === 'fin'}
      <div class="pied">
        <button type="button" class="neutre" onclick={() => changer(arbitrage.reprendre(etat, regles))}
          >{t.reprendre}</button
        >
        <button type="button" class="principal" disabled={!table} onclick={envoyerScore}>{t.envoyer}</button>
      </div>
      {#if !table}<p class="note">{tm.suspendue}</p>{/if}
    {:else}
      <div class="pied">
        <button type="button" class="neutre" onclick={() => retour(etat.scores)}>{t.retourSaisie}</button>
        {#if etat.phase === 'egalite'}
          <button type="button" class="neutre" onclick={() => changer(arbitrage.reprendre(etat, regles))}
            >{t.reprendre}</button
          >
        {/if}
        {#if regles.relais}
          <button type="button" class="neutre avec-icone" onclick={() => (feuille = 'relais')}
            ><Icone nom="liste" />{t.listeRelais}</button
          >
        {/if}
      </div>
    {/if}
  {/if}

  {#if feuille}
    <div class="voile" role="presentation" onclick={(e) => e.target === e.currentTarget && (feuille = null)}>
      <div class="feuille" role="dialog" aria-modal="true" aria-labelledby="titre-feuille-arbitrage">
        {#if feuille === 'temps'}
          <h2 id="titre-feuille-arbitrage">{t.corrigerTemps}</h2>
          <p class="valeur" data-temps-corrige>{formater(etat.resteMs).principal}</p>
          <div class="pas">
            {#each [-10, -1, 1, 10] as pas (pas)}
              <button type="button" onclick={() => corriger(pas)}>{pas > 0 ? `+${pas}` : `−${-pas}`} s</button>
            {/each}
          </div>
          <button type="button" class="principal" onclick={() => (feuille = null)}>{t.valider}</button>
        {:else if feuille === 'menu'}
          <h2 id="titre-feuille-arbitrage">{t.autresActions}</h2>
          <div class="menu">
            {#if etat.equipes && etat.phase === 'combat'}
              <button
                type="button"
                onclick={() => {
                  changer(arbitrage.modifierOrdre(etat, Date.now()));
                  feuille = null;
                }}>{t.modifierOrdre}</button
              >
            {/if}
            {#if arbitrage.prioriteModifiable(etat)}
              <button
                type="button"
                onclick={() => {
                  changer(arbitrage.annulerPriorite(etat));
                  feuille = null;
                }}>{t.refaireTirage}</button
              >
            {/if}
            {#if etat.periode > 1 && (etat.phase === 'combat' || etat.phase === 'repos')}
              <button
                type="button"
                onclick={() => {
                  changer(arbitrage.periodePrecedente(etat));
                  feuille = null;
                }}>{t.periodePrecedente}</button
              >
            {/if}
            <button type="button" onclick={() => (feuille = 'zero')}>{t.nouveauMatch}</button>
            <div class="ligne-theme"><span>{textes.theme.libelle}</span><SelecteurTheme grand /></div>
            <button type="button" onclick={() => (feuille = null)}>{t.fermer}</button>
          </div>
        {:else if feuille === 'noir'}
          <h2 id="titre-feuille-arbitrage">{t.noirConfirmer(tireurs[cible.tireur].nom)}</h2>
          <p>{t.noirAide(tireurs[cible.tireur].nom)}</p>
          <div class="pas">
            <button type="button" onclick={() => (feuille = null)}>{t.annuler}</button>
            <button
              type="button"
              class="noir"
              onclick={() => {
                changer(arbitrage.donnerCarton(etat, regles, cible.tireur, 'noir', Date.now()));
                feuille = null;
              }}>{t.exclure}</button
            >
          </div>
        {:else if feuille === 'retirer'}
          <h2 id="titre-feuille-arbitrage">{t.retirerConfirmer}</h2>
          <p>{etat.cartons[cible.tireur][cible.index] === 'rouge' ? t.retirerRouge : t.retirerAutre}</p>
          <div class="pas">
            <button type="button" onclick={() => (feuille = null)}>{t.annuler}</button>
            <button
              type="button"
              class="confirmer"
              onclick={() => {
                changer(arbitrage.retirerCarton(etat, cible.tireur, cible.index));
                feuille = null;
              }}>{t.retirer}</button
            >
          </div>
        {:else if feuille === 'relais' && regles.relais}
          <h2 id="titre-feuille-arbitrage">{t.listeRelais}</h2>
          <div class="defile">
            <table class="table-relais">
              <thead>
                <tr
                  ><th scope="col">#</th><th scope="col">{t.tireurs}</th><th scope="col">{t.jusquaCourt}</th><th
                    scope="col">{t.score}</th
                  ></tr
                >
              </thead>
              <tbody>
                {#each regles.relais.liste as r, i (i)}
                  {@const qui = arbitrage.tireursDuRelais(etat, regles, i)}
                  {@const paire = arbitrage.paireDuRelais(etat, regles, i) ?? r.tireurs}
                  {@const fin = etat.historique[i] ?? (i === etat.relais ? etat.scores : null)}
                  <tr class:courant={i === etat.relais} class:futur={i > etat.relais}>
                    <td>{r.numero}</td>
                    <td
                      >{qui
                        ? `${repere(qui[0].numero)} ${nomCourt(0, qui[0].titulaire)} – ${repere(qui[1].numero)} ${nomCourt(1, qui[1].titulaire)}`
                        : `${repere(paire[0])} – ${repere(paire[1])}`}</td
                    >
                    <td>{r.jusqua}</td>
                    <td>{fin ? `${fin[0]}–${fin[1]}` : ''}</td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
          <button type="button" class="principal" onclick={() => (feuille = null)}>{t.fermer}</button>
        {:else}
          <h2 id="titre-feuille-arbitrage">{t.nouveauMatch}</h2>
          <p>{t.nouveauMatchConfirmer}</p>
          <div class="pas">
            <button type="button" onclick={() => (feuille = null)}>{t.annuler}</button>
            <button type="button" class="danger" onclick={remettreAZero}>{t.remettre}</button>
          </div>
        {/if}
      </div>
    </div>
  {/if}
</main>

<style>
  .entete {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 6px 4px;
    background: var(--marque);
    color: var(--sur-marque);
  }

  .icone {
    width: 44px;
    height: 44px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: none;
    border-radius: var(--rayon);
    background: transparent;
    color: var(--sur-marque);
    cursor: pointer;
    flex: none;
  }

  .titres {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }

  .titre {
    font-weight: 600;
    font-size: 1.0625rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sous-titre {
    font-size: 0.8125rem;
    opacity: 0.9;
  }

  .point {
    width: 10px;
    height: 10px;
    border-radius: 999px;
    background: var(--etat-attente);
    flex: none;
  }

  .point.connectee {
    background: var(--etat-ok);
  }

  .arbitrage {
    position: relative;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px 14px 16px;
    user-select: none;
    -webkit-user-select: none;
  }

  .bande {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .pastille {
    border-radius: 999px;
    padding: 4px 10px;
    background: var(--surface-2);
    font-weight: 600;
    font-size: 0.8125rem;
  }

  .duel {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 44px minmax(0, 1fr);
    gap: 6px;
  }

  .cote {
    --c: var(--cote-gauche);
    --ct: var(--cote-gauche-teinte);
    display: grid;
    gap: 6px;
    justify-items: center;
    align-content: start;
    padding: 10px 8px 8px;
    border: 2px solid var(--c);
    border-radius: 14px;
    background: var(--ct);
    text-align: center;
    min-width: 0;
  }

  .cote.droite {
    --c: var(--cote-droit);
    --ct: var(--cote-droit-teinte);
  }

  .cote.vainqueur {
    box-shadow: 0 0 0 3px var(--palette-tiffany);
  }

  .nom {
    color: var(--c);
    font-weight: 700;
    line-height: 1.15;
    overflow-wrap: anywhere;
  }

  .nom span {
    font-weight: 500;
  }

  .detail {
    font-size: 0.75rem;
    color: var(--texte-discret);
  }

  .score {
    font-family: var(--police-titre);
    font-weight: 800;
    font-size: 5.25rem;
    line-height: 0.95;
    font-variant-numeric: tabular-nums;
  }

  .score.pulse {
    animation: pulse 0.35s ease-out;
  }

  .boutons-score {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr);
    gap: 6px;
    width: 100%;
  }

  .boutons-score button {
    height: 56px;
    border-radius: var(--rayon);
    font: inherit;
    font-weight: 700;
    font-size: 1.25rem;
    cursor: pointer;
  }

  .moins {
    border: 1px solid var(--bordure-champ);
    background: var(--surface);
    color: var(--texte);
  }

  .plus {
    border: none;
    background: var(--c);
    color: var(--sur-cote);
    font-size: 1.5rem !important;
  }

  button:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .milieu {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
  }

  .echange {
    width: 40px;
    height: 44px;
    display: grid;
    place-items: center;
    border: 1px solid var(--bordure-champ);
    border-radius: 999px;
    background: var(--surface);
    color: var(--texte);
    cursor: pointer;
    padding: 0;
  }

  .double {
    width: 44px;
    min-height: 150px;
    padding: 10px 0;
    border: 2px solid var(--accent);
    border-radius: 999px;
    background: var(--accent-teinte);
    color: var(--accent);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }

  .double span {
    display: inline-block;
    writing-mode: vertical-rl;
    transform: rotate(180deg);
  }

  .chrono {
    width: 100%;
    display: grid;
    justify-items: center;
    gap: 2px;
    padding: 8px 10px 10px;
    border: none;
    border-radius: 18px;
    background: var(--surface);
    box-shadow: inset 0 0 0 2px var(--bordure);
    color: var(--texte);
    font: inherit;
    cursor: pointer;
    touch-action: manipulation;
  }

  .chrono.tourne {
    background: var(--accent-fond);
    color: var(--sur-accent);
    box-shadow: none;
  }

  .sans {
    border-radius: 999px;
    padding: 2px 10px;
    background: var(--surface-2);
    color: var(--texte-discret);
    font-size: 0.8125rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .chrono.tourne .sans {
    background: transparent;
    color: inherit;
    box-shadow: inset 0 0 0 1px currentColor;
  }

  .sans.alerte,
  .chrono.tourne .sans.alerte {
    background: var(--etat-attente-fond);
    color: var(--sur-etat-attente-fond);
    box-shadow: inset 0 0 0 1px var(--etat-attente-bordure);
  }

  .rappel {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px 4px 4px 12px;
    border: 1px solid var(--etat-attente-bordure);
    border-radius: var(--rayon);
    background: var(--etat-attente-fond);
    color: var(--sur-etat-attente-fond);
    font-weight: 600;
  }

  .rappel span {
    flex: 1;
  }

  .rappel button {
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    border: none;
    border-radius: var(--rayon);
    background: transparent;
    color: inherit;
    cursor: pointer;
  }

  .cote {
    position: relative;
    transition:
      box-shadow 0.15s,
      transform 0.15s;
  }

  .cote.eclaire {
    box-shadow:
      0 0 0 4px var(--palette-tiffany),
      var(--ombre-flottante);
    transform: scale(1.03);
  }

  .marque-priorite {
    position: absolute;
    top: -11px;
    left: 50%;
    translate: -50% 0;
    padding: 2px 10px;
    border-radius: 999px;
    background: var(--palette-tiffany);
    color: var(--sur-tiffany);
    font-size: 0.75rem;
    font-weight: 700;
    white-space: nowrap;
  }

  .tirer {
    height: 52px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    border-radius: 999px;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }

  .equipe-nom {
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--texte-discret);
  }

  .num {
    display: inline-grid;
    place-items: center;
    width: 22px;
    height: 22px;
    margin-right: 4px;
    border-radius: 999px;
    background: var(--c);
    color: var(--sur-cote);
    font-size: 0.8125rem;
    font-weight: 700;
  }

  .bloc {
    display: grid;
    gap: 10px;
    padding: 12px;
    border: 1px solid var(--bordure);
    border-radius: 14px;
    background: var(--surface);
  }

  .bloc h2 {
    margin: 0;
    font-family: var(--police-texte);
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--texte-discret);
  }

  .choix-equipes {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  .choix-equipes button {
    min-height: 54px;
    padding: 6px;
    border: 2px solid var(--bordure-champ);
    border-radius: var(--rayon);
    background: var(--surface);
    color: var(--texte);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
    transition:
      box-shadow 0.15s,
      transform 0.15s;
  }

  .choix-equipes button small {
    display: block;
    font-weight: 500;
    font-size: 0.75rem;
    color: var(--texte-discret);
  }

  .choix-equipes button[aria-pressed='true'] {
    border-color: var(--accent);
    background: var(--accent-teinte);
  }

  .choix-equipes button.eclaire {
    box-shadow: 0 0 0 4px var(--palette-tiffany);
    transform: scale(1.03);
  }

  .aide-tirage {
    margin: 0;
    color: var(--texte-discret);
    font-size: 0.875rem;
  }

  .lien-tirage {
    justify-self: start;
    padding: 0;
    border: none;
    background: none;
    color: var(--accent);
    font: inherit;
    font-size: 0.875rem;
    text-decoration: underline;
    cursor: pointer;
  }

  .ordre {
    display: grid;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .ordre li {
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr) 44px 44px;
    align-items: center;
    gap: 6px;
    padding: 2px 2px 2px 8px;
    border-radius: var(--rayon);
    background: var(--surface-2);
  }

  .ordre b {
    font-family: var(--police-titre);
    font-size: 1.125rem;
    color: var(--accent);
  }

  .ordre button {
    height: 44px;
    display: grid;
    place-items: center;
    border: none;
    border-radius: 8px;
    background: var(--surface);
    color: var(--texte);
    cursor: pointer;
    transform: rotate(-90deg);
  }

  .ordre button.descendre {
    transform: rotate(90deg);
  }

  .avec-icone {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }

  .defile {
    max-height: 60vh;
    overflow: auto;
  }

  .table-relais {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.875rem;
    font-variant-numeric: tabular-nums;
  }

  .table-relais th,
  .table-relais td {
    padding: 6px 4px;
    border-bottom: 1px solid var(--bordure);
    text-align: left;
  }

  .table-relais tr.courant {
    background: var(--accent-teinte);
    font-weight: 700;
  }

  .table-relais tr.futur {
    color: var(--texte-discret);
  }

  .chrono.repos {
    background: var(--etat-attente-fond);
    box-shadow: inset 0 0 0 2px var(--etat-attente-bordure);
    color: var(--sur-etat-attente-fond);
  }

  .passer {
    height: 48px;
    border-radius: 999px;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }

  .pastille.accent {
    background: var(--accent-teinte);
    color: var(--accent);
  }

  .menu {
    display: grid;
    gap: 8px;
  }

  .ligne-theme {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    font-weight: 600;
  }

  .menu button {
    min-height: 48px;
    border: 1px solid var(--bordure-champ);
    border-radius: var(--rayon);
    background: var(--surface);
    color: var(--texte);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }

  .chrono.zero {
    animation: clignote 1s steps(2) infinite;
  }

  .chrono .etat {
    font-size: 0.8125rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    opacity: 0.8;
  }

  .temps {
    font-family: var(--police-titre);
    font-weight: 800;
    font-size: 4rem;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }

  .temps small {
    font-size: 2rem;
  }

  .aide,
  .note {
    margin: -4px 0 0;
    text-align: center;
    font-size: 0.75rem;
    color: var(--texte-discret);
  }

  .carte-fin {
    display: grid;
    gap: 6px;
    padding: 14px;
    border: 1px solid var(--bordure);
    border-radius: 14px;
    background: var(--surface);
    text-align: center;
  }

  .carte-fin strong {
    font-family: var(--police-titre);
    font-size: 1.35rem;
  }

  .pied {
    display: flex;
    gap: 8px;
    margin-top: auto;
  }

  .pied button,
  .feuille > .principal {
    flex: 1;
    height: 52px;
    border-radius: 999px;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }

  .principal {
    border: none;
    background: var(--palette-tiffany);
    color: var(--sur-tiffany);
  }

  .neutre {
    border: 1px solid var(--bordure-champ);
    background: var(--surface);
    color: var(--texte);
  }

  .voile {
    position: fixed;
    inset: 0;
    z-index: 20;
    display: flex;
    align-items: flex-end;
    background: var(--voile);
  }

  .feuille {
    width: 100%;
    display: grid;
    gap: 12px;
    padding: 18px 16px calc(20px + env(safe-area-inset-bottom, 0px));
    border-radius: 20px 20px 0 0;
    background: var(--surface);
  }

  .feuille h2 {
    margin: 0;
    font-size: 1.125rem;
  }

  .feuille p {
    margin: 0;
    color: var(--texte-discret);
  }

  .feuille .valeur {
    text-align: center;
    font-family: var(--police-titre);
    font-weight: 800;
    font-size: 3rem;
    color: var(--texte);
    font-variant-numeric: tabular-nums;
  }

  .pas {
    display: flex;
    gap: 8px;
  }

  .pas button {
    flex: 1;
    height: 46px;
    border: 1px solid var(--bordure-champ);
    border-radius: var(--rayon);
    background: var(--surface);
    color: var(--texte);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }

  .cartons-recus {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 4px;
    min-height: 24px;
  }

  .cartons-recus .carton {
    width: 16px;
    height: 22px;
    padding: 0;
    cursor: pointer;
    touch-action: manipulation;
  }

  .carton {
    display: block;
    border: 1px solid var(--carton-bord);
    border-radius: 3px;
  }

  .carton.jaune {
    background: var(--carton-jaune);
  }

  .carton.rouge {
    background: var(--carton-rouge);
  }

  .carton.noir {
    background: var(--carton-noir);
  }

  .donner {
    display: flex;
    gap: 6px;
  }

  .donner button {
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    border: 1px solid var(--bordure-champ);
    border-radius: var(--rayon);
    background: var(--surface);
    cursor: pointer;
    padding: 0;
  }

  .donner .carton {
    width: 14px;
    height: 20px;
  }

  .pas .noir {
    border-color: var(--carton-noir);
    background: var(--carton-noir);
    color: var(--sur-cote);
  }

  .pas .confirmer {
    border: none;
    background: var(--palette-tiffany);
    color: var(--sur-tiffany);
  }

  .pas .danger {
    border-color: var(--etat-erreur);
    background: var(--etat-erreur);
    color: var(--sur-cote);
  }

  @keyframes pulse {
    from {
      transform: scale(1.25);
    }
  }

  @keyframes clignote {
    50% {
      opacity: 0.35;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .score.pulse,
    .chrono.zero {
      animation: none;
    }
  }
</style>
