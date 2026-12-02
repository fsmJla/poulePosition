# US-213 — Rédiger les chapitres « Diffuser et hors ligne » du manuel

- **Epic :** E13 — Aide et manuel utilisateur
- **Fonctionnalité :** hors exigences §3 (demande de l'utilisateur du 2026-12-02)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** En revue
- **Dépend de :** US-208, US-210
- **Branche / PR :** us/US-213-chapitres-diffuser-hors-ligne

## Récit

**En tant qu'**organisateur, **je veux** des chapitres « Diffuser et hors ligne » clairs et illustrés **afin de** diffuser l'épreuve et faire face à une coupure de réseau.

Maquette : planche 66 (`docs/maquettes/aide/66-manuel.png`), panneau A (gabarit d'un chapitre).

## Critères d'acceptation

**CA-1 — Chapitres présents**
- **Étant donné** le manuel
- **Alors** le groupe « Diffuser et hors ligne » du sommaire contient : « Écran géant et direct », « Sans internet », « Changer de PC, exporter ».

**CA-2 — Contenu d'un chapitre**
- **Alors** chaque chapitre explique le but de l'écran, puis les gestes pas à pas (actions en gras, avec les libellés
  exacts de l'interface), montre au moins une capture générée (US-210) avec sa légende, et finit par un encadré
  « Sans internet » qui dit ce qui marche hors ligne.

**CA-3 — Libellés à jour**
- **Alors** un test vérifie que chaque libellé cité en gras dans ces chapitres existe dans le catalogue de textes de
  l'interface (un bouton renommé fait échouer le test).

**CA-4 — Conforme à la planche 66, panneau A**

## Comportement hors ligne

Chapitres et captures lisibles hors ligne (US-208).

## Cas limites et erreurs

- Un chapitre qui cite un écran réservé aux administrateurs le signale (« Administrateurs »).

## Hypothèses

- Textes rédigés par Claude à partir des US et des écrans réels, relus par l'utilisateur à la recette.
- Vocabulaire du glossaire (`docs/glossaire.md`), en français seulement pour cette version.

## Questions bloquantes

- Aucune.

## Notes techniques

- Un fichier Markdown par chapitre dans le dossier du manuel (US-208).

## Suivi

| Date | Événement |
|---|---|
| 2026-12-02 | Créée (spécification de l'Epic E13) ; planche 66 et hypothèses validées par l'utilisateur. Prête. |
| 2026-12-02 | Implémentée sur `us/US-213-chapitres-diffuser-hors-ligne` : chapitres « Écran géant et direct », « Sans internet » et « Changer de PC, exporter » ; captures `resume-epreuve` (menu ⋯ ouvert), `direct` (smartphone, page publique), `ecrans` et `ecran-geant` (onglets du même navigateur). L’épreuve importée prend la main pour être publiée. Écart : l’heure « Mis à jour à » de l’écran géant vient du serveur et change d’une exécution à l’autre. En revue. |
