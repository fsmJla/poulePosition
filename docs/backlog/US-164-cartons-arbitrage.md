# US-164 — Donner les cartons en mode arbitrage

- **Epic :** E5 — Saisie smartphone
- **Fonctionnalité :** F8 (exigences §3)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-162
- **Branche / PR :** `us/US-164-cartons-arbitrage`

## Récit

**En tant qu'** arbitre, **je veux** noter les cartons de chaque tireur, avec leur effet sur le score, **afin de** ne
pas tenir de compte à part.

Maquette : planche 47 (`docs/maquettes/arbitrage/`).

## Critères d'acceptation

**CA-1 — Carton jaune**
- **Étant donné** un tireur sans carton
- **Quand** l'arbitre touche « Jaune » sous ce tireur
- **Alors** un carton jaune s'affiche sous son nom, sans effet sur le score.

**CA-2 — Carton rouge**
- **Étant donné** un tireur
- **Quand** l'arbitre touche « Rouge », ou « Jaune » alors qu'il a déjà un jaune
- **Alors** un carton rouge s'ajoute et l'adversaire marque une touche ;
- **Et** si cette touche atteint les touches du match, le match se termine.

**CA-3 — Carton noir**
- **Étant donné** un tireur
- **Quand** l'arbitre touche « Noir » et confirme
- **Alors** le match s'arrête et l'écran ouvre « Abandon, forfait, exclusion » sur l'exclusion de ce tireur (circuit
  actuel).

**CA-4 — Retirer un carton**
- **Étant donné** un carton donné par erreur
- **Quand** l'arbitre fait un appui long sur ce carton et confirme
- **Alors** il disparaît et la touche qu'il avait donnée est retirée.

**CA-5 — Conforme à la planche 47.**

## Comportement hors ligne

Sans objet au-delà d'US-162. Testé : unitaires (effets des cartons).

## Cas limites et erreurs

- Plusieurs rouges : chacun donne une touche ; les cartons sont gardés jusqu'à la fin du match (pas d'une période à
  l'autre seulement).
- Les cartons ne sont pas envoyés à la table (seul le score l'est).

## Hypothèses

- **Simplifié** : jaune, rouge, noir ; pas de groupes d'infractions ni de cartons « P » (la non-combativité reste un
  rappel, US-165).
- **Équipes** : les cartons valent pour la rencontre (US-167).
- **Exclusion** (écart à CA-3, constaté à l’implémentation) : le smartphone ne sait pas déclarer un retrait (« Abandon, forfait, exclusion » est sur le PC pilote, US-113). Le carton noir arrête donc l’arbitrage avec « Exclusion de X » et demande de la déclarer à la table ; aucun score n’est envoyé.

## Questions bloquantes

- Aucune.

## Notes techniques

- `arbitrage.ts` (domaine) ; icône « carton » à ajouter au vocabulaire des maquettes.

## Suivi

| Date | Événement |
|---|---|
| 2026-11-28 | Créée (mode arbitrage demandé par l'utilisateur). |
| 2026-11-28 | Maquette « Mode arbitrage » (planches 44 à 51) validée. |
| 2026-11-28 | Implémentée (`donnerCarton`, `retirerCarton`, cartons reçus et à donner, confirmation du noir) ; en revue. |
| 2026-11-29 | Terminée : recette rapide sur la preview (assauts enchaînés corrigés, thème clair ajouté à la saisie smartphone) ; recette détaillée reportée sur `dev` à la demande de l'utilisateur. Mergée dans `dev`. |
