# US-167 — Arbitrer une rencontre par équipes en mode arbitrage : alternance, ordre et relais

- **Epic :** E10 — Équipes
- **Fonctionnalité :** F15, F8 (exigences §3)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-162, US-166, US-153, US-152
- **Branche / PR :** `us/US-167-arbitrage-rencontre-equipes`

## Récit

**En tant qu'** arbitre d'une rencontre par équipes, **je veux** que le mode arbitrage conduise les relais (qui tire,
jusqu'à quel score, combien de temps), **afin de** n'envoyer à la table que le score final.

Maquette : planches 50 (avant la rencontre) et 51 (relais), `docs/maquettes/arbitrage/`.

## Critères d'acceptation

**CA-1 — Alternance des équipes**
- **Étant donné** l'ouverture du mode arbitrage d'une rencontre
- **Quand** l'arbitre tire au sort (même animation qu'US-166) ou choisit l'équipe qui prend les numéros 1 à 3
- **Alors** l'autre équipe prend les numéros 4 à 6 (2 et 3 / 3 et 4 pour les équipes de deux).

**CA-2 — Ordre des tireurs**
- **Étant donné** l'alternance fixée
- **Quand** l'arbitre ordonne les tireurs de chaque équipe (par défaut : l'ordre des titulaires)
- **Alors** chaque tireur reçoit son numéro et la rencontre peut commencer.

**CA-3 — Relais**
- **Étant donné** la rencontre commencée
- **Quand** un relais se tire
- **Alors** l'écran montre « Relais 4 / 9 », les deux tireurs (« 1 MARTIN – 6 ROBERT »), le score cumulé et le score à
  atteindre (« jusqu'à 20 ») ;
- **Et** le chrono part de la durée d'un relais (US-161) ;
- **Et** le relais se termine quand une équipe atteint le score à atteindre ou à 0 ; le relais suivant affiche ses
  tireurs, chrono arrêté et à temps plein, le score cumulé conservé.

**CA-4 — Fin de rencontre**
- **Étant donné** le dernier relais
- **Quand** une équipe atteint les touches de la rencontre, ou le temps arrive à 0
- **Alors** la rencontre se termine (US-162 CA-6) ; à égalité, minute supplémentaire avec priorité tirée au sort
  entre les deux derniers tireurs (US-166).

**CA-5 — Liste des relais**
- **Étant donné** la rencontre
- **Quand** l'arbitre ouvre « Relais »
- **Alors** il voit tous les relais avec leurs tireurs et le score à la fin de chacun (comme la feuille de rencontre,
  US-153).

**CA-6 — Contexte des équipes transmis**
- **Étant donné** une épreuve par équipes
- **Quand** le pilote publie la vue de saisie
- **Alors** chaque équipe porte les noms de ses titulaires dans l'ordre (aucune autre donnée) ;
- **Et** sans ces noms (vue d'un pilote plus ancien), les tireurs s'appellent « Tireur 1 » à « Tireur 6 ».

**CA-7 — Conforme aux planches 50 et 51.**

## Comportement hors ligne

Comme US-162 : tout se passe sur le téléphone, seul l'envoi dépend du réseau. Testé : unitaires (relais) et E2E.

## Cas limites et erreurs

- Rencontre de poule plus courte (US-149) : les relais s'arrêtent au total de la formule (`relaisDeRencontre`).
- Remplacement d'un tireur en cours de rencontre : hors périmètre ; l'arbitre change l'ordre depuis le menu « ⋯ ».
- Cartons (US-164) : valables pour toute la rencontre, la touche donnée va à l'équipe adverse.

## Hypothèses

- **Alternance** : « choisir » couvre l'accord des capitaines ; « tirer au sort » reprend l'animation de la priorité.
- **Ordre des relais** : `ORDRE_DES_RELAIS` (US-153).

## Questions bloquantes

- Aucune.

## Notes techniques

- Domaine : relais dans `arbitrage.ts` ; vue de saisie : champ facultatif `membres` des équipes (`docs/protocole.md`,
  ADR-0014 : nom et prénom seulement).

## Suivi

| Date | Événement |
|---|---|
| 2026-11-28 | Créée (mode arbitrage demandé par l'utilisateur). |
| 2026-11-28 | Maquette « Mode arbitrage » (planches 44 à 51) validée. |
| 2026-11-28 | Implémentée (phase `preparation`, relais d'`arbitrage.ts`, `membres` de la vue de saisie, planches 50 et 51) ; en revue. |
| 2026-11-29 | Terminée : recette rapide sur la preview (assauts enchaînés corrigés, thème clair ajouté à la saisie smartphone) ; recette détaillée reportée sur `dev` à la demande de l'utilisateur. Mergée dans `dev`. |
