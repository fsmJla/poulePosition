# US-193 — Présenter le fil d'Ariane en bandeau segmenté

- **Epic :** E2 — Organisation des épreuves
- **Fonctionnalité :** IHM de l'organisateur (exigences §3)
- **Priorité :** P3
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-054
- **Branche / PR :** `us/US-193-fil-ariane-bandeau`

## Récit

**En tant qu'**organisateur, **je veux** un fil d'Ariane plus sobre et mieux dessiné **afin que** le titre de la page
reprenne la vedette, tout en gardant le chemin sous les yeux.

Maquette : planche 62 « Fil d'Ariane : bandeau segmenté » (`docs/maquettes/fil-ariane/62-fil-ariane.png`), proposition E
de `docs/maquettes/fil-ariane/propositions.html`, choisie par l'utilisateur le 2026-12-01.

## Critères d'acceptation

**CA-1 — Bandeau segmenté**
- **Étant donné** une page sous l'accueil (épreuve, manifestation, comptes, profil, aide)
- **Quand** elle s'affiche
- **Alors** le fil d'Ariane est un bandeau sur fond de carte (`--surface`), bordé et arrondi, un segment par niveau
  séparé du suivant par un trait fin ;
- **Et** l'accueil est une icône maison, de nom accessible et d'infobulle « Accueil » ;
- **Et** les niveaux parents sont en texte discret, sans soulignement, teintés d'accent au survol ;
- **Et** la page courante (`aria-current="page"`) est sur fond teinté d'accent, en texte courant et en gras.

**CA-2 — Noms longs et fenêtre étroite**
- **Étant donné** des noms longs ou une fenêtre étroite (tablette ; au smartphone, le fil laisse déjà place au lien
  « Retour »)
- **Quand** le fil s'affiche
- **Alors** il tient sur une ligne dans la largeur, sans défilement horizontal : les noms se tronquent (points de
  suspension), les parents d'abord, et restent entiers en infobulle et pour les lecteurs d'écran.

**CA-3 — Conforme à la planche 62**
- **Étant donné** la capture `docs/maquettes/fil-ariane/62-fil-ariane.png`
- **Quand** on ouvre la page d'une épreuve, en clair et en sombre
- **Alors** le fil suit la planche ; la recette liste les écarts.

## Comportement hors ligne

Sans objet : le fil se construit sur l'appareil (US-054), le style ne change rien au hors ligne.

## Cas limites et erreurs

- Les niveaux, liens et noms accessibles d'US-054 ne changent pas : seule la présentation change.

## Hypothèses

- Seul le composant `FilAriane` change ; toutes les pages qui l'emploient en profitent.

## Questions bloquantes

- Aucune.

## Notes techniques

- `app/src/composants/FilAriane.svelte` ; E2E `entete.spec.ts` (CA-9 d'US-054 mis à jour) et
  `smartphone-organisateur.spec.ts`.

## Suivi

| Date | Événement |
|---|---|
| 2026-12-01 | Créée, à partir de la proposition E choisie par l'utilisateur ; implémentée ; en revue |
| 2026-12-01 | Validée par l'utilisateur ; mergée dans `dev` ; terminée |
