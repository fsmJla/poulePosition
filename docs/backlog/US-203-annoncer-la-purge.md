# US-203 — Annoncer la purge 30 jours avant et permettre de purger plus tôt

- **Epic :** E11 — Journal et données personnelles
- **Fonctionnalité :** purge à 1 an (exigences §4), ADR-0014
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-201, US-041, US-042
- **Branche / PR :** us/US-203-annoncer-la-purge

## Récit

**En tant qu'**organisateur, **je veux** voir les compétitions qui seront purgées dans les 30 jours **afin d'**exporter
leurs résultats à temps ; **en tant qu'**administrateur, **je veux** pouvoir les purger tout de suite.

Maquette : planche 65, panneau A (`docs/maquettes/donnees/65-purge-journal.png`). Même style que l'alerte « épreuves à
rattacher » (planche 1).

## Critères d'acceptation

**CA-1 — Bandeau**
- **Étant donné** au moins une manifestation, compétition seule ou épreuve sans rattachement dont la date de purge
  (US-201 CA-1) tombe dans les 30 jours
- **Quand** l'organisateur ouvre son accueil
- **Alors** un bandeau dit « N compétitions seront purgées d'ici 30 jours. », avec l'explication.
- **Et** sans élément concerné, il n'y a pas de bandeau.

**CA-2 — Détail**
- **Quand** il ouvre le bandeau
- **Alors** une ligne par élément donne son nom, son contenu (compétitions, épreuves), sa date, sa date de purge et
  « Ouvrir pour exporter », qui mène à sa page ; « Masquer » referme le bandeau.

**CA-3 — Purger maintenant (administrateur)**
- **Étant donné** un administrateur, en ligne
- **Quand** il choisit « Purger maintenant », puis confirme « Effacer définitivement ces N compétitions et leurs M
  épreuves ? »
- **Alors** chaque élément est supprimé avec son contenu (US-041, US-042), et le bandeau disparaît.
- **Et** un organisateur ne voit pas ce bouton.

**CA-4 — Épreuve en cours**
- **Étant donné** une épreuve encore en cours dans un élément
- **Quand** l'administrateur purge maintenant
- **Alors** les autres éléments sont purgés et le message de la suppression (US-041) nomme l'épreuve en cours ; la purge
  automatique l'effacera à sa date (US-201 CA-3).

**CA-5 — Conforme à la planche 65, panneau A**

## Comportement hors ligne

Le bandeau et son détail s'affichent hors ligne, d'après les données du PC. « Purger maintenant » est grisé avec
« Nécessite une connexion internet ».

## Cas limites et erreurs

- Une date de purge déjà passée (purge pas encore faite) : l'élément reste listé, « Purgée le » montre cette date.
- Sur smartphone, le tableau défile seul, jamais la page.

## Hypothèses

- « Purger maintenant » purge tous les éléments du bandeau ; pour un seul, la suppression avec contenu existe déjà
  (menu « ⋯ » de la manifestation ou de la compétition).
- Sur l'accueil, un élément sans aucune date (compétition seule sans épreuve, épreuve sans date) n'est pas annoncé :
  l'accueil ne connaît pas sa dernière modification. Le serveur, lui, le purge à sa date (US-201).

## Questions bloquantes

- Aucune.

## Notes techniques

- Règle `elementsAPurger(…, horizon)` de l'US-201 avec un horizon de 30 jours ; client de suppression existant.

## Suivi

| Date | Événement |
|---|---|
| 2026-12-02 | Créée (spécification de l'Epic E11), planche 65 validée |
| 2026-12-02 | Recette OK sur la preview de la PR #240 (US-201 à US-207), mergée dans `dev`. Terminée. |
