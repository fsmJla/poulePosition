# US-185 — Tenir les places tirées (tableaux de classement) dans le journal (technique)

- **Epic :** E6 — Tableau
- **Fonctionnalité :** F2, F10 (exigences §3)
- **Priorité :** P1
- **Type :** technique
- **Statut :** Terminée
- **Dépend de :** US-108, US-114, US-158
- **Branche / PR :** `us/US-185-places-tirees-dans-le-journal`

## Récit

**En tant que** développeur, **je veux** que la formule porte les **places tirées**, une place où l'on s'arrête,
et que le domaine projette les **tableaux de classement** qui en découlent (places 5 à 8, 9 à 16…), y compris
quand on les active ou les réduit en cours d'épreuve, **afin que** les écrans (US-186, US-188), la diffusion
(US-191) et les impressions (US-192) s'appuient tous sur les mêmes règles, hors ligne compris.

Maquette : sans objet (aucun écran).

Sources : principe des tableaux de classement (« tirer toutes les places ») des logiciels Engarde et Belle Poule,
cités dans `docs/exigences.md` §1. Ce sont des formules de challenge, hors règlement FIE.

## Critères d'acceptation

**CA-1 — Le réglage dans la formule**
- **Étant donné** la formule d'une épreuve individuelle
- **Quand** l'application écrit `FormuleModifiee` avec `placesTirees`
- **Alors** la valeur vaut `2` (aucune place tirée au-delà de la finale : 3es ex æquo), `4` (match pour la 3e
  place), une puissance de 2 plus grande (`8`, `16`, `32`…), ou `'toutes'` ;
- **Et** le journal refuse toute autre valeur (`PLACES_TIREES_INVALIDES`).

**CA-2 — Compatibilité avec le match pour la 3e place**
- **Étant donné** une formule ou un journal d'avant cette US (`matchTroisieme` seul)
- **Quand** le domaine lit la formule
- **Alors** `matchTroisieme: true` vaut `placesTirees: 4`, et `false` vaut `2`. Un `FormuleModifiee` qui porte
  `matchTroisieme` reste accepté et se traduit de la même façon. Le comportement d'US-114 est inchangé.

**CA-3 — Touches des matchs de classement**
- **Étant donné** la formule
- **Quand** l'application écrit `FormuleModifiee` avec `touchesClassement`
- **Alors** elle vaut `5`, `10` ou `15`, ou `null` (par défaut : les touches du tableau) ;
- **Et** ces touches s'appliquent aux matchs de classement (y compris le match pour la 3e place) et à la
  consolante (US-189). Le contrôle des scores (US-108 CA-6) les utilise pour ces matchs.

**CA-4 — Les tableaux de classement**
- **Étant donné** un tableau de taille T et des places tirées jusqu'à P (P ≤ T, `'toutes'` valant T)
- **Quand** le domaine projette le tableau
- **Alors** les perdants de chaque tour dont les places sont comprises entre 3 et P disputent un tableau de
  classement : les perdants des quarts tirent les places 5 à 8, ceux du tableau de 16 les places 9 à 16, etc. ;
- **Et** chaque tableau de classement se tire à son tour par élimination directe, ses perdants tirant à leur tour
  les places du bas (places 5 à 8 : deux demi-finales, puis le match de la 5e place et celui de la 7e place).

**CA-5 — Placement dans un tableau de classement**
- **Étant donné** les perdants d'un tour
- **Quand** le domaine les place dans le tableau de classement
- **Alors** les perdants de deux matchs voisins du tour se rencontrent (perdant du match 1 contre perdant du
  match 2, etc.), comme dans le tableau principal ;
- **Et** une place vide, laissée par un exempt du tableau principal, rend son adversaire exempt dans le tableau
  de classement.

**CA-6 — Classement final avec places tirées**
- **Étant donné** un tableau avec places tirées jusqu'à P
- **Quand** le domaine calcule le classement final (US-108 CA-10)
- **Alors** les places 1 à P sont celles des matchs, distinctes et sans ex æquo ; au-delà de P, les éliminés de
  chaque tour suivent toujours leur rang après poules ;
- **Et** un match de classement non tiré à la fin anticipée de l'épreuve (US-158 CA-6) se départage, comme les
  autres, par le rang après poules.

**CA-7 — Augmenter les places tirées en cours d'épreuve**
- **Étant donné** un tableau en cours et une épreuve non terminée
- **Quand** les places tirées augmentent (par exemple de 4 à 8)
- **Alors** les matchs de classement ajoutés apparaissent ; ceux dont les deux tireurs sont déjà éliminés sont
  aussitôt « à tirer », même si le tour qui les a éliminés est fini depuis longtemps.

