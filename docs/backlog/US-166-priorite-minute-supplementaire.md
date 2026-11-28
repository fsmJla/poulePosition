# US-166 — Tirer au sort la priorité et arbitrer la minute supplémentaire

- **Epic :** E5 — Saisie smartphone
- **Fonctionnalité :** F8 (exigences §3)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-162, US-108
- **Branche / PR :** `us/US-166-priorite-minute-supplementaire`

## Récit

**En tant qu'** arbitre, **je veux** tirer au sort la priorité à l'écran en cas d'égalité à la fin du temps, **afin
de** lancer la minute supplémentaire sans pièce ni papier.

Maquette : planche 48 (`docs/maquettes/arbitrage/`).

## Critères d'acceptation

**CA-1 — Tirage au sort animé**
- **Étant donné** une égalité quand le temps (de la dernière période) arrive à 0
- **Quand** l'arbitre touche « Tirer au sort la priorité »
- **Alors** la lumière passe d'un tireur à l'autre en ralentissant (environ 5 s) puis s'arrête sur l'un, au hasard ;
- **Et** le tireur désigné porte la mention « Priorité ».

**CA-2 — Minute supplémentaire**
- **Étant donné** la priorité tirée
- **Quand** l'écran revient
- **Alors** le chrono affiche 1:00, arrêté ; la première touche (non double) gagne le match.

**CA-3 — Fin sans touche**
- **Étant donné** la minute supplémentaire
- **Quand** elle arrive à 0 sans touche
- **Alors** le tireur qui a la priorité gagne ; l'envoi à la table porte la victoire par priorité (US-108).

**CA-4 — Conforme à la planche 48.**

## Comportement hors ligne

Sans objet au-delà d'US-162 ; le tirage au sort se fait sur le téléphone. Testé : unitaires (tirage, fin de minute).

## Cas limites et erreurs

- En poule comme au tableau, sans touche dans la minute, le score d’égalité part avec la victoire par priorité (`parPriorite`, déjà reçu par la table en poule individuelle) ; avec une touche, le score réel (au temps). Ancienne formulation :
  touche ; sans touche, la victoire par priorité suit la saisie actuelle des poules (V au score de l'égalité).
- Coup double pendant la minute supplémentaire (épée) : il n'est pas compté.
- Le tirage peut se refaire (menu « ⋯ ») avant que le chrono reparte.

## Hypothèses

- **Hasard** : tirage sur le téléphone (`crypto.getRandomValues`).

## Questions bloquantes

- Aucune.

## Notes techniques

- `arbitrage.ts` (domaine) ; animation reprise de l'application d'inspiration (ralentissement progressif).

## Suivi

| Date | Événement |
|---|---|
| 2026-11-28 | Créée (mode arbitrage demandé par l'utilisateur). |
| 2026-11-28 | Maquette « Mode arbitrage » (planches 44 à 51) validée. |
| 2026-11-28 | Implémentée (`tirerPriorite`, `annulerPriorite`, fins `minute` et `priorite`, tirage animé, envoi `parPriorite`) ; en revue. |
| 2026-11-29 | Terminée : recette rapide sur la preview (assauts enchaînés corrigés, thème clair ajouté à la saisie smartphone) ; recette détaillée reportée sur `dev` à la demande de l'utilisateur. Mergée dans `dev`. |
