<script lang="ts">
  // Formule d'une épreuve (US-028), page réservée : réglage des touches et du match pour la 3e place, écrit dans le
  // journal local (donc aussi hors ligne) et envoyé ensuite ; historique des changements tiré du journal. Sur un PC qui
  // n'est pas le pilote, ou une fois l’épreuve terminée ou archivée, la formule est en lecture seule. US-149 : par
  // équipes, le déroulé (tableau direct, ou poules puis tableau) et les touches des rencontres de poule ; figés au lancement.
  // US-161 : temps de match (poules, périodes du tableau, repos ; relais par équipes), lus par le mode arbitrage.
  // US-186 (planches 57 et 60) : page en cartes ; déroulé prévu ; places tirées et touches des matchs de classement.
  import { onMount } from 'svelte';
  import {
    avancementPoules,
    avancementTour,
    verifierChangementPlaces,
    type ErreurTableau,
    type OptionsTableau,
    consolantePrevue,
    dernierePlaceTiree,
    effetChangement,
    nombreDeMatchs,
    participantsDe,
    placesTireesDe,
    placesTireesUtiles,
    structureTableau,
    tableauPrevu,
    tailleTableau,
    TOUCHES_CLASSEMENT,
    type EtatTableau,
    type PlacesTirees,
    BORNES_TEMPS,
    DEROULES,
    periodesParDefaut,
    TEMPS_PAR_DEFAUT,
    derouleDe,
    historiqueFormule,
    poulesDe,
    tableauDe,
    touchesPoulesPermises,
    TOUCHES_POULES_MAX,
    TOUCHES_POULES_MIN,
    TOUCHES_TABLEAU,
    type Deroule,
    type Epreuve,
    type EntreeHistoriqueFormule,
    type ModificationFormule,
    type TempsFormule,
  } from '@poule-position/domaine';
  import GabaritEpreuve from '../composants/GabaritEpreuve.svelte';
  import Icone from '../composants/Icone.svelte';
  import type { Accueil } from '../lib/accueil';
  import { confirmationFormule, modifierFormule, type ErreurModificationFormule } from '../lib/epreuves';
  import { prendreEcriture, type Journal } from '../lib/journal';
  import type { SessionAppareil } from '../lib/stockage';
  import type { Synchronisation } from '../lib/synchronisation';
  import { textes } from '../lib/textes';

  interface Proprietes {
    session: SessionAppareil;
    epreuveId: string;
    journal: Journal;
    synchronisation: Synchronisation;
    /** US-054 : hiérarchie du club pour le fil d'Ariane. */
    accueil: Accueil;
    /**
     * US-028 CA-4 : matchs déjà joués, annoncés avant de changer la formule d'une épreuve en cours. Aucun match
     * n'existe tant que les poules et le tableau ne sont pas saisis (E4, E6).
     */
    matchsJoues?: number;
    naviguer: (chemin: string) => void;
  }

  let { session, epreuveId, journal, synchronisation, accueil, matchsJoues = 0, naviguer }: Proprietes = $props();

  const t = textes.epreuves;
  const tf = t.formulePage;

  let epreuve = $state<Epreuve | null>(null);
  let historique: EntreeHistoriqueFormule[] = $state([]);
  let chargee = $state(false);
  let pilote = $state(false);
  /** Faux si un autre onglet détient déjà l'écriture de cette épreuve. */
  let ecriture = $state(true);
  let enAttente = $state(0);
  let enCours = $state(false);
  let erreur: ErreurModificationFormule | null = $state(null);
  /** CA-4 : la confirmation demandée est affichée et attend le choix du pilote. */
  let aConfirmer: string | null = $state(null);
  /** US-187 CA-3 : la carte « Confirmer le changement de formule » est ouverte. */
  let confirmerPlaces = $state(false);
  /** US-187 CA-1 : l'heure à laquelle l'épreuve a commencé (lancement des poules ou du tableau direct). */
  let debut = $state<number | null>(null);

  const saisie = $state<{
    touchesPoules: number;
    touchesTableau: number;
    matchTroisieme: boolean;
    deroule?: Deroule;
    temps: TempsFormule;
    placesTirees: PlacesTirees;
    touchesClassement: number | null;
    consolante: boolean;
  }>({
    touchesPoules: 5,
    touchesTableau: 15,
    matchTroisieme: false,
    temps: { ...TEMPS_PAR_DEFAUT },
    placesTirees: 2,
    touchesClassement: null,
    consolante: false,
  });

  /** US-186 CA-8 : sur un écran étroit, les cartes « Poules » et « Tableau » se replient. */
  let large = $state(true);
  const figee = $derived(epreuve?.statut === 'terminee' || epreuve?.statut === 'archivee');
  const parEquipes = $derived(epreuve !== null && epreuve.typeEpreuve !== 'individuelle');
  /** US-149 CA-4 : par équipes, déroulé et touches des poules se figent au lancement des poules ou du tableau. */
  const lancee = $derived(epreuve !== null && (poulesDe(epreuve).lancees || tableauDe(epreuve).qualifies !== null));
  const derouleCourant = $derived(
    epreuve ? derouleDe(epreuve.typeEpreuve, { deroule: saisie.deroule }) : 'poulesTableau',
  );
  const lectureSeule = $derived(!pilote || !ecriture || figee);

  /** Relit le journal ; la saisie n'est remplacée que sur demande, pour ne pas écraser ce que le pilote tape. */
  async function recharger(remettreSaisie = false) {
    const { epreuve: lue } = await journal.lire(epreuveId);
    epreuve = lue;
    if (lue && remettreSaisie) {
      Object.assign(saisie, {
        ...lue.formule,
        temps: { ...(lue.formule.temps ?? TEMPS_PAR_DEFAUT) },
        placesTirees: placesTireesDe(lue.formule),
        touchesClassement: lue.formule.touchesClassement ?? null,
        consolante: lue.formule.consolante ?? false,
      });
      if (lue.typeEpreuve !== 'individuelle') saisie.deroule = derouleDe(lue.typeEpreuve, lue.formule);
    }
    const evenements = await journal.evenements(epreuveId);
    historique = historiqueFormule(evenements);
    debut = evenements.find((e) => e.type === 'PoulesLancees' || e.type === 'TableauCree')?.date ?? null;
    enAttente = pilote ? await synchronisation.enAttente(epreuveId) : 0;
  }

  /**
   * US-186 CA-2 et CA-3 : le tableau qui sert aux décomptes : celui de l'épreuve s'il est créé, sinon un tableau prévu
   * d'après les présents (ou les inscrits, avant l'émargement).
   */
  const prevision = $derived.by(() => {
    if (!epreuve) return null;
    const tableau = tableauDe(epreuve);
    if (tableau.qualifies) return { etat: tableau, nombre: tableau.qualifies.length, cree: true, presents: true };
    const participants = participantsDe(epreuve);
    const presents = participants.filter(({ present }) => present).length;
    const nombre = presents || participants.length;
    const etat: EtatTableau | null = nombre >= 2 ? tableauPrevu(nombre) : null;
    return etat ? { etat, nombre, cree: false, presents: presents > 0 } : null;
  });
  /** CA-3 : sans inscrits, toutes les valeurs, sans décompte. */
  const PLACES_SANS_INSCRITS: PlacesTirees[] = [2, 4, 8, 16, 'toutes'];
  const taille = $derived(prevision ? tailleTableau(prevision.nombre) : 0);
  /** CA-3 : les options utiles ; par équipes, la 3e place seulement (US-185). */
  const valeursPlaces = $derived(
    (prevision ? placesTireesUtiles(taille) : PLACES_SANS_INSCRITS).filter(
      (p) => !parEquipes || p === 2 || p === 4 || (p === 'toutes' && taille === 4),
    ),
  );
  const placesSans = { placesTirees: 2 } as const;
  /** US-187 : le tableau est créé : les options se comparent à la formule en vigueur. */
  const enCoursDeTableau = $derived(Boolean(prevision?.cree) && epreuve?.statut === 'enCours');
  const actuelles = $derived<OptionsTableau>(
    epreuve
      ? { placesTirees: placesTireesDe(epreuve.formule), consolante: epreuve.formule.consolante ?? false }
      : placesSans,
  );
  /**
   * US-186 CA-3 : matchs qu'ajoute une option, comparée à « Aucune » ; US-187 CA-2 : une fois le tableau créé, comparée à
   * la formule en vigueur, avec les matchs à tirer tout de suite.
   */
  const ajoutesPar = (p: PlacesTirees) => {
    if (!prevision) return 0;
    if (!enCoursDeTableau) return effetChangement(prevision.etat, placesSans, { placesTirees: p }).ajoutes;
    const effet = effetChangement(prevision.etat, actuelles, { ...actuelles, placesTirees: p });
    return effet.ajoutes - effet.retires;
  };
  const toutDeSuitePar = (p: PlacesTirees) =>
    prevision && enCoursDeTableau
      ? effetChangement(prevision.etat, actuelles, { ...actuelles, placesTirees: p }).aTirerTout
      : 0;
  /** US-187 CA-4 : une option refusée (un match qui disparaîtrait est tiré), avec sa raison ; null sinon. */
  const refusPar = (p: PlacesTirees) =>
    prevision?.cree ? verifierChangementPlaces(prevision.etat, actuelles, { ...actuelles, placesTirees: p }) : null;
  const refusConsolante = $derived(
    prevision?.cree && actuelles.consolante
      ? verifierChangementPlaces(prevision.etat, actuelles, { ...actuelles, consolante: false })
      : null,
  );
  /** US-187 CA-1 : où en est le tableau principal, pour le bandeau. */
  const etatEnCours = $derived.by(() => {
    if (!enCoursDeTableau || !prevision) return null;
    const structure = structureTableau(prevision.etat, actuelles)!;
    const tours = [...structure.tours];
    const tour = tours.find((x) => avancementTour(x).regles < avancementTour(x).total) ?? tours.at(-1)!;
    const principaux = [
      ...structure.tours.flatMap((x) => x.matchs),
      ...(structure.troisieme ? [structure.troisieme] : []),
    ];
    const restants = principaux.filter((m) => m.etat === 'aTirer' || m.etat === 'attente').length;
    return { tour, ...avancementTour(tour), restants };
  });
  /** US-187 CA-3 : l'effet du changement saisi, pour la carte de confirmation. */
  const effetSaisie = $derived.by(() => {
    if (!prevision || !epreuve) return null;
    const apres = { placesTirees: saisie.placesTirees, consolante: saisie.consolante };
    const effet = effetChangement(prevision.etat, actuelles, apres);
    const structure = structureTableau(prevision.etat, actuelles)!;
    const pistes = [...new Set(poulesDe(epreuve).poules.map(({ piste }) => piste))];
    const occupees = new Set(
      [...structure.tours.flatMap((x) => x.matchs), ...(structure.troisieme ? [structure.troisieme] : [])]
        .concat(
          (structure.classements ?? []).flatMap((x) => x.matchs),
          (structure.consolante ?? []).flatMap((x) => x.matchs),
        )
        .filter((m) => m.piste !== null && m.etat === 'aTirer')
        .map((m) => m.piste!),
    );
    return {
      ...effet,
      classement: effet.ajoutes - effet.ajoutesConsolante - (effet.retires - effet.retiresConsolante),
      consolante: effet.ajoutesConsolante - effet.retiresConsolante,
      pistes:
        pistes.length > 0 ? { libres: pistes.filter((p) => !occupees.has(p)).length, total: pistes.length } : null,
    };
  });
  /** US-187 CA-3 : le changement touche les places, la consolante ou leurs touches. */
  const changePlaces = $derived(
    epreuve !== null &&
      (saisie.placesTirees !== placesTireesDe(epreuve.formule) ||
        saisie.consolante !== (epreuve.formule.consolante ?? false) ||
        saisie.touchesClassement !== (epreuve.formule.touchesClassement ?? null)),
  );
  /** CA-8 : matchs ajoutés (ou retirés) par la saisie, comparée à la formule en vigueur. */
  const ecartSaisie = $derived.by(() => {
    if (!prevision || !epreuve) return 0;
    const effet = effetChangement(
      prevision.etat,
      { placesTirees: placesTireesDe(epreuve.formule), consolante: epreuve.formule.consolante ?? false },
      { placesTirees: saisie.placesTirees, consolante: saisie.consolante },
    );
    return effet.ajoutes - effet.retires;
  });
  /** CA-2 : les blocs du déroulé et le total des matchs. */
  const deroulePrevu = $derived.by(() => {
    if (!epreuve || !prevision) return null;
    const structure = structureTableau(prevision.etat, {
      placesTirees: saisie.placesTirees,
      consolante: saisie.consolante,
    })!;
    const { tableau, classement, consolante } = nombreDeMatchs(structure);
    const poules = poulesDe(epreuve);
    const avancement = avancementPoules(poules, saisie.touchesPoules);
    const avecPoules = derouleCourant === 'poulesTableau';
    return {
      nombrePoules: poules.poules.length || null,
      matchsPoules: avecPoules && avancement.total > 0 ? avancement.total : null,
      tableau,
      classement,
      consolante,
      derniere: dernierePlaceTiree(saisie.placesTirees, structure.taille),
    };
  });
  /**
   * US-190 CA-1 et CA-2 : la consolante prévue (entrants, taille, matchs), ou pourquoi elle est sans objet : les places
   * tirées couvrent déjà le premier tour, ou il a moins de deux perdants.
   */
  const consolanteInfo = $derived.by(() => {
    if (!prevision) return null;
    const prevue = consolantePrevue(prevision.etat, { placesTirees: saisie.placesTirees });
    if (prevue) {
      const avec = structureTableau(prevision.etat, { placesTirees: saisie.placesTirees, consolante: true })!;
      return { prevue, matchs: nombreDeMatchs(avec).consolante, sansObjet: null };
    }
    const parLesPlaces = consolantePrevue(prevision.etat, { placesTirees: 2 }) !== null;
    return {
      prevue: null,
      matchs: 0,
      sansObjet: parLesPlaces ? tf.places.consolanteSansObjet : tf.places.consolanteTropPeu,
    };
  });

  onMount(() => {
    const ecran = window.matchMedia('(min-width: 40rem)');
    large = ecran.matches;
    const surEcran = () => (large = ecran.matches);
    ecran.addEventListener('change', surEcran);
    let liberer: (() => void) | null = null;
    let demonte = false;
    const surEnLigne = () => void synchronisation.envoyer(epreuveId).then(() => recharger());
    // US-029 CA-2 : un autre PC a pris la main, la formule passe en lecture seule.
    const arreterPerte = synchronisation.surPerte(({ epreuveId: id }) => {
      if (id !== epreuveId) return;
      pilote = false;
      liberer?.();
      void recharger(true);
    });

    void (async () => {
      // Sur un autre PC, la copie du pilote est téléchargée (hors ligne : la dernière copie gardée).
      await synchronisation.telechargerCopie(epreuveId);
      pilote = (await journal.etat(epreuveId))?.pilote ?? false;
      if (pilote) {
        liberer = await prendreEcriture(epreuveId);
        if (demonte) liberer?.();
        ecriture = liberer !== null;
        window.addEventListener('online', surEnLigne);
      }
      await recharger(true);
      chargee = true;
      if (pilote) void synchronisation.envoyer(epreuveId).then(() => recharger());
    })();

    return () => {
      ecran.removeEventListener('change', surEcran);
      demonte = true;
      liberer?.();
      arreterPerte();
      window.removeEventListener('online', surEnLigne);
    };
  });

  /** CA-4 : en cours d’épreuve, le pilote confirme avant que la formule change. */
  async function enregistrer(evenement: SubmitEvent) {
    evenement.preventDefault();
    if (enCours || lectureSeule || !epreuve) return;
    // US-187 CA-3 : en cours de tableau, un changement des places ou de la consolante se confirme en voyant son effet.
    if (enCoursDeTableau && changePlaces && !confirmerPlaces) {
      confirmerPlaces = true;
      return;
    }
    const confirmation = aConfirmer === null ? confirmationFormule(epreuve.statut, matchsJoues) : null;
    if (confirmation !== null) {
      aConfirmer = confirmation;
      return;
    }
    enCours = true;
    erreur = null;
    try {
      const resultat = await modifierFormule(
        journal,
        epreuveId,
        { ...epreuve.formule, ...$state.snapshot(saisie) },
        { clubId: session.compte.clubId, auteur: session.compte.email },
      );
      if (!resultat.ok) erreur = resultat.erreur;
      aConfirmer = null;
      confirmerPlaces = false;
      await recharger(true);
      if (resultat.ok) void synchronisation.envoyer(epreuveId).then(() => recharger());
    } finally {
      enCours = false;
    }
  }

  /** US-187 CA-4 : la raison d'une option refusée (un match qui disparaîtrait est tiré). */
  const texteRefus = (code: ErreurTableau) => tf.erreurs[code as keyof typeof tf.erreurs] ?? code;
  const texteErreur = (code: ErreurModificationFormule) =>
    code in tf.erreurs ? tf.erreurs[code as keyof typeof tf.erreurs] : t.erreurs[code as keyof typeof t.erreurs];

  const decrire = (changements: ModificationFormule) =>
    [
      changements.touchesPoules !== undefined ? tf.changement.touchesPoules(changements.touchesPoules) : null,
      changements.touchesTableau !== undefined ? tf.changement.touchesTableau(changements.touchesTableau) : null,
      changements.matchTroisieme !== undefined ? tf.changement.matchTroisieme(changements.matchTroisieme) : null,
      changements.deroule !== undefined ? tf.changement.deroule(changements.deroule) : null,
      changements.temps !== undefined ? tf.changement.temps(changements.temps) : null,
      changements.placesTirees !== undefined ? tf.changement.placesTirees(changements.placesTirees) : null,
      changements.touchesClassement !== undefined
        ? tf.changement.touchesClassement(changements.touchesClassement)
        : null,
      changements.consolante !== undefined ? tf.changement.consolante(changements.consolante) : null,
    ]
      .filter((texte) => texte !== null)
      .join(' · ');
