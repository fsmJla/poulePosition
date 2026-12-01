# US-194 — Garder fermé le bandeau des saisies smartphone écartées

- **Epic :** E5 — Saisie smartphone
- **Fonctionnalité :** F8 (exigences §3)
- **Priorité :** P2
- **Type :** correction
- **Statut :** Terminée
- **Dépend de :** US-102
- **Branche / PR :** `us/US-194-bandeau-ecartees-reste-ferme`

## Récit

**En tant qu'**organisateur, **je veux** qu'un bandeau « saisie smartphone écartée » que j'ai fermé ne revienne pas
**afin de** ne pas le refermer à chaque fois que je reviens sur la page Poules.

Signalé par l'utilisateur (2026-12-01) : « Fermer » n'était retenu que dans la page ; le bandeau revenait à chaque
changement de page ou rechargement.

Maquette : sans objet (le bandeau d'US-102 ne change pas d'aspect).

## Critères d'acceptation

**CA-1 — Fermé, il le reste**
- **Étant donné** le bandeau des saisies écartées (US-102 CA-7), fermé avec « Fermer »
- **Quand** l'organisateur change de page, revient sur Poules ou recharge l'application sur ce PC
- **Alors** le bandeau ne revient pas.

**CA-2 — Une nouvelle saisie écartée le rouvre**
- **Étant donné** le bandeau fermé
- **Quand** une nouvelle saisie smartphone est écartée
- **Alors** le bandeau revient, avec le nombre de toutes les saisies écartées.

## Comportement hors ligne

Sans objet : l'information est gardée sur le PC (stockage du navigateur), sans réseau.

## Cas limites et erreurs

- Stockage du navigateur refusé (navigation privée) : le bandeau reste fermé jusqu'au rechargement, comme avant.
- Le choix est propre à l'épreuve et au PC ; il n'est pas écrit au journal (simple préférence d'affichage).

## Hypothèses

- « Vu » se retient par la date de la saisie écartée la plus récente au moment de fermer.

## Questions bloquantes

- Aucune.

## Notes techniques

- `app/src/lib/ecartees-vues.ts` (tests unitaires `ecartees-vues.test.ts`), `BandeauEcartees.svelte`, `Poules.svelte`.

## Suivi

| Date | Événement |
|---|---|
| 2026-12-01 | Signalée par l'utilisateur ; corrigée ; en revue |
| 2026-12-01 | Validée par l'utilisateur ; mergée dans `dev` ; terminée |
