# US-215 — Consulter le guide de l'arbitre depuis le smartphone

- **Epic :** E13 — Aide et manuel utilisateur
- **Fonctionnalité :** hors exigences §3 (demande de l'utilisateur du 2026-12-02)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** En revue
- **Dépend de :** US-208, US-210
- **Branche / PR :** us/US-215-guide-arbitre

## Récit

**En tant qu'**arbitre entré par QR code, **je veux** une aide courte sur mon smartphone **afin de** saisir les scores sans demander à la table.

Maquette : planche 66 (`docs/maquettes/aide/66-manuel.png`), panneaux B1 et B2 ; écart déclaré sur la planche 13 (ajout de « ? »).

## Critères d'acceptation

**CA-1 — « ? » dans la vue de l'arbitre**
- **Étant donné** un arbitre sur les matchs de sa piste (planche 13)
- **Quand** il touche « ? » en haut de l'écran
- **Alors** le guide de l'arbitre s'ouvre au format smartphone, avec « ‹ Retour à la saisie ».

**CA-2 — Contenu**
- **Alors** le guide couvre : entrer par QR, saisir un score (boutons, « V », « Envoyer à la table »), corriger un
  score, le mode arbitrage (chrono, cartons), la saisie suspendue (revenir à la feuille papier), avec captures smartphone.

**CA-3 — Retour sans perte**
- **Quand** il revient à la saisie
- **Alors** il retrouve sa piste et la saisie en cours (score non envoyé conservé).

**CA-4 — Lien public**
- **Alors** `/aide/arbitre` s'ouvre sans compte ni QR, pour être communiqué ou imprimé à côté du QR des arbitres.

**CA-5 — Conforme à la planche 66, panneaux B1 et B2**

## Comportement hors ligne

Le guide fait partie de l'application déjà chargée par le smartphone : il reste lisible si le réseau tombe pendant la compétition (E2E réseau coupé).

## Cas limites et erreurs

- Mode arbitrage (planche 45) : pas de « ? » pendant un match, pour ne pas le quitter par erreur ; l'aide est accessible depuis la liste des matchs.

## Hypothèses

- Le guide de l'arbitre est aussi un chapitre du manuel (groupe « Arbitres ») pour l'organisateur.

## Questions bloquantes

- Aucune.

## Notes techniques

- Impacte les vues de l'arbitre (US-095 et suivantes, planche 13).

## Suivi

| Date | Événement |
|---|---|
| 2026-12-02 | Créée (spécification de l'Epic E13) ; planche 66 et hypothèses validées par l'utilisateur. Prête. |
| 2026-12-02 | Implémentée sur `us/US-215-guide-arbitre` : chapitre « Guide de l’arbitre » (groupe « Arbitres »), composant `GuideArbitre` ouvert par « ? » de l’entête de la saisie, en surimpression (« ‹ Retour à la saisie » le referme sans rien perdre ; pas de « ? » pendant la saisie d’un match, l’entête y étant masqué), et page publique `/aide/arbitre` sans compte (`CHAPITRES_PUBLICS`). Captures `arbitre-matchs` et `arbitre-saisie` sur un téléphone simulé (arbitre fictif Paul Girard). Apostrophes du manuel rendues typographiques (’). Écart : sur 390 px, l’entête de la saisie tronque davantage la marque et l’épreuve avec le « ? ». En revue. |
