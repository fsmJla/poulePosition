# US-176 — Afficher le logo du club sur l'écran géant

- **Epic :** E9 — Affichage en direct
- **Fonctionnalité :** F14 (exigences §3)
- **Priorité :** P3
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-173, US-132, US-160
- **Branche / PR :** `us/US-176-logo-ecran-geant`

## Récit

**En tant qu'** organisateur, **je veux** que l'écran géant montre le logo du club organisateur, **afin que** la salle
voie l'identité du club pendant toute l'épreuve.

Maquette : planche 56 (`docs/maquettes/club-organisateur/ClubOrganisateur.html`).

## Critères d'acceptation

**CA-1 — En haut à gauche, sur toutes les vues**
- **Étant donné** une épreuve affichée dont la compétition ou la manifestation a un logo
- **Quand** l'écran géant montre une vue (accueil, appel, poules, tableau, classement, podium)
- **Alors** le logo se place en haut à gauche, devant le nom de l'épreuve, à la hauteur du titre, sans réduire la place
  utile.

**CA-2 — Sans logo**
- **Étant donné** aucun logo
- **Quand** l'écran géant s'affiche
- **Alors** l'en-tête est celui d'aujourd'hui.

## Comportement hors ligne

L'écran local (`?local`) lit la vue publiée par le PC pilote ; le logo est servi par le serveur : sans réseau, il manque.

## Cas limites et erreurs

- Un logo illisible est masqué.

## Hypothèses

- Le PC pilote ajoute à la vue en direct le nom du fichier du logo (`logo`, facultatif, absent sans logo), comme l’affiche du mode
  Accueil (US-160) ; serveur à déployer avec l'application.

## Questions bloquantes

- —

## Notes techniques

`vueDirect` (domaine) et sa validation (protocole), `EcranGeant.svelte` ; `docs/protocole.md`.

## Suivi

| Date | Événement |
|---|---|
| 2026-11-29 | Créée ; maquette validée. |
| 2026-11-29 | Implémentée (`VueDirect.logo` facultatif, complément du pilote, logo en haut à gauche de l'en-tête de l'écran géant) ; en revue. |
| 2026-12-01 | Recette OK ; mergée dans `dev` ; terminée |
