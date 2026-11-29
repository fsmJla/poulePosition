# US-168 — Filtrer par club les tireurs proposés à la composition d'une équipe

- **Epic :** E10 — Équipes
- **Fonctionnalité :** F15 (exigences §3)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-146
- **Branche / PR :** `us/US-168-filtre-club-equipes`

## Récit

**En tant qu'** organisateur d'une épreuve par équipes qui compte beaucoup de tireurs, **je veux** filtrer par club la
liste des tireurs de la fenêtre « Nouvelle équipe », **afin de** composer chaque équipe sans faire défiler toute la liste.

Maquette : planche 40 bis (fenêtre « Nouvelle équipe »), avec un écart déclaré dans les Hypothèses.

## Critères d'acceptation

**CA-1 — Filtre par club**
- **Étant donné** la fenêtre « Nouvelle équipe » (ou « Modifier l'équipe ») ouverte
- **Quand** l'organisateur choisit un club dans la liste « Club » (« Tous les clubs » par défaut, puis chaque club des
  tireurs proposés, par ordre alphabétique, avec leur nombre)
- **Alors** seuls les tireurs de ce club sont proposés.

**CA-2 — Les tireurs choisis restent visibles**
- **Étant donné** des titulaires ou un remplaçant déjà choisis
- **Quand** le filtre désigne un autre club
- **Alors** les tireurs choisis restent affichés en tête de liste, pour composer une équipe de plusieurs clubs.

## Comportement hors ligne

Sans objet au-delà de l'existant : la fenêtre travaille sur le journal local du PC pilote, avec ou sans réseau.

## Cas limites et erreurs

- Un tireur sans club est rangé sous « Sans club ».
- Le filtre ne change pas tout seul quand un tireur est choisi (une équipe peut mêler plusieurs clubs).
- Le filtre n'est pas gardé : il repart sur « Tous les clubs » à chaque ouverture de la fenêtre.

## Hypothèses

- Écart avec la planche 40 bis : une liste « Club » s'ajoute au-dessus de la liste des tireurs ; elle n'apparaît que
  si les tireurs proposés viennent d'au moins deux clubs.

## Questions bloquantes

- —

## Notes techniques

`FenetreEquipe.svelte` ; le regroupement par club (comptes, « Sans club ») est une fonction pure de l'app.

## Suivi

| Date | Événement |
|---|---|
| 2026-11-29 | Créée (retour de l'utilisateur : création d'équipes peu pratique avec beaucoup de tireurs). |
| 2026-11-29 | Implémentée (`clubsProposes`, `tireursDuFiltre`, liste « Club » de la fenêtre) ; en revue. Le filtre ne suit pas le premier titulaire choisi : une équipe peut mêler plusieurs clubs. |
| 2026-11-29 | Terminée : mergée dans `dev` à la demande de l'utilisateur ; recette détaillée reportée sur `dev`. |
