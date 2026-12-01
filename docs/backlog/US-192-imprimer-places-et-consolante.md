# US-192 — Imprimer les tableaux de classement, la consolante et son classement

- **Epic :** E7 — Impressions
- **Fonctionnalité :** F11 (exigences §3)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-188, US-190, US-126, US-127, US-128
- **Branche / PR :** `us/US-192-imprimer-places-et-consolante`

## Récit

**En tant qu'**organisateur, **je veux** imprimer les feuilles de match, les tableaux de classement et la
consolante, et le classement de la consolante, **afin de** les afficher dans la salle et de les remettre aux
arbitres comme pour le tableau.

Maquette : planche 22 (étape « Impressions »), planches 28, 29 et 30 (`docs/maquettes/impressions/`), sans
nouvelle planche : les documents reprennent leurs gabarits.

## Critères d'acceptation

**CA-1 — Feuilles de match**
- **Étant donné** des matchs de classement ou de consolante
- **Quand** l'organisateur imprime les feuilles de match (planche 28)
- **Alors** le choix du tour propose aussi ces tableaux, et chaque feuille porte le nom du tableau
  (« Places 5 à 8 · demie 1 ») et ses touches.

**CA-2 — Tableau à afficher**
- **Étant donné** des tableaux de classement ou une consolante
- **Quand** l'organisateur imprime le tableau à afficher (planche 29)
- **Alors** il choisit le tableau à imprimer (« Tableau principal », « Places 5 à 8 », « Consolante »), au même
  gabarit.

**CA-3 — Classements**
- **Étant donné** une consolante
- **Quand** l'organisateur ouvre l'étape « Impressions »
- **Alors** le groupe « Tableau » propose aussi « Classement de la consolante », au gabarit de la planche 30 ;
- **Et** le classement final imprimé indique les places tirées (« Places 1 à 8 tirées »).

## Comportement hors ligne

Comme les autres impressions : générées sur le PC, sans internet.

## Cas limites et erreurs

- Document indisponible (pas de consolante) : grisé avec sa raison, comme les autres (planche 22).

## Hypothèses

- Pas de nouvelle planche : les gabarits existants suffisent.
- Prises pendant l'implémentation :
  - pour un tableau de classement ou la consolante, les feuilles de match impriment tous ses matchs à tirer (pas de
    choix du tour) ; le choix se fait par une pastille « Places 5 à 8 » ou « Consolante » à côté des tours ;
  - le tableau à afficher se choisit par une seconde rangée de pastilles « Tableau à imprimer », présente seulement
    s'il y a plusieurs tableaux ;
  - le classement de la consolante reprend le gabarit du classement final (planche 30), sans podium à part.

## Questions bloquantes

- Aucune.

## Notes techniques

- `paquets/domaine/src/impressions.ts` et les pages d'impression.

## Suivi

| Date | Événement |
|---|---|
| 2026-12-01 | Créée |
| 2026-12-01 | Implémentée (feuilles de match, tableau à afficher, classement de la consolante, places tirées au classement final) ; en revue |
| 2026-12-01 | Recette groupée OK (US-185 à US-192) ; mergée dans `dev` ; terminée |
