# US-165 — Rappeler à l'arbitre une minute d'escrime sans touche

- **Epic :** E5 — Saisie smartphone
- **Fonctionnalité :** F8 (exigences §3)
- **Priorité :** P3
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-162
- **Branche / PR :** `us/US-165-rappel-minute-sans-touche`

## Récit

**En tant qu'** arbitre, **je veux** être prévenu quand une minute d'escrime passe sans touche, **afin de** décider,
selon le contexte, s'il y a non-combativité.

Maquette : planche 45, bandeau « Minute sans touche » (`docs/maquettes/arbitrage/`).

## Critères d'acceptation

**CA-0 — Compteur toujours visible**
- **Étant donné** l'écran d'arbitrage (hors minute supplémentaire)
- **Quand** il s'affiche
- **Alors** sous le chrono, « Sans touche 0:42 » donne le temps de match écoulé depuis la dernière touche ; il passe
  en ambre à 1 min.

**CA-1 — Rappel**
- **Étant donné** le chrono qui tourne
- **Quand** une minute de temps de match passe sans touche
- **Alors** un bandeau « 1 min sans touche : non-combativité ? » s'affiche et le téléphone vibre une fois ;
- **Et** rien d'autre ne change : ni carton, ni changement de période.

**CA-2 — Remise à zéro**
- **Étant donné** le décompte de la minute sans touche
- **Quand** une touche est marquée (touche, coup double, carton rouge), ou à une nouvelle période
- **Alors** il repart de zéro et le bandeau disparaît ;
- **Et** l'arbitre peut fermer le bandeau.

## Comportement hors ligne

Sans objet au-delà d'US-162. Testé : unitaires (décompte).

## Cas limites et erreurs

- Seul le temps où le chrono tourne compte.

## Hypothèses

- **Simple rappel** (réponse de l'utilisateur du 2026-11-28) : c'est l'arbitre qui décide.

## Questions bloquantes

- Aucune.

## Notes techniques

- `arbitrage.ts` (domaine).

## Suivi

| Date | Événement |
|---|---|
| 2026-11-28 | Créée (mode arbitrage demandé par l'utilisateur). |
| 2026-11-28 | Maquette « Mode arbitrage » (planches 44 à 51) validée. |
| 2026-11-28 | Implémentée (`sansTouche`, `rappelSansTouche`, `fermerRappel`, compteur sous le chrono, bandeau, vibration) ; en revue. |
| 2026-11-29 | Terminée : recette rapide sur la preview (assauts enchaînés corrigés, thème clair ajouté à la saisie smartphone) ; recette détaillée reportée sur `dev` à la demande de l'utilisateur. Mergée dans `dev`. |
