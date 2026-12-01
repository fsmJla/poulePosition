# US-182 — Poules par piste sans débordement ; un seul cadre de focus sur les recherches

- **Epic :** E7 — Impressions
- **Fonctionnalité :** F11 (exigences §3)
- **Priorité :** P1
- **Type :** bug
- **Statut :** Terminée
- **Dépend de :** US-124
- **Branche / PR :** `us/US-182-affichage-impressions`

## Récit

**En tant qu'** organisateur, **je veux** que l'impression des poules par piste tienne dans ses pages et que les
champs de recherche aient un seul cadre de focus, **afin d'** avoir des feuilles lisibles et un écran propre.

## Critères d'acceptation

**CA-1 — Les poules ne débordent pas**
- **Étant donné** six poules de 6 tireurs (35 inscrits)
- **Quand** les poules par piste sont imprimées
- **Alors** les rangées de poules sont réparties selon leur hauteur (deux rangées par page ici) et aucune ne passe sous
  le pied de page.

**CA-2 — Un seul cadre de focus**
- **Étant donné** le filtre des inscrits (et les recherches de l'émargement, du suivi direct, du « Qui êtes-vous ? »)
- **Quand** le champ prend le focus
- **Alors** un seul cadre de focus entoure la zone de recherche.

## Comportement hors ligne

Inchangé : impression et filtres fonctionnent sans réseau.

## Cas limites et erreurs

- Une rangée de poules n'est jamais coupée entre deux pages.

## Hypothèses

- Mesures de la page relevées sur l'aperçu (A4 portrait), avec 4 mm de marge.

## Notes techniques

Domaine : `pagesDePoules`. Tests : `impressions.test.ts` (CA-1), E2E `impression-poules.spec.ts` (CA-1, pied de page) ;
CA-2 : CSS seul, vérifié à l'œil.

## Suivi

| Date | Événement |
|---|---|
| 2026-11-29 | Créée et corrigée sur retour de l'utilisateur (captures). |
| 2026-12-01 | Recette OK sur dev par l'utilisateur : Terminée. |
