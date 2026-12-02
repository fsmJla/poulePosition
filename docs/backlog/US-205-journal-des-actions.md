# US-205 — Enregistrer le journal des actions du club

- **Epic :** E11 — Journal et données personnelles
- **Fonctionnalité :** F17 — Journal des actions (exigences §3, §6 « Sécurité »)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-201, US-204
- **Branche / PR :** us/US-205-journal-des-actions

## Récit

**En tant qu'**administrateur, **je veux** que le serveur garde qui a fait quoi sur le club **afin de** comprendre un
incident (compte modifié, épreuve supprimée, prise de main) et de vérifier les purges.

Maquette : sans objet (la consultation est l'US-206).

## Critères d'acceptation

**CA-1 — Actions enregistrées**
- **Quand** l'une de ces actions réussit sur le serveur : connexion par mot de passe ; compte créé, modifié (nom, rôle),
  désactivé, réactivé, supprimé ; mot de passe réinitialisé par un administrateur ; demande d'accès acceptée ou
  refusée ; lien d'invitation régénéré ou désactivé ; épreuve, compétition ou manifestation supprimée ; manifestation
  archivée ou désarchivée ; prise de main d'une épreuve
- **Alors** une ligne est ajoutée : date, compte auteur (nom), action, et sa cible (nom du compte, de l'épreuve…).

**CA-2 — Actions de la purge**
- **Quand** la purge automatique efface une manifestation, une compétition, une épreuve (US-201) ou un compte (US-204)
- **Alors** une ligne « Purge automatique » nomme ce qui a été effacé.

**CA-3 — Pas de secret**
- **Alors** aucune ligne ne contient de mot de passe, de jeton ni d'adresse IP ; un échec de connexion n'est pas
  enregistré (le limiteur s'en charge).

**CA-4 — Conservation un an**
- **Étant donné** une ligne de plus d'un an
- **Quand** la purge quotidienne passe
- **Alors** elle est effacée.

**CA-5 — Lecture réservée**
- **Quand** un compte appelle `GET /journal`
- **Alors** un administrateur reçoit les lignes, de la plus récente à la plus ancienne, par pages de 50 (`avant` : la
  dernière ligne reçue) ; un organisateur reçoit `ACCES_REFUSE`.

**CA-6 — Page « Confidentialité »**
- **Alors** elle décrit le journal des actions : nom de l'auteur, action et cible, pour la sécurité, gardé un an.

## Comportement hors ligne

Sans objet : seules les actions qui passent par le serveur sont journalisées. Une saisie hors ligne est déjà tracée par
le journal de son épreuve.

## Cas limites et erreurs

- Échec d'écriture du journal : l'action elle-même n'est pas annulée.

## Hypothèses

- Le journal garde le nom de l'auteur au moment de l'action ; il n'est pas renommé avec le compte.
- Les saisies de scores ne sont pas reprises ici : le journal de chaque épreuve les trace déjà.

## Questions bloquantes

- Aucune.

## Notes techniques

- Table `journal_actions` du DO `Club` ; route `GET /journal` (docs/protocole.md).

## Suivi

| Date | Événement |
|---|---|
| 2026-12-02 | Créée (spécification de l'Epic E11) |
| 2026-12-02 | Recette OK sur la preview de la PR #240 (US-201 à US-207), mergée dans `dev`. Terminée. |
