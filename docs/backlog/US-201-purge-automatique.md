# US-201 — Purger automatiquement les compétitions un an après leur date

- **Epic :** E11 — Journal et données personnelles
- **Fonctionnalité :** purge à 1 an (exigences §4), ADR-0014
- **Priorité :** P1
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-041, US-042, US-039
- **Branche / PR :** us/US-201-purge-automatique

## Récit

**En tant que** responsable des données, **je veux** que les compétitions soient effacées un an après leur date, sans
que personne n'y pense, **afin de** tenir l'engagement de la page « Confidentialité » (US-200) et de l'ADR-0014.

Maquette : sans objet (aucun écran ; l'annonce est l'US-203).

## Critères d'acceptation

**CA-1 — Date de purge**
- **Étant donné** une manifestation, une compétition seule ou une épreuve sans rattachement
- **Alors** sa date de purge est : pour une manifestation, sa date de fin plus un an ; pour une compétition seule, la
  date de sa dernière épreuve plus un an ; pour une épreuve sans rattachement, sa date plus un an. Sans date connue, la
  date de la dernière modification sert de date.
- **Et** la date de purge est un jour calendaire (le 14/12/2025 donne le 14/12/2026 ; le 29/02/2028 donne le 01/03/2029).

**CA-2 — Purge quotidienne**
- **Étant donné** une manifestation dont la date de purge est atteinte
- **Quand** la purge quotidienne du serveur passe
- **Alors** la manifestation, ses compétitions, leurs épreuves (journaux, tireurs, résultats, publication), leurs
  fichiers joints et leurs écrans de suivi sont effacés, comme une suppression avec contenu (US-042).
- **Et** il en va de même pour une compétition seule (US-041) et pour une épreuve sans rattachement (US-039).

**CA-3 — Même une épreuve en cours**
- **Étant donné** une épreuve encore « en cours » un an après sa date (abandonnée)
- **Alors** la purge l'efface quand même : contrairement à la suppression manuelle, elle n'est pas bloquée.

**CA-4 — Copies des PC**
- **Étant donné** un PC qui a une copie d'une épreuve purgée
- **Quand** il se synchronise
- **Alors** il efface sa copie, comme pour une épreuve supprimée (US-039 CA-5), et ne peut plus la renvoyer.

**CA-5 — Par morceaux**
- **Étant donné** plus d'épreuves à purger qu'une exécution ne peut en traiter (limite de sous-requêtes, ADR-0020)
- **Alors** la purge en traite un morceau, puis reprend une minute plus tard jusqu'à la fin.

**CA-6 — Rien de trop tôt**
- **Étant donné** une compétition dont la date de purge est demain
- **Alors** elle n'est pas touchée.

## Comportement hors ligne

La purge se fait sur le serveur. Un PC hors ligne garde sa copie jusqu'à sa prochaine synchronisation, qui l'efface
(CA-4) ; un PC qui ne se reconnecte jamais purge lui-même ses copies (US-202).

## Cas limites et erreurs

- Une épreuve renvoyée par un PC après la purge est refusée (`EPREUVE_SUPPRIMEE`, pierre tombale) : elle ne revient pas.
- Une manifestation dont une compétition reçoit une épreuve pendant la purge : elle est reprise au passage suivant.
- Purge interrompue (redémarrage) : elle reprend au passage suivant, sans double effacement.

## Hypothèses

- Le jour de purge se calcule en heure de Paris ; la purge passe une fois par jour (24 h après le passage précédent).
- La purge s'exécute dans l'alarme du DO `Club` (qui purge déjà les demandes expirées), et non dans un DO
  `Competition` par compétition comme l'envisageait l'ADR-0014 : un seul réveil par jour, sur le plan gratuit.
- Les écrans géants restent (ce sont des réglages, sans donnée personnelle) ; seules leurs références aux épreuves
  purgées disparaissent avec elles.

## Questions bloquantes

- Aucune.

## Notes techniques

- Règle pure dans `paquets/domaine` (`datePurge`, `elementsAPurger`) ; réutilisée par l'US-203.
- Réutilise `supprimerEpreuves`, `supprimerManifestationEtCompetitions`, `supprimerCompetition` et `Epreuve.supprimer()`.

## Suivi

| Date | Événement |
|---|---|
| 2026-12-02 | Créée (spécification de l'Epic E11) |
| 2026-12-02 | Recette OK sur la preview de la PR #240 (US-201 à US-207), mergée dans `dev`. Terminée. |
