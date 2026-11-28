# US-163 — Enchaîner les périodes et la minute de repos en mode arbitrage

- **Epic :** E5 — Saisie smartphone
- **Fonctionnalité :** F8 (exigences §3)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-162
- **Branche / PR :** `us/US-163-periodes-et-repos`

## Récit

**En tant qu'** arbitre, **je veux** que le mode arbitrage passe seul d'une période à l'autre avec la minute de repos,
**afin de** suivre le règlement sans calcul.

Maquette : planche 46 (`docs/maquettes/arbitrage/`).

## Critères d'acceptation

**CA-1 — Périodes**
- **Étant donné** un match du tableau en plusieurs périodes (US-161)
- **Quand** l'écran s'ouvre
- **Alors** il montre « Période 1 / 3 ».

**CA-2 — Fin de période et repos**
- **Étant donné** une période qui n'est pas la dernière
- **Quand** son temps arrive à 0
- **Alors** le repos commence : un compte à rebours de la durée du repos (US-161), qu'on peut mettre en pause ou
  passer ;
- **Et** à sa fin, le téléphone vibre, la période suivante s'affiche avec son temps plein, chrono arrêté.

**CA-3 — Sabre**
- **Étant donné** un match du tableau au sabre en 15 touches
- **Quand** un tireur atteint 8 touches pendant la première période
- **Alors** la première période s'arrête et le repos commence (règlement FIE).

**CA-4 — Dernière période**
- **Étant donné** la dernière période
- **Quand** son temps arrive à 0
- **Alors** le match se termine (victoire au temps, US-162 CA-6) ou passe à la priorité en cas d'égalité (US-166).

**CA-5 — Conforme à la planche 46.**

## Comportement hors ligne

Sans objet au-delà d'US-162 : tout se passe sur le téléphone. Testé : unitaires (transitions de période).

## Cas limites et erreurs

- Poules et matchs en une période : pas de repos, pas de mention « Période ».
- Revenir à la période précédente (erreur de l'arbitre) : menu « ⋯ ».

## Hypothèses

- **Pause à 8 touches au sabre** : règlement FIE des épreuves individuelles ; ailleurs, les périodes ne suivent que le
  temps.

## Questions bloquantes

- Aucune.

## Notes techniques

- Transitions dans `arbitrage.ts` (domaine).

## Suivi

| Date | Événement |
|---|---|
| 2026-11-28 | Créée (mode arbitrage demandé par l'utilisateur). |
| 2026-11-28 | Maquette « Mode arbitrage » (planches 44 à 51) validée. |
| 2026-11-28 | Implémentée (phase `repos` d'`arbitrage.ts`, bandeau des périodes, repos suspendable, pause à 8 touches au sabre, « Revenir à la période précédente ») ; en revue. |
| 2026-11-29 | Terminée : recette rapide sur la preview (assauts enchaînés corrigés, thème clair ajouté à la saisie smartphone) ; recette détaillée reportée sur `dev` à la demande de l'utilisateur. Mergée dans `dev`. |
