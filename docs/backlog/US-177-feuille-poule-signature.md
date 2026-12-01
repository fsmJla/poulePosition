# US-177 — Feuille de poule à remplir : la grille et une colonne « Signature »

- **Epic :** E7 — Impressions
- **Fonctionnalité :** F11 (exigences §3)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-122
- **Branche / PR :** `us/US-177-feuille-poule-signature`

## Récit

**En tant qu'** arbitre, **je veux** une feuille de poule sans colonnes de calcul, avec une case où chaque tireur
signe ses résultats, **afin que** la feuille serve à valider les scores (et puisse plus tard être lue en photo).

Maquette : planche 24, avec l'écart décrit ici (demande de l'utilisateur).

## Critères d'acceptation

**CA-1 — Grille et signature**
- **Étant donné** l'impression des feuilles de poule à remplir
- **Quand** la feuille s'affiche
- **Alors** la grille des matchs est suivie d'une seule colonne « Signature » ; les colonnes V, V/M, TD, TR, Ind et Rg
  n'y sont plus.

## Comportement hors ligne

Inchangé : la feuille s'imprime depuis le journal local.

## Hypothèses

- La feuille de poule avec résultats (US-123) garde ses colonnes calculées.

## Suivi

| Date | Événement |
|---|---|
| 2026-11-29 | Créée et implémentée à la demande de l'utilisateur ; test E2E `US-122 CA-1…` (impression-poules.spec). |
| 2026-12-01 | Recette OK ; mergée dans `dev` ; terminée |
