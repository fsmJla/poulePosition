# US-172 — Renseigner le club organisateur d'une manifestation ou d'une compétition seule

- **Epic :** E2 — Compétitions
- **Fonctionnalité :** F2 (exigences §3)
- **Priorité :** P3
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-023, US-045
- **Branche / PR :** `us/US-172-club-organisateur`

## Récit

**En tant qu'** organisateur, **je veux** indiquer le club qui organise une manifestation (ou une compétition seule),
**afin que** son logo (US-173) soit nommé et que la compétition soit rattachée à son club.

Maquette : planche 52 (`docs/maquettes/club-organisateur/ClubOrganisateur.html`).

## Critères d'acceptation

**CA-1 — Champ « Club organisateur »**
- **Étant donné** la fenêtre de création ou de modification d'une manifestation, ou d'une compétition seule
- **Quand** l'organisateur tape dans « Club organisateur »
- **Alors** les clubs connus sur ce PC (clubs des tireurs des épreuves locales) commençant par ces lettres sont proposés,
  du plus représenté au moins représenté, avec leur nombre de tireurs ; un club absent de la liste peut être tapé.

**CA-2 — Enregistré, facultatif**
- **Étant donné** le champ rempli (80 caractères au plus) ou vide
- **Quand** la manifestation ou la compétition est enregistrée
- **Alors** le club est gardé par le serveur (vide : aucun club) et revient à la modification suivante.

**CA-3 — Héritage**
- **Étant donné** une compétition d'une manifestation
- **Quand** on cherche son club organisateur
- **Alors** c'est celui de sa manifestation ; la fenêtre d'une telle compétition n'a pas le champ.

## Comportement hors ligne

Comme les autres champs d'une manifestation (US-023) : la modification demande le réseau ; la liste des clubs connus
vient des épreuves gardées sur le PC, donc aussi hors ligne.

## Cas limites et erreurs

- Une manifestation d'avant cette US n'a pas de club : le champ est vide.
- Le nom n'est affiché nulle part ailleurs (décision de l'utilisateur) : il sert de nom accessible au logo.

## Hypothèses

- Les clubs connus sont ceux des tireurs inscrits dans les épreuves présentes sur ce PC.
- La fenêtre d'une compétition seule n'a pas encore le champ (le domaine, le protocole et le serveur l'acceptent) : le nom du club n'étant affiché nulle part, le logo d'une compétition seule prend son nom comme nom accessible.
- La création d'une manifestation passe par l'assistant (US-047) : le club se renseigne ensuite par « Modifier ».

## Questions bloquantes

- —

## Notes techniques

Champ facultatif `clubOrganisateur` (texte ou null) dans `DonneesManifestation` et `DonneesCompetition` ; protocole
(champ facultatif, comme `coordonnees`) et serveur à déployer avec l'application ; `docs/protocole.md` §12.

## Suivi

| Date | Événement |
|---|---|
| 2026-11-29 | Créée ; maquette « Club organisateur et logo » (planches 52 à 56) validée, sans mention « Organisé par ». |
| 2026-11-29 | Implémentée (`clubOrganisateur` facultatif, `clubsDesEpreuves`, champ et liste des clubs connus dans « Modifier la manifestation ») ; en revue. |
| 2026-12-01 | Recette OK ; mergée dans `dev` ; terminée |
