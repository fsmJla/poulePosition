# US-202 — Purger aussi les copies d'un PC resté hors ligne

- **Epic :** E11 — Journal et données personnelles
- **Fonctionnalité :** purge à 1 an (exigences §4), ADR-0014
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-201
- **Branche / PR :** us/US-202-purge-sur-le-pc

## Récit

**En tant que** responsable des données, **je veux** qu'un PC efface lui-même ses copies d'épreuves trop anciennes
**afin qu'**un PC qui ne se reconnecte plus ne garde pas des tireurs au-delà d'un an.

Maquette : sans objet (le PC avertit par le bandeau de l'US-203).

## Critères d'acceptation

**CA-1 — Effacement local**
- **Étant donné** un PC qui a la copie d'une épreuve dont la date de purge (US-201 CA-1, d'après ce que le PC connaît)
  est atteinte
- **Quand** l'application démarre, en ligne ou non
- **Alors** la copie locale (journal, ligne locale, envois en attente) est effacée, comme une épreuve supprimée.

**CA-2 — Sans internet**
- **Étant donné** un PC hors ligne
- **Alors** CA-1 s'applique quand même.

**CA-3 — Rien de trop tôt**
- **Étant donné** une copie dont la date de purge n'est pas atteinte
- **Alors** elle reste.

## Comportement hors ligne

C'est le cas visé : la règle ne dépend que de l'horloge et des données du PC.

## Cas limites et erreurs

- Le PC ne connaît pas la manifestation de l'épreuve (liste jamais chargée) : la date de l'épreuve sert, sinon sa
  dernière modification.

## Hypothèses

- Un PC hors ligne a été prévenu 30 jours avant par le bandeau de l'US-203, calculé sur ses propres données.

## Questions bloquantes

- Aucune.

## Notes techniques

- Même règle pure que l'US-201 ; effacement par le chemin de l'US-039 CA-5 (`journal.ts`).

## Suivi

| Date | Événement |
|---|---|
| 2026-12-02 | Créée (spécification de l'Epic E11) |
| 2026-12-02 | Recette OK sur la preview de la PR #240 (US-201 à US-207), mergée dans `dev`. Terminée. |
