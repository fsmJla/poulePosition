# US-162 — Arbitrer un match en mode arbitrage : score, chrono, coup double, puis envoi à la table

- **Epic :** E5 — Saisie smartphone
- **Fonctionnalité :** F8 (exigences §3)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-161, US-099, US-106, US-117, US-118, US-159
- **Branche / PR :** `us/US-162-mode-arbitrage-match`

## Récit

**En tant qu'** arbitre (ou tireur autorisé à saisir), **je veux** basculer sur un écran d'arbitrage qui tient le
score touche après touche et le chronomètre, **afin de** n'avoir plus qu'à envoyer le score à la table en fin de match.

Inspiration fonctionnelle et visuelle : l'application « SPUC Escrime » (dépôt `fsmJla/fencing`), sans lien avec elle.
Maquette : planches 44 (bouton), 45 (écran d'arbitrage) et 49 (fin de match), `docs/maquettes/arbitrage/`.

## Critères d'acceptation

**CA-1 — Un bouton, sur smartphone seulement**
- **Étant donné** l'écran de saisie actuel d'un match (poule ou tableau), sur un smartphone
- **Quand** il s'affiche
- **Alors** il est inchangé et porte en plus un bouton « Mode arbitrage » (icône chrono) ;
- **Et** sur un écran large (PC pilote, tablette en paysage) le bouton n'apparaît pas.

**CA-2 — Contexte déjà connu**
- **Étant donné** le bouton touché
- **Quand** l'écran d'arbitrage s'ouvre
- **Alors** il montre le match (poule et numéro, ou tour du tableau), la piste, les deux tireurs de leur côté de piste
  (US-159, interversion possible), les touches à atteindre et le temps de la phase (US-161).

**CA-3 — Touches**
- **Étant donné** l'écran d'arbitrage
- **Quand** l'arbitre touche « +1 » ou « −1 » sous un tireur
- **Alors** son score change (jamais sous 0), le chrono s'arrête s'il tournait (« Halte ») ;
- **Et** quand un tireur atteint les touches du match, le match est terminé (CA-6).

**CA-4 — Chrono**
- **Étant donné** l'écran d'arbitrage
- **Quand** l'arbitre touche le chrono
- **Alors** il démarre (« Allez ») ou s'arrête (« Halte »), au dixième de seconde sous les 10 dernières secondes ;
- **Et** un appui long sur le chrono permet de corriger le temps restant ;
- **Et** à 0, le téléphone vibre et sonne, et le chrono s'arrête.

**CA-5 — Coup double (épée)**
- **Étant donné** un match à l'épée
- **Quand** l'arbitre touche « Coup double »
- **Alors** les deux tireurs marquent une touche ; à 4–4 en 5 touches, le coup double donne 5–5 et mène à la priorité
  (US-166) ;
- **Et** au fleuret et au sabre le bouton n'existe pas.

**CA-6 — Fin du match et envoi à la table**
- **Étant donné** un tireur aux touches du match, ou le temps écoulé avec un score inégal (victoire au temps)
- **Quand** le match se termine
- **Alors** un récapitulatif donne le vainqueur et le score (« Victoire de DUBOIS, 5 à 3 », ou « au temps ») ;
- **Et** « Envoyer à la table » envoie la saisie par le circuit actuel (proposition acceptée ou refusée par le PC
  pilote), puis montre « en attente » et « enregistré par la table » comme l'écran actuel ;
- **Et** « Reprendre » rouvre l'arbitrage pour corriger avant l'envoi.

**CA-7 — Retour à la saisie classique**
- **Étant donné** l'écran d'arbitrage
- **Quand** l'arbitre touche « Retour »
- **Alors** il revient à l'écran de saisie actuel, prérempli avec le score en cours.

**CA-8 — Rien de perdu**
- **Étant donné** un match en cours d'arbitrage
- **Quand** le téléphone se met en veille, recharge la page ou perd le réseau
- **Alors** le match revient tel quel (score, temps restant, chrono arrêté) ;
- **Et** l'écran reste allumé tant que le chrono tourne.

**CA-9 — Conforme aux planches 44, 45 et 49.**

## Comportement hors ligne

Tout l'arbitrage se fait sur le téléphone, sans réseau. Seul l'envoi à la table en dépend : il suit le comportement
actuel de la saisie (« pas de réseau », renvoi). Testé : E2E hors ligne (arbitrer un match réseau coupé, puis envoyer).

## Cas limites et erreurs

- Match déjà réglé par la table pendant l'arbitrage : l'écran le signale et ne propose plus l'envoi.
- Vibration ou son refusés par le navigateur : le chrono clignote à 0.
- Égalité au temps : US-166 (priorité).

## Hypothèses

- **Mode facultatif** : rien ne change par défaut ; le choix du mode n'est pas mémorisé d'un match à l'autre.
- **Smartphone** : un écran de moins de 700 px de large, ou en portrait ; le PC pilote n'a pas le bouton.
- **Halte à chaque touche** : comme l'application d'inspiration, une touche arrête le chrono.
- **Coup double** (retour de maquette) : bouton vertical entre les deux cadres, sous « ⇄ », à l’épée seulement.
- **Remise à zéro** : « Nouveau match » dans le menu « ⋯ » de l'écran, avec confirmation.

## Questions bloquantes

- Aucune.

## Notes techniques

- App : composant `ModeArbitrage.svelte` ; logique pure du chrono et du match (états, transitions) dans
  `paquets/domaine` (`arbitrage.ts`), état gardé dans le stockage du téléphone par match ; `navigator.wakeLock`.
- Aucun changement du protocole ni du journal : l'envoi réutilise la saisie existante.

## Suivi

| Date | Événement |
|---|---|
| 2026-11-28 | Créée (mode arbitrage demandé par l'utilisateur). |
| 2026-11-28 | Maquette « Mode arbitrage » (planches 44 à 51) validée. |
| 2026-11-28 | Implémentée (domaine `arbitrage.ts`, `ModeArbitrage.svelte`, poule et tableau) ; en revue. Entre deux périodes, la suivante commence directement (le repos vient avec US-163) ; l'égalité attend la priorité (US-166). |
| 2026-11-29 | Terminée : recette rapide sur la preview (assauts enchaînés corrigés, thème clair ajouté à la saisie smartphone) ; recette détaillée reportée sur `dev` à la demande de l'utilisateur. Mergée dans `dev`. |
