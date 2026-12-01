# US-189 — Tenir la consolante dans le journal (technique)

- **Epic :** E6 — Tableau
- **Fonctionnalité :** F2, F10 (exigences §3)
- **Priorité :** P1
- **Type :** technique
- **Statut :** Terminée
- **Dépend de :** US-185
- **Branche / PR :** `us/US-189-consolante-dans-le-journal`

## Récit

**En tant que** développeur, **je veux** que la formule puisse ouvrir une **consolante**, un tableau à part pour
les éliminés du premier tour du tableau principal, avec son propre classement, et que le domaine la projette,
y compris quand on l'active en cours d'épreuve, **afin que** les écrans (US-190), la diffusion (US-191) et les
impressions (US-192) partagent les mêmes règles.

Maquette : sans objet (aucun écran).

## Critères d'acceptation

**CA-1 — Le réglage**
- **Étant donné** la formule d'une épreuve individuelle
- **Quand** l'application écrit `FormuleModifiee` avec `consolante: true` ou `false`
- **Alors** la formule le garde ; une valeur qui n'est pas un booléen est refusée (`CONSOLANTE_INVALIDE`). Par
  défaut, il n'y a pas de consolante.

**CA-2 — Qui entre**
- **Étant donné** une consolante et un tableau créé
- **Quand** le domaine la projette
- **Alors** elle reçoit les perdants du **premier tour du tableau principal où l'on tire vraiment** (les exempts
  ne perdent pas), au fur et à mesure que ces matchs sont réglés ;
- **Et** un perdant qui tire déjà des places (US-185, places tirées qui couvrent ce tour) n'y entre pas : si tous
  y tirent leurs places, la consolante est vide et le domaine le signale (`CONSOLANTE_SANS_OBJET`).

**CA-3 — Placement**
- **Étant donné** n entrants
- **Quand** le domaine crée le tableau de la consolante
- **Alors** sa taille est la plus petite puissance de 2 ≥ n, ses entrants sont placés **selon leur rang après
  poules** et l'ordre de la FIE (US-108 CA-3), et les mieux classés sont exempts s'il le faut ;
- **Et** le tableau se fixe quand tous les matchs du premier tour du tableau principal sont réglés. Avant, ses
  matchs sont « en attente ».

**CA-4 — Tirer la consolante**
- **Étant donné** un match de consolante dont les deux tireurs sont connus
- **Quand** l'application écrit `MatchTableauAppele`, `ScoreTableauSaisi`, `TireurRetireDuTableau` ou leurs
  corrections
- **Alors** les règles du tableau s'appliquent (US-108 CA-5 à CA-8), avec les touches de classement
  (US-185 CA-3). Pas de match pour la 3e place dans la consolante.

**CA-5 — Classement de la consolante**
- **Étant donné** une consolante
- **Quand** le domaine calcule son classement
- **Alors** il donne 1er, 2e, 3es ex æquo, puis les éliminés de chaque tour par rang après poules (même règle
  qu'US-108 CA-10, sans places tirées) ;
- **Et** le classement final de l'épreuve n'en tient pas compte.

**CA-6 — Activer ou retirer en cours d'épreuve**
- **Étant donné** une épreuve non terminée
- **Quand** la consolante est activée, même après le premier tour du tableau principal
- **Alors** elle apparaît avec les perdants déjà connus, et ses matchs dont les deux tireurs sont connus sont
  aussitôt « à tirer » ;
- **Et** la retirer est accepté tant qu'aucun de ses matchs n'est réglé, sinon refusé (`CONSOLANTE_TIREE`) ;
- **Et** le domaine fournit à l'écran Formule le nombre de matchs ajoutés, et ceux à tirer tout de suite.

**CA-7 — Fin de l'épreuve**
- **Étant donné** une consolante
- **Quand** l'application écrit `EpreuveTerminee`
- **Alors** ses matchs comptent parmi les matchs à régler ; la fin anticipée (US-158) les départage par le rang
  après poules et les marque « Non tiré ».

## Comportement hors ligne

Tout se passe dans le journal local du pilote : aucune différence hors ligne.

## Cas limites et erreurs

- Moins de 2 entrants : pas de consolante (`CONSOLANTE_SANS_OBJET`), sans erreur bloquante pour la formule.
- Correction d'un score du premier tour qui change le perdant : il le remplace dans la consolante si son match de
  consolante n'est pas réglé, sinon le journal refuse (`MATCH_SUIVANT_REGLE`).
- Un tireur retiré du tableau principal par forfait ou exclusion n'entre pas dans la consolante ; un abandon non
  plus (il a quitté la piste).
- Épreuve par équipes : refusé (`CONSOLANTE_INVALIDE`) pour l'instant.

## Hypothèses

- Pour l'instant, la consolante ne reçoit que les éliminés du premier tour du tableau. Celle des non-qualifiés des
  poules attend une élimination après les poules, qui n'existe pas encore (décision de l'utilisateur, 2026-12-01).
  Le modèle garde une `source` pour l'ajouter ensuite.
- Placement par rang après poules, pas par position dans le tableau principal : les tireurs d'un même quart de
  tableau ne se retrouvent pas forcément entre eux.
- Prises pendant l'implémentation :
  - avant que le premier tour soit entièrement décidé, la consolante a sa taille (d'après le nombre de matchs de ce
    tour) et ses matchs sont « en attente » ; elle se remplit d'un coup ensuite ;
  - une fois un de ses matchs réglé, aucun match du premier tour ne se corrige plus (`MATCH_SUIVANT_REGLE`), car elle
    est placée d'après tous les perdants ;
  - comme les tableaux de classement, la consolante n'est pas encore diffusée aux smartphones ni au direct (US-191).

## Questions bloquantes

- Aucune.

## Notes techniques

- Même moteur de tableau que le principal (`tableau.ts`), avec un identifiant de tableau (`principal`,
  `places-5-8`, `consolante`) dans l'identifiant des matchs.

## Suivi

| Date | Événement |
|---|---|
| 2026-12-01 | Créée |
| 2026-12-01 | Implémentée (consolante dans la formule, projection, classement à part, retrait refusé une fois tirée) ; en revue |
| 2026-12-01 | Recette groupée OK (US-185 à US-192) ; mergée dans `dev` ; terminée |
