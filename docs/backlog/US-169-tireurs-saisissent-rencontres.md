# US-169 — Laisser les tireurs saisir les rencontres par équipes quand le paramètre le permet

- **Epic :** E10 — Équipes
- **Fonctionnalité :** F8, F15 (exigences §3)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-152, US-103, US-104
- **Branche / PR :** `us/US-169-tireurs-saisissent-rencontres`

## Récit

**En tant que** tireur d'une épreuve par équipes dont l'organisateur a ouvert la saisie aux tireurs, **je veux**
saisir (ou arbitrer avec le mode arbitrage) la rencontre de mon équipe depuis le QR code des tireurs, **afin que** la
compétition avance sans arbitre équipé d'un smartphone, comme en individuel.

Maquette : planches 17, 18 et 18 bis (saisie par les tireurs), sans changement d'écran.

## Critères d'acceptation

**CA-1 — Droit des tireurs par équipes**
- **Étant donné** une épreuve par équipes avec « Saisir les scores des matchs de sa poule » coché
- **Quand** un tireur entre par le QR code des tireurs
- **Alors** il peut saisir les rencontres de son équipe et des autres équipes de sa poule, comme en individuel
  (US-104) ; le message « Score saisi par l'arbitre » n'apparaît plus.

**CA-2 — Qui êtes-vous ? par équipes**
- **Étant donné** la recherche « Qui êtes-vous ? »
- **Quand** le tireur tape son nom, ou celui de son équipe
- **Alors** il trouve son équipe (avec le nom du titulaire trouvé) et la choisit ; ses saisies sont signées au nom de
  l'équipe.

**CA-3 — La table accepte**
- **Étant donné** une saisie d'un tireur par équipes
- **Quand** elle arrive au PC pilote
- **Alors** elle est acceptée si le paramètre est coché et si la rencontre est dans la poule de son équipe ; sinon elle
  est refusée avec le motif habituel (`DROIT_RETIRE`, `HORS_POULE`).

**CA-4 — Tableau**
- **Étant donné** « Saisir les scores de ses matchs du tableau » coché
- **Quand** l'équipe du tireur a une rencontre du tableau en piste
- **Alors** il peut la saisir, comme en individuel.

## Comportement hors ligne

Inchangé (US-102) : sans réseau, la saisie est suspendue sur le téléphone ; le PC pilote continue seul.

## Cas limites et erreurs

- Paramètre décoché : les tireurs restent en lecture, par équipes comme en individuel.
- Un remplaçant cherche le nom de son équipe : la vue de saisie ne porte que les titulaires (US-167).

## Hypothèses

- Remplace US-152 CA-3 (« seuls les arbitres saisissent les rencontres »), à la demande de l'utilisateur.

## Questions bloquantes

- —

## Notes techniques

Domaine : `vueSaisie` (droits sans `&& !equipes`), `deciderSaisie` (retirer le refus des tireurs par équipes),
`chercherTireurs` (nom de l’équipe et titulaires via `membres`). Le protocole ne change pas.

## Suivi

| Date | Événement |
|---|---|
| 2026-11-29 | Créée (retour de recette : Challenge par équipes paramétré pour la saisie des tireurs). |
| 2026-11-29 | Implémentée (droits de `vueSaisie`, refus retiré de `deciderSaisie`, `chercherTireurs` par nom d'équipe ou de titulaire) ; en revue. |
| 2026-11-29 | Terminée : mergée dans `dev` à la demande de l'utilisateur ; recette détaillée reportée sur `dev`. |
