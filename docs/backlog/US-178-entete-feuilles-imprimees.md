# US-178 — Imprimer l'en-tête des feuilles comme dans l'aperçu (correction)

- **Epic :** E7 — Impressions
- **Fonctionnalité :** F11 (exigences §3)
- **Priorité :** P1
- **Type :** correction
- **Statut :** Terminée
- **Dépend de :** US-120, US-129
- **Branche / PR :** `us/US-178-entete-feuilles-imprimees`

## Récit

**En tant qu'** organisateur, **je veux** que la feuille imprimée soit celle de l'aperçu, **afin d'**avoir le logo, le
contexte, le titre et le QR code sur le papier.

## Critères d'acceptation

**CA-1 — En-tête imprimé**
- **Étant donné** une feuille à imprimer (feuille de poule…)
- **Quand** la fenêtre d'impression s'ouvre
- **Alors** l'en-tête de la feuille (logo, contexte, titre, QR code) est imprimé, comme dans l'aperçu.

## Comportement hors ligne

Inchangé.

## Notes techniques

La page des accès par QR code (US-129) cachait à l'impression tous les `header` (`:global(header)`) ; la feuille de
style étant commune à l'application, l'en-tête de toutes les feuilles disparaissait. La règle ne vise plus que l'entête
de l'application. Test : `US-122 CA-1…` (impression-poules.spec), en média « print ».

## Suivi

| Date | Événement |
|---|---|
| 2026-11-29 | Signalée par l'utilisateur (l'aperçu d'impression du navigateur n'avait pas l'en-tête) ; corrigée. |
| 2026-12-01 | Recette OK ; mergée dans `dev` ; terminée |
