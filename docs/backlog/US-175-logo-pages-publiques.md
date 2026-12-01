# US-175 — Afficher le logo du club sur les pages publiques

- **Epic :** E9 — Affichage en direct
- **Fonctionnalité :** F13 (exigences §3)
- **Priorité :** P3
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-173, US-031
- **Branche / PR :** `us/US-175-logo-pages-publiques`

## Récit

**En tant que** spectateur, **je veux** voir le logo du club organisateur sur l'accueil public et le suivi en direct,
**afin de** reconnaître la compétition.

Maquette : planche 55 (`docs/maquettes/club-organisateur/ClubOrganisateur.html`).

## Critères d'acceptation

**CA-1 — Accueil public**
- **Étant donné** une manifestation (ou une compétition seule) publiée avec un logo
- **Quand** l'accueil public s'affiche
- **Alors** le logo se place devant son nom.

**CA-2 — Suivi en direct**
- **Étant donné** une épreuve publiée dont la compétition ou la manifestation a un logo
- **Quand** son suivi en direct s'affiche
- **Alors** le logo se place dans son en-tête, devant le nom de l'épreuve.

**CA-3 — Sans logo**
- **Étant donné** aucun logo
- **Quand** ces pages s'affichent
- **Alors** elles sont celles d'aujourd'hui.

## Comportement hors ligne

Comme l'affiche sur les pages publiques : le logo vient du serveur ; sans réseau, l'image manque et la page reste
lisible.

## Cas limites et erreurs

- Un logo illisible est masqué.

## Hypothèses

- Les fichiers publics des épreuves publiées (US-031) portent déjà les logos : pas de nouveau champ.

## Questions bloquantes

- —

## Notes techniques

`Accueil.svelte`, page du suivi en direct ; `fichiersEffectifs` avec la sorte `logo`.

## Suivi

| Date | Événement |
|---|---|
| 2026-11-29 | Créée ; maquette validée. |
| 2026-11-29 | Implémentée (logo propre de la manifestation ou de la compétition seule sur l'accueil public, `nomLogoPublic` pour le suivi en direct) ; en revue. |
| 2026-12-01 | Recette OK ; mergée dans `dev` ; terminée |
