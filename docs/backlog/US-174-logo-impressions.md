# US-174 — Imprimer le logo du club sur toutes les feuilles

- **Epic :** E7 — Impressions
- **Fonctionnalité :** F11 (exigences §3)
- **Priorité :** P3
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-173, US-120
- **Branche / PR :** `us/US-174-logo-impressions`

## Récit

**En tant qu'** organisateur, **je veux** que le logo du club organisateur figure sur toutes les impressions,
**afin que** les documents affichés et remis portent l'identité du club.

Maquette : planche 54 (`docs/maquettes/club-organisateur/ClubOrganisateur.html`).

## Critères d'acceptation

**CA-1 — Toutes les feuilles**
- **Étant donné** une épreuve dont la compétition ou la manifestation a un logo
- **Quand** on imprime n'importe quel document (présence, poules, feuilles de match, tableau, classements, feuilles de
  rencontre)
- **Alors** le logo figure à gauche de l'en-tête de chaque page, à 14 mm de haut au plus.

**CA-2 — Sans logo**
- **Étant donné** aucun logo
- **Quand** on imprime
- **Alors** l'en-tête est celui d'aujourd'hui.

## Comportement hors ligne

Le logo gardé sur le PC (US-173) s'imprime hors ligne ; s'il n'a jamais été chargé sur ce PC, la feuille s'imprime
sans logo.

## Cas limites et erreurs

- Un logo illisible (fichier abîmé) est ignoré.

## Hypothèses

- Le logo s'ajoute au gabarit commun `FeuilleImprimee`, donc à toutes les feuilles d'un coup.
- La feuille des accès par QR code (US-129) a sa propre mise en page, sans le gabarit commun : elle n'a pas le logo.

## Questions bloquantes

- —

## Notes techniques

L'adresse du logo est fournie par la page d'impression (contexte Svelte) à `FeuilleImprimee`.

## Suivi

| Date | Événement |
|---|---|
| 2026-11-29 | Créée ; maquette validée. |
| 2026-11-29 | Implémentée (`fournirLogoImpression` / `logoImpression`, logo décodé avant l'ouverture de la fenêtre d'impression, gabarit `FeuilleImprimee`) ; en revue. |
| 2026-12-01 | Recette OK ; mergée dans `dev` ; terminée |
