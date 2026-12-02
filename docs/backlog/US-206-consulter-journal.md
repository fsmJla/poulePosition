# US-206 — Consulter le journal des actions dans « Comptes »

- **Epic :** E11 — Journal et données personnelles
- **Fonctionnalité :** F17 — Journal des actions (exigences §3)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-205
- **Branche / PR :** us/US-206-consulter-journal

## Récit

**En tant qu'**administrateur, **je veux** lire le journal des actions dans la page « Comptes » **afin de** savoir qui a
fait quoi sans outil technique.

Maquette : planche 65, panneau B (`docs/maquettes/donnees/65-purge-journal.png`).

## Critères d'acceptation

**CA-1 — Carte « Journal des actions »**
- **Étant donné** un administrateur sur la page « Comptes »
- **Alors** sous la liste des comptes, la carte « Journal des actions » affiche les 50 dernières lignes : date et
  heure, « Par » (nom de l'auteur, ou « Purge automatique »), action en gras et sa cible.

**CA-2 — Afficher plus**
- **Quand** il choisit « Afficher plus »
- **Alors** les 50 lignes précédentes s'ajoutent ; le bouton disparaît quand il n'y en a plus.

**CA-3 — Journal vide**
- **Alors** la carte dit « Aucune action enregistrée. »

**CA-4 — Conforme à la planche 65, panneau B**

## Comportement hors ligne

Comme toute la page « Comptes » : elle exige le réseau (US-007).

## Cas limites et erreurs

- Sur smartphone, le tableau défile seul, jamais la page.
- Session perdue pendant la lecture : retour à la connexion, comme le reste de la page.

## Hypothèses

- Pas de filtre ni de recherche dans cette US : 50 lignes par page suffisent pour un club.

## Questions bloquantes

- Aucune.

## Notes techniques

- Textes des actions dans le catalogue (`textes.comptes.journal`).

## Suivi

| Date | Événement |
|---|---|
| 2026-12-02 | Créée (spécification de l'Epic E11), planche 65 validée |
| 2026-12-02 | Recette OK sur la preview de la PR #240 (US-201 à US-207), mergée dans `dev`. Terminée. |