</script>

{#snippet minutes(id: string, libelle: string, champ: 'poules' | 'periode' | 'repos' | 'relais')}
  <label class="ligne-temps" for={id}>
    <span>{libelle}</span>
    <input
      {id}
      type="number"
      inputmode="numeric"
      min={BORNES_TEMPS[champ][0]}
      max={BORNES_TEMPS[champ][1]}
      bind:value={saisie.temps[champ]}
      disabled={lectureSeule || enCours}
    />
    <span class="unite">{tf.temps.min}</span>
  </label>
{/snippet}

{#snippet etape()}
  <h2 class="titre-etape">{tf.titre}</h2>

  {#if !chargee}
    <p role="status">{t.chargement}</p>
  {:else if !epreuve}
    <p class="message" role="alert">{t.introuvable}</p>
  {:else}
    <p class="resume">
      {t.formule(epreuve.formule.touchesPoules, epreuve.formule.touchesTableau, placesTireesDe(epreuve.formule))}
    </p>
    {#if epreuve.formule.touchesRelais !== null}
      <p class="resume">{tf.relaisFixe(epreuve.formule.touchesRelais)}</p>
    {/if}

    {#if !pilote}
      <p class="avertissement" role="status">{t.lectureSeule}</p>
    {:else if !ecriture}
      <p class="avertissement" role="status">{t.autreOnglet}</p>
    {:else if figee}
      <p class="avertissement" role="status">{tf.erreurs.FORMULE_FIGEE}</p>
    {/if}
    {#if pilote && enAttente > 0}
      <p class="avertissement" role="status">{t.enAttente(enAttente)}</p>
    {/if}

    {#if etatEnCours}
      <!-- US-187 CA-1 (planche 58) : où en est l'épreuve. -->
      <p class="alerte" role="status">
        <Icone nom="alerte" />{tf.enCours.bandeau(
          textes.tableau.nomDuTour(etatEnCours.tour.taille),
          etatEnCours.regles,
          etatEnCours.total,
          etatEnCours.restants,
          debut ? tf.enCours.duree(Math.max(0, Math.round((Date.now() - debut) / 60_000))) : null,
        )}
      </p>
    {/if}
    <form onsubmit={enregistrer} novalidate>
      <!-- US-186 CA-2 : le déroulé prévu, d'après les présents (ou le tableau créé). -->
      <section class="carte" aria-labelledby="titre-prevu">
        <div class="entete-carte">
          <h3 id="titre-prevu">{tf.prevu.titre}</h3>
          {#if prevision}
            <span class="aide">
              {prevision.cree
                ? tf.prevu.dapresTableau(prevision.nombre, taille)
                : tf.prevu.dapres(prevision.nombre, prevision.presents, taille)}
            </span>
          {/if}
        </div>
        {#if deroulePrevu && prevision}
          <ol class="blocs">
            {#if derouleCourant === 'poulesTableau'}
              <li class="bloc">
                <strong>{tf.prevu.poules}</strong>
                <span>{tf.prevu.poulesDetail(deroulePrevu.nombrePoules, saisie.touchesPoules)}</span>
              </li>
            {/if}
            <li class="bloc">
              <strong>{tf.prevu.tableau(taille)}</strong>
              <span>{tf.prevu.tableauDetail(prevision.nombre, saisie.touchesTableau)}</span>
            </li>
            {#if deroulePrevu.classement > 0}
              <li class="bloc nouveau">
                <strong>{tf.prevu.places(deroulePrevu.derniere)}</strong>
                <span>{tf.prevu.placesDetail(saisie.touchesClassement ?? saisie.touchesTableau)}</span>
              </li>
            {/if}
            {#if deroulePrevu.consolante > 0}
              <li class="bloc nouveau">
                <strong>{tf.prevu.consolante}</strong>
                <span>{tf.prevu.consolanteDetail(saisie.touchesClassement ?? saisie.touchesTableau)}</span>
              </li>
            {/if}
          </ol>
          <p class="aide">
            {tf.prevu.total(
              deroulePrevu.matchsPoules,
              deroulePrevu.tableau,
              deroulePrevu.classement,
              deroulePrevu.consolante,
            )}
          </p>
        {:else}
          <p class="aide">{tf.prevu.aucun}</p>
        {/if}
      </section>

      {#snippet reglagesDeBase()}
        <div class="grille">
          <section class="carte" aria-labelledby="titre-poules">
            <h3 id="titre-poules"><Icone nom="grille" />{tf.cartes.poules}</h3>
            {#if parEquipes && epreuve}
              <!-- US-149 CA-1 et CA-2 : déroulé et touches des rencontres de poule ; le tableau se tire au relais. -->
              <fieldset class="champ">
                <legend>{tf.deroule}</legend>
                {#each DEROULES as valeur (valeur)}
                  <label class="case">
                    <input
                      type="radio"
                      name="deroule"
                      value={valeur}
                      bind:group={saisie.deroule}
                      disabled={lectureSeule || enCours || lancee}
                    />
                    {tf.deroules[valeur]}
                  </label>
                {/each}
                <span class="aide">{tf.derouleAide}</span>
              </fieldset>
              {#if derouleCourant === 'poulesTableau'}
                <div class="champ">
                  <label for="touches-poules">{tf.touchesRencontresPoule}</label>
                  <select
                    id="touches-poules"
                    bind:value={saisie.touchesPoules}
                    disabled={lectureSeule || enCours || lancee}
                  >
                    {#each touchesPoulesPermises(epreuve.typeEpreuve) as touches (touches)}
                      <option value={touches}>{touches}</option>
                    {/each}
                  </select>
                </div>
              {/if}
            {:else}
              <label class="ligne-temps" for="touches-poules">
                <span>{tf.touchesPoules}</span>
                <input
                  id="touches-poules"
                  type="number"
                  inputmode="numeric"
                  min={TOUCHES_POULES_MIN}
                  max={TOUCHES_POULES_MAX}
                  bind:value={saisie.touchesPoules}
                  disabled={lectureSeule || enCours}
                />
              </label>
              {@render minutes('temps-poules', tf.temps.poules, 'poules')}
            {/if}
          </section>
          <section class="carte" aria-labelledby="titre-tableau">
            <h3 id="titre-tableau"><Icone nom="arbre" />{tf.cartes.tableau}</h3>
            <!-- US-161 CA-2 : temps de match, en minutes ; le mode arbitrage des smartphones les lit. -->
            <span class="aide">{tf.temps.aide}</span>
            {#if parEquipes}
              {@render minutes('temps-relais', tf.temps.relais, 'relais')}
            {:else}
              <label class="ligne-temps" for="touches-tableau">
                <span>{tf.touchesTableau}</span>
                <select id="touches-tableau" bind:value={saisie.touchesTableau} disabled={lectureSeule || enCours}>
                  {#each TOUCHES_TABLEAU as touches (touches)}
                    <option value={touches}>{touches}</option>
                  {/each}
                </select>
              </label>
              {@render minutes('temps-periode', tf.temps.periode, 'periode')}
              <label class="ligne-temps" for="temps-periodes">
                <span>{tf.temps.periodes}</span>
                <select
                  id="temps-periodes"
                  class="large"
                  bind:value={saisie.temps.periodes}
                  disabled={lectureSeule || enCours}
                >
                  <option value={null}>{tf.temps.selonTouches(periodesParDefaut(saisie.touchesTableau))}</option>
                  {#each [1, 2, 3] as n (n)}<option value={n}>{n}</option>{/each}
                </select>
              </label>
              {@render minutes('temps-repos', tf.temps.repos, 'repos')}
            {/if}
          </section>
        </div>
        {#if erreur === 'TEMPS_INVALIDES'}<p class="message" role="alert">{tf.erreurs.TEMPS_INVALIDES}</p>{/if}
      {/snippet}
      {#if large}
        {@render reglagesDeBase()}
      {:else}
        <details class="carte repli">
          <summary>
            {tf.cartes.base}
            <span class="aide">· {tf.cartes.resumeBase(saisie.touchesPoules, saisie.touchesTableau)}</span>
          </summary>
          {@render reglagesDeBase()}
        </details>
      {/if}

      <!-- US-186 CA-3 et CA-4 (planche 57) : places tirées et touches des matchs de classement. -->
      <section class="carte places" aria-labelledby="titre-places">
        <div>
          <h3 id="titre-places"><Icone nom="arbre" />{tf.places.titre}</h3>
          <p class="aide">{tf.places.aide}</p>
        </div>
        <fieldset>
          <legend>{tf.places.legende}</legend>
          {#if prevision && prevision.nombre < 4}
            <p class="aide">{tf.places.peuDeTireurs(prevision.nombre)}</p>
          {/if}
          {#each valeursPlaces as p (p)}
            {@const refus = refusPar(p)}
            {@const actuelle = enCoursDeTableau && p === actuelles.placesTirees}
            <label class="option" class:choisie={saisie.placesTirees === p}>
              <input
                type="radio"
                name="places-tirees"
                value={p}
                bind:group={saisie.placesTirees}
                disabled={lectureSeule || enCours || refus !== null}
              />
              <span class="texte-option">
                <span class="nom-option"
                  ><strong>{tf.places.nom(p)}</strong>{#if actuelle}<span class="etiquette">{tf.places.actuelle}</span
                    >{/if}</span
                >
                <span class="aide">{tf.places.detail(p, prevision?.nombre ?? null)}</span>
                {#if refus}
                  <span class="aide refus">{texteRefus(refus)}</span>
                {:else if toutDeSuitePar(p) > 0}
                  <span class="aide">{tf.places.toutDeSuite(toutDeSuitePar(p))}</span>
                {/if}
              </span>
              {#if prevision && !actuelle}<span class="aide compte">{tf.places.matchs(ajoutesPar(p))}</span>{/if}
            </label>
          {/each}
          <span class="aide">{tf.places.explication}</span>
        </fieldset>
        {#if !parEquipes}
          <!-- US-190 CA-1 et CA-2 : la consolante, avec ce qu'elle prévoit ou pourquoi elle est sans objet. -->
          <label class="option consolante" class:choisie={saisie.consolante && !consolanteInfo?.sansObjet}>
            <input
              type="checkbox"
              bind:checked={saisie.consolante}
              disabled={lectureSeule || enCours || Boolean(consolanteInfo?.sansObjet) || refusConsolante !== null}
            />
            <span class="texte-option">
              <strong>{tf.places.consolante}</strong>
              <span class="aide">{tf.places.consolanteAide}</span>
              {#if consolanteInfo?.prevue}
                <span class="aide">
                  {tf.places.consolantePrevue(
                    consolanteInfo.prevue.entrants,
                    consolanteInfo.prevue.premierTour,
                    consolanteInfo.prevue.taille,
                  )}
                </span>
              {:else if consolanteInfo?.sansObjet}
                <span class="aide">{consolanteInfo.sansObjet}</span>
              {/if}
              {#if refusConsolante}<span class="aide refus">{texteRefus(refusConsolante)}</span>{/if}
            </span>
            {#if consolanteInfo?.prevue}<span class="aide compte">{tf.places.matchs(consolanteInfo.matchs)}</span>{/if}
          </label>
          <label class="ligne-temps" for="touches-classement">
            <span class="texte-option">
              <span>{tf.places.touches}</span>
              <span class="aide">{tf.places.touchesAide}</span>
            </span>
            <select
              id="touches-classement"
              class="large"
              bind:value={saisie.touchesClassement}
              disabled={lectureSeule || enCours}
            >
              <option value={null}>{tf.places.commeTableau(saisie.touchesTableau)}</option>
              {#each TOUCHES_CLASSEMENT as n (n)}<option value={n}>{n}</option>{/each}
            </select>
          </label>
        {/if}
      </section>

      {#if confirmerPlaces && effetSaisie}
        <!-- US-187 CA-3 (planche 58) : l'effet du changement, avant de l'écrire. -->
        <section class="carte confirmation" aria-labelledby="titre-confirmation">
          <h3 id="titre-confirmation">{tf.enCours.titre}</h3>
          <ul>
            {#if effetSaisie.classement !== 0}
              <li><strong>{tf.enCours.classement(effetSaisie.classement)}</strong></li>
            {/if}
            {#if effetSaisie.consolante !== 0}
              <li><strong>{tf.enCours.consolante(effetSaisie.consolante)}</strong></li>
            {/if}
            {#if effetSaisie.aTirerTout > 0}
              <li>{tf.places.toutDeSuite(effetSaisie.aTirerTout)}</li>
            {/if}
            {#if effetSaisie.ajoutes > 0}
              <li>{tf.enCours.touches(saisie.touchesClassement ?? saisie.touchesTableau)}</li>
            {:else}
              <li>{tf.enCours.touchesSeules(saisie.touchesClassement ?? saisie.touchesTableau)}</li>
            {/if}
          </ul>
          <div class="chiffres">
            <span
              ><span class="aide">{tf.enCours.restants}</span><strong
                >{effetSaisie.restantsAvant} → {effetSaisie.restantsApres}</strong
              ></span
            >
            {#if effetSaisie.pistes}
              <span
                ><span class="aide">{tf.enCours.pistesLibres}</span><strong
                  >{tf.enCours.pistes(effetSaisie.pistes.libres, effetSaisie.pistes.total)}</strong
                ></span
              >
            {/if}
          </div>
          <p class="aide">{tf.enCours.retour}</p>
          <div class="actions">
            <button type="button" class="neutre" onclick={() => (confirmerPlaces = false)}>{tf.enCours.annuler}</button>
            <button type="submit" class="principale" disabled={enCours}>{tf.confirmer}</button>
          </div>
        </section>
      {/if}
      {#if aConfirmer}<p class="avertissement" role="alert">{aConfirmer}</p>{/if}
      {#if erreur && erreur !== 'TEMPS_INVALIDES'}<p class="message" role="alert">{texteErreur(erreur)}</p>{/if}
      {#if !lectureSeule && !confirmerPlaces}
        <!-- CA-1 : une seule action principale ; CA-8 : sur smartphone, la barre reste visible avec l'écart. -->
        <div class="actions">
          {#if !large && ecartSaisie !== 0}<span class="ecart">{tf.places.ajoutes(ecartSaisie)}</span>{/if}
          <button type="button" class="neutre" disabled={enCours} onclick={() => void recharger(true)}
            >{tf.annuler}</button
          >
          <button type="submit" class="principale" disabled={enCours}
            >{aConfirmer ? tf.confirmer : tf.enregistrer}</button
          >
        </div>
      {/if}
    </form>

    <p class="resume">{tf.autresFormules}</p>

    <section>
      <h2>{tf.historique}</h2>
      {#if historique.length === 0}
        <p>{tf.historiqueVide}</p>
      {:else}
        <ol>
          {#each historique as entree (entree.seq)}
            <li>{tf.le(entree.date)} · {entree.auteur} · {decrire(entree.changements)}</li>
          {/each}
        </ol>
      {/if}
    </section>
  {/if}
{/snippet}

{#if epreuve}
  <GabaritEpreuve {accueil} {epreuve} courante="formule" suite={tf.titre} {naviguer}>
    <div class="etape">{@render etape()}</div>
  </GabaritEpreuve>
{:else}
  <main>{@render etape()}</main>
{/if}

<style>
  main {
    display: grid;
    justify-items: center;
    gap: 1.25rem;
    padding: 3rem 1rem;
  }

  .etape {
    display: grid;
    gap: 1rem;
    width: 100%;
  }

  h2 {
    margin: 0;
    font-size: 1.15rem;
  }

  form {
    display: grid;
    gap: 1rem;
    width: 100%;
  }

  section:not(.carte) {
    display: grid;
    gap: 0.5rem;
  }

  ol {
    display: grid;
    gap: 0.4rem;
    margin: 0;
    padding-left: 1.25rem;
  }

  /* US-186 (planche 57) : une carte par groupe de réglages. */
  .carte {
    display: grid;
    align-content: start;
    gap: 0.75rem;
    padding: 1rem 1.25rem;
    border: 1px solid var(--bordure);
    border-radius: 14px;
    background: var(--surface);
  }

  .carte h3 {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin: 0;
    font-size: 1.05rem;
  }

  .entete-carte {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.25rem 1rem;
  }

  .grille {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
    gap: 1rem;
  }

  .repli summary {
    font-weight: 600;
    cursor: pointer;
  }

  .repli[open] summary {
    margin-bottom: 0.75rem;
  }

  /* CA-2 : les blocs du déroulé, reliés par des flèches. */
  .blocs {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1.75rem;
    padding: 0;
    list-style: none;
  }

  .bloc {
    position: relative;
    display: grid;
    padding: 0.5rem 0.9rem;
    border: 1px solid var(--bordure);
    border-radius: var(--rayon);
    background: var(--fond);
  }

  .bloc + .bloc::before {
    position: absolute;
    left: -1.25rem;
    top: 50%;
    transform: translateY(-50%);
    color: var(--texte-discret);
    content: '→';
  }

  .bloc.nouveau {
    border-color: var(--accent-teinte-bordure);
    background: var(--accent-teinte);
  }

  .bloc span {
    color: var(--texte-discret);
    font-size: 0.85rem;
  }

  .places {
    border: 2px solid var(--accent-teinte-bordure);
  }

  fieldset {
    display: grid;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    border: none;
  }

  legend {
    padding: 0;
    margin-bottom: 0.5rem;
    font-weight: 600;
  }

  .option {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-height: 3.25rem;
    padding: 0.35rem 0.9rem;
    border: 1px solid var(--bordure);
    border-radius: var(--rayon);
    cursor: pointer;
  }

  .option.choisie {
    border-color: var(--accent);
    background: var(--accent-teinte);
  }

  .option input {
    width: 1.25rem;
    height: 1.25rem;
    accent-color: var(--accent);
  }

  .texte-option {
    display: grid;
    flex: 1 1 12rem;
  }

  .compte {
    white-space: nowrap;
  }

  /* US-187 (planche 58) : bandeau d'état, étiquette « formule actuelle », refus, carte de confirmation. */
  .alerte {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin: 0;
    padding: 0.75rem 1rem;
    border: 1px solid var(--etat-attente-bordure);
    border-radius: var(--rayon);
    background: var(--etat-attente-fond);
  }

  .nom-option {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }

  .etiquette {
    padding: 0 0.5rem;
    border-radius: 999px;
    background: var(--surface-2);
    font-size: 0.8rem;
  }

  .refus {
    color: var(--etat-erreur);
  }

  .confirmation {
    border: 2px solid var(--accent);
  }

  .confirmation ul {
    display: grid;
    gap: 0.25rem;
    margin: 0;
    padding-left: 1.25rem;
  }

  .chiffres {
    display: flex;
    flex-wrap: wrap;
    gap: 1.5rem;
    padding: 0.75rem 1rem;
    border-radius: var(--rayon);
    background: var(--fond);
  }

  .chiffres > span {
    display: grid;
  }

  .chiffres strong {
    font-size: 1.35rem;
  }

  .champ {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.3rem;
  }

  /*
   * Une ligne de réglage en trois colonnes : libellé, champ, unité (« min », ou rien). Les champs d'une même largeur
   * s'alignent ainsi sur un même bord, d'une ligne et d'une carte à l'autre.
   */
  .ligne-temps {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto 2.25rem;
    align-items: center;
    gap: 0.75rem;
  }

  .ligne-temps > :first-child {
    grid-column: 1;
  }

  .ligne-temps > input,
  .ligne-temps > select {
    grid-column: 2;
    justify-self: end;
  }

  .ligne-temps > input,
  .ligne-temps > select:not(.large) {
    width: 5.5rem;
  }

  .unite {
    grid-column: 3;
    color: var(--texte-discret);
  }

  .aide {
    color: var(--texte-discret);
    font-size: 0.9rem;
  }

  p.aide {
    margin: 0;
  }

  label {
    font-weight: 600;
  }

  .option,
  .option strong {
    font-weight: 400;
  }

  .option strong {
    font-weight: 600;
  }

  .case {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  input[type='number'],
  select {
    max-width: 100%;
    min-height: 44px;
    box-sizing: border-box;
    padding: 0.5rem 0.75rem;
    border: 1px solid var(--bordure-champ);
    border-radius: var(--rayon);
    background: var(--fond);
    color: var(--texte);
    font: inherit;
  }

  .resume {
    margin: 0;
    color: var(--texte-discret);
  }

  /* CA-1 : « Annuler les changements » neutre, « Enregistrer la formule » en tiffany. */
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 0.75rem;
  }

  .ecart {
    margin-right: auto;
    font-weight: 600;
  }

  button {
    min-height: 44px;
    padding: 0 1.1rem;
    border-radius: var(--rayon);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }

  button.neutre {
    border: 1px solid var(--bordure-champ);
    background: var(--surface);
    color: var(--texte);
  }

  button.principale {
    border: none;
    background: var(--palette-tiffany);
    color: var(--sur-tiffany);
  }

  button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .message,
  .avertissement {
    margin: 0;
    padding: 0.6rem 0.75rem;
    border-left: 4px solid var(--etat-erreur);
    background: var(--surface);
  }

  .avertissement {
    border-left-color: var(--etat-attente);
  }

  /* CA-8 (planche 60) : sur un écran étroit, la barre d'enregistrement reste au-dessus de la barre d'onglets. */
  @media (max-width: 40rem) {
    .blocs {
      flex-direction: column;
    }

    .bloc + .bloc::before {
      display: none;
    }

    .actions {
      position: sticky;
      bottom: 4.5rem;
      z-index: 1;
      padding: 0.75rem;
      border-top: 1px solid var(--bordure);
      background: var(--surface);
    }

    .actions .principale {
      flex: 1 1 100%;
    }
  }
</style>