**CA-8 — Réduire les places tirées en cours d'épreuve**
- **Étant donné** des matchs de classement qui disparaîtraient
- **Quand** les places tirées diminuent
- **Alors** c'est accepté si aucun de ces matchs n'est réglé : ils disparaissent, avec leur piste éventuelle ;
- **Et** sinon le journal refuse (`PLACES_DEJA_TIREES`), en donnant la plus petite valeur encore permise.

**CA-9 — Fin de l'épreuve**
- **Étant donné** des places tirées
- **Quand** l'application écrit `EpreuveTerminee`
- **Alors** les matchs de classement comptent parmi les matchs à régler (`MATCHS_A_REGLER`, US-108 CA-11) ; la
  fin anticipée (US-158) les traite comme les autres.

**CA-10 — Calculs pour l'écran Formule**
- **Étant donné** une formule et l'état de l'épreuve (inscrits présents, ou tableau créé)
- **Quand** l'écran Formule demande le nombre de matchs de chaque option
- **Alors** le domaine donne, pour chaque valeur de places tirées, le nombre de matchs de classement qu'elle
  ajoute ou retire, combien sont à tirer tout de suite, et les matchs restants avant et après le changement.

## Comportement hors ligne

Tout se passe dans le journal local du pilote : aucune différence hors ligne. Les événements partent au serveur
au retour du réseau, comme les autres (US-022).

## Cas limites et erreurs

- Places tirées supérieures à T (par exemple 16 pour un tableau de 8) : elles valent T, sans erreur ; l'écran ne
  propose que les valeurs utiles (US-186).
- Tableau de 2 ou de 3 tireurs : seule la valeur 2 a un effet. Avec 3 tireurs, la correction d'US-158 sur la 3e
  place s'applique.
- Retrait d'un tireur (US-113) dans un match de classement : comme au tableau, l'adversaire gagne ; un exclu
  n'est pas classé.
- Correction d'un score du tableau principal qui change le perdant d'un tour : le nouveau perdant le remplace
  dans le tableau de classement si son match n'est pas réglé, sinon le journal refuse (`MATCH_SUIVANT_REGLE`).
- Épreuve par équipes : `placesTirees` est refusé au-delà de 4 (`PLACES_TIREES_INVALIDES`) tant que les équipes
  ne sont pas traitées (voir Hypothèses).

## Hypothèses

- Les places tirées s'arrêtent sur une puissance de 2 (4, 8, 16…) : un tableau de classement n'a de sens que pour
  un tour entier. « S'arrêter à la 12e » n'est pas proposé.
- Au-delà de la dernière place tirée, les places suivent le rang après poules (la règle actuelle, US-108 CA-10).
- Les épreuves par équipes gardent pour l'instant le seul match pour la 3e place (US-149).
- Prises pendant l'implémentation :
  - un perdant par abandon, forfait ou exclusion entre quand même dans le tableau de classement suivant (comme
    aujourd'hui pour la 3e place) : l'organisateur règle ce match par un retrait ; un exclu n'est jamais classé ;
  - pour un tableau de 8, « jusqu'à la 8e » et « toutes » sont la même valeur : seule « toutes » est proposée
    (`placesTireesUtiles`) ;
  - en attendant US-191, la vue de saisie et la vue en direct ne publient que le tableau principal et la 3e place
    (`diffuse`) ; le classement final publié tient déjà compte des places tirées.

## Questions bloquantes

- Aucune.

## Notes techniques

- `paquets/domaine/src/formule.ts` et `tableau.ts`. `matchTroisieme` reste lu pour les anciens journaux ;
  la projection n'utilise plus que `placesTirees`.
- Les matchs de classement ont un identifiant stable dérivé de leur position (« places 5-8, demie 1 »), pour que
  `MatchTableauAppele` et `ScoreTableauSaisi` les désignent sans nouvel événement.
- Protocole : la vue de saisie et la vue en direct transportent ces matchs (US-191) ; aucun changement ici.

## Suivi

| Date | Événement |
|---|---|
| 2026-12-01 | Créée |
| 2026-12-01 | Implémentée (moteur des tableaux de classement, `placesTirees`, `touchesClassement`) ; en revue |
| 2026-12-01 | Recette groupée OK (US-185 à US-192) ; mergée dans `dev` ; terminée |
