# US-161 — Régler les temps de match dans la formule et les transmettre aux smartphones

- **Epic :** E5 — Saisie smartphone
- **Fonctionnalité :** F8 (exigences §3), formule F2
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-028, US-149, US-095
- **Branche / PR :** `us/US-161-temps-de-match-formule`

## Récit

**En tant qu'** organisateur, **je veux** régler la durée des matchs de chaque phase dans la formule (souvent selon la
catégorie d'âge), **afin que** le mode arbitrage (US-162 à US-167) chronomètre chaque match avec le bon temps.

Maquette : champs ajoutés au formulaire de la formule existant (US-028), même disposition que les touches ; planche 44
pour leur lecture par le smartphone (`docs/maquettes/arbitrage/`). Pas de nouvelle planche pour la formule : écart
déclaré dans les hypothèses.

## Critères d'acceptation

**CA-1 — Temps par défaut**
- **Étant donné** une épreuve dont la formule n'a jamais réglé de temps (y compris une formule d'avant cette US)
- **Quand** on lit sa formule
- **Alors** les temps valent ceux du règlement FIE : poules 3 min ; tableau en périodes de 3 min, autant de périodes
  que de tranches de 5 touches (5 touches : 1, 10 touches : 2, 15 touches et plus : 3), 1 min de repos ; relais par
  équipes 3 min.

**CA-2 — Réglage dans la formule**
- **Étant donné** la formule d'une épreuve
- **Quand** l'organisateur change la durée des poules, la durée d'une période du tableau, le nombre de périodes, la
  durée du repos ou la durée d'un relais
- **Alors** la formule les enregistre (événement du journal) et l'historique de la formule les montre ;
- **Et** une durée hors de 1 à 9 min (repos : 0 à 5 min, périodes : 1 à 3) est refusée avec un message sous le champ.

**CA-3 — Transmis aux smartphones**
- **Étant donné** une formule avec ses temps
- **Quand** le pilote publie la vue de saisie
- **Alors** elle porte les temps des poules, du tableau et des relais ;
- **Et** une vue publiée par un pilote d'avant cette US (sans temps) donne les temps par défaut sur le smartphone.

## Comportement hors ligne

Le réglage se fait sur le PC pilote et s'écrit dans son journal sans réseau. Les smartphones reçoivent les temps avec
la prochaine vue publiée ; ceux qui ont gardé une vue plus ancienne prennent les temps par défaut. Testé : unitaires
(formule, vue de saisie).

## Cas limites et erreurs

- Formule par équipes : la durée des relais seule compte pour les rencontres ; celle des poules et du tableau reste
  réglable mais ne sert pas.
- Touches changées après coup (US-028) : le nombre de périodes ne suit pas tout seul une fois réglé à la main ; tant
  qu'il n'a pas été réglé, il suit les touches (CA-1).

## Hypothèses

- **Périodes** : la règle « une période par tranche de 5 touches » donne le défaut ; l'organisateur l'ajuste pour sa
  catégorie (le temps « dépend du paramétrage », retour utilisateur du 2026-11-28).
- **Formulaire** : les champs s'ajoutent sous les touches de chaque phase, sans nouvelle planche.

## Questions bloquantes

- Aucune.

## Notes techniques

- Domaine : champs facultatifs de `Formule` (même schéma que `deroule`), lecture par une fonction `tempsDe(formule)`
  qui applique les défauts ; validation dans `validerFormule`.
- Protocole : champ facultatif `temps` de la vue de saisie (`docs/protocole.md`).

## Suivi

| Date | Événement |
|---|---|
| 2026-11-28 | Créée (mode arbitrage demandé par l'utilisateur). |
| 2026-11-28 | Maquette « Mode arbitrage » (planches 44 à 51) validée. |
| 2026-11-28 | Implémentée (domaine `temps.ts`, `FormuleModifiee.temps`, vue de saisie `temps`, formulaire) ; en revue. |
| 2026-11-29 | Terminée : recette rapide sur la preview (assauts enchaînés corrigés, thème clair ajouté à la saisie smartphone) ; recette détaillée reportée sur `dev` à la demande de l'utilisateur. Mergée dans `dev`. |
