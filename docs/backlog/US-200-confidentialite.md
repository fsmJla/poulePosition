# US-200 — Informer sur les données personnelles et afficher les mentions légales

- **Epic :** E11 — Journal et données personnelles
- **Fonctionnalité :** F17 (exigences §3), RGPD (exigences §6), ADR-0014
- **Priorité :** P1
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-197
- **Branche / PR :** us/US-200-confidentialite, PR #238

## Récit

**En tant que** tireur, visiteur ou personne qui demande un accès, **je veux** savoir qui traite mes données, pourquoi,
combien de temps et comment exercer mes droits **afin de** donner mes informations en confiance.

Maquette : sans planche. Page de texte publique, hors des écrans de l'organisateur : barre d'outils des pages
publiques, un titre, des sections, un lien de retour (voir Hypothèses).

## Critères d'acceptation

**CA-1 — Page publique**
- **Étant donné** un visiteur, connecté ou non, même avec un mot de passe temporaire
- **Quand** il ouvre `/confidentialite`
- **Alors** la page « Confidentialité et mentions légales » s'affiche, sans redirection.

**CA-2 — Responsable et contact**
- **Étant donné** la page ouverte
- **Alors** elle nomme le responsable des données (Julien Lameyre, à titre personnel) et l'e-mail de contact
  poule.position.escrime@gmail.com, en lien `mailto:`.

**CA-3 — Données, usages, durées, droits, mentions légales**
- **Étant donné** la page ouverte
- **Alors** elle décrit pour les tireurs, les comptes, les demandes d'accès et la sécurité : les données, leur usage et
  leur durée de conservation ; la base légale ; l'absence de cookie publicitaire et de mesure d'audience ; les
  hébergeurs ; les droits (accès, rectification, effacement, opposition, limitation) et la réclamation à la CNIL ;
  l'éditeur et les hébergeurs (Vercel, Cloudflare) avec leur adresse.

**CA-4 — Liens depuis les pages publiques**
- **Étant donné** la page de connexion, la demande d'accès, l'accueil public ou la page des spectateurs
- **Quand** le visiteur suit « Confidentialité et mentions légales »
- **Alors** la page s'ouvre.

## Comportement hors ligne

La page est statique, dans l'application : elle s'ouvre sans internet, comme les autres pages publiques.

## Cas limites et erreurs

- Sur smartphone, pas de défilement horizontal ; les adresses longues se coupent.

## Hypothèses

- Responsable et éditeur : Julien Lameyre, à titre personnel, tant que l'association n'a pas adopté l'application.
  Ils sont dans un seul fichier (`app/src/lib/responsable.ts`) : passer à l'association, c'est changer ces lignes.
  Un réglage par club (ADR-0014, multi-clubs) sera une US à part si le besoin se confirme.
- Durée des tireurs : « un an au plus après la compétition » (ADR-0014). La purge automatique à 1 an (Epic E11)
  n'est pas encore réalisée : d'ici là, elle se fait à la main.
- Base légale : l'intérêt légitime du club (RGPD art. 6.1.f).
- Sans planche : page de texte publique, pas un écran de l'organisateur (règle 9 de CLAUDE.md).

## Questions bloquantes

- Aucune.

## Notes techniques

- Textes dans `textes.confidentialite`. Route publique `confidentialite`, exemptée de la redirection du mot de passe
  temporaire.

## Suivi

| Date | Événement |
|---|---|
| 2026-12-02 | Créée et implémentée à la demande de l'utilisateur |
| 2026-12-02 | Mergée dans dev (PR #238) |
