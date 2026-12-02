# US-204 — Supprimer les comptes désactivés depuis un an

- **Epic :** E11 — Journal et données personnelles
- **Fonctionnalité :** purge à 1 an (exigences §4), ADR-0014
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-007, US-201
- **Branche / PR :** us/US-204-purger-comptes-desactives

## Récit

**En tant que** responsable des données, **je veux** que le compte d'une personne partie soit supprimé un an après sa
désactivation **afin de** ne pas garder son nom et son e-mail sans raison.

Maquette : sans objet (la page « Comptes » ne change pas).

## Critères d'acceptation

**CA-1 — Date de désactivation**
- **Quand** un administrateur désactive un compte
- **Alors** la date de désactivation est retenue ; une réactivation l'efface.

**CA-2 — Suppression à un an**
- **Étant donné** un compte désactivé depuis un an
- **Quand** la purge quotidienne passe (US-201)
- **Alors** le compte est supprimé, avec sa demande de lien de mot de passe éventuelle.

**CA-3 — Comptes déjà désactivés**
- **Étant donné** un compte désactivé avant cette US (date inconnue)
- **Alors** son année court à partir de la mise en service de cette US.

**CA-4 — Le dernier administrateur**
- **Alors** la purge ne supprime jamais un compte actif ; un administrateur actif reste toujours.

**CA-5 — Page « Confidentialité »**
- **Alors** la durée de conservation des comptes dit : « Tant que le compte est actif ; un an après sa désactivation, il
  est supprimé. Il est aussi supprimé sur simple demande. »

## Comportement hors ligne

Sans objet : la purge est sur le serveur. Une session locale d'un compte supprimé est refusée à la reconnexion
(US-005).

## Cas limites et erreurs

- Un compte réactivé puis désactivé : l'année repart de la nouvelle désactivation.

## Hypothèses

- Les noms des comptes supprimés restent dans les journaux d'épreuves (« modifiée par ») jusqu'à la purge de ces
  épreuves (US-201) : ils sont purgés avec elles.

- La règle d'un an est testée dans le domaine (`comptesAPurger`) ; le test d'intégration vérifie qu'un passage de la purge
  ne touche ni un compte désactivé récemment ni un compte actif.

## Questions bloquantes

- Aucune.

## Notes techniques

- Colonne `desactive_le` dans `comptes` (migration : `actif = 0` reçoit la date de mise en service).

## Suivi

| Date | Événement |
|---|---|
| 2026-12-02 | Créée (spécification de l'Epic E11) |
| 2026-12-02 | Recette OK sur la preview de la PR #240 (US-201 à US-207), mergée dans `dev`. Terminée. |
