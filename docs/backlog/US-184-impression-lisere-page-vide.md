# US-184 — Impression : liseré visible, sans page vide en plus

- **Epic :** E7 — Impressions
- **Fonctionnalité :** F11 (exigences §3)
- **Priorité :** P1
- **Type :** bug
- **Statut :** Terminée
- **Dépend de :** US-183
- **Branche / PR :** `us/US-184-impression-lisere-page-vide`

## Récit

**En tant qu'** organisateur, **je veux** que le liseré de couleur s'imprime et qu'aucune page vide ne sorte en plus,
**afin d'** avoir des feuilles propres. Retour d'essai de US-183 (photos) : liseré presque invisible, et une 2ᵉ page
noire encadrée.

## Critères d'acceptation

**CA-1 — Le liseré s'imprime**
- **Étant donné** une feuille imprimée
- **Quand** elle sort de l'imprimante
- **Alors** le liseré est à 6 mm du bord, hors de la marge que les imprimantes n'impriment pas.

**CA-2 — Pas de page en plus**
- **Étant donné** une impression d'une feuille
- **Quand** elle est imprimée (fonds compris)
- **Alors** elle tient sur une page : la feuille fait un rien moins que la page (296 mm), au lieu d'exactement 297 mm
  qu'un arrondi du navigateur faisait déborder.

## Comportement hors ligne

Inchangé.

## Cas limites et erreurs

- Paysage A4 (209 mm) et A3 (296 mm) : même marge de sécurité.

## Hypothèses

- La page en plus n'a pas été reproduite dans le navigateur de test (une page) : la correction retire la cause
  probable (hauteur exacte de la page) ; à confirmer sur l'imprimante de l'utilisateur.

## Notes techniques

`FeuilleImprimee.svelte`. Test : E2E `code-couleur.spec.ts` (position du liseré, hauteur, PDF d'une page).

## Suivi

| Date | Événement |
|---|---|
| 2026-11-29 | Créée et corrigée sur retour d'essai de US-183. |
| 2026-12-01 | Recette OK sur dev par l'utilisateur (liseré visible, une seule page) : Terminée. |
