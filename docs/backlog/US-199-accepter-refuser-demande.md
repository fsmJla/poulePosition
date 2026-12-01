# US-199 — Accepter ou refuser une demande d'accès

- **Epic :** E1 — Comptes et authentification
- **Fonctionnalité :** F1 (exigences §3)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-197, US-019
- **Branche / PR :** `us/US-199-accepter-refuser-demande`

## Récit

**En tant qu'**administrateur, **je veux** donner un rôle à une personne qui a demandé un accès, ou refuser sa
demande, **afin de** décider seul de qui entre dans Poule Position.

Maquette : planche 64 « Demandes d'accès », panneau A, carte « Demandes d'accès »
(`docs/maquettes/acces/64-demandes-acces.png`).

## Critères d'acceptation

**CA-1 — Les demandes en attente**
- **Étant donné** des demandes confirmées en attente (US-197 CA-5)
- **Quand** un administrateur ouvre la page « Comptes »
- **Alors** une carte « Demandes d'accès », avec leur nombre, s'affiche au-dessus de « Nouveau compte » : une ligne par
  demande (nom, e-mail, date de la demande, choix du rôle « Organisateur » par défaut, bouton « Accepter », bouton
  « ✕ » « Refuser la demande ») ;
- **Et** sans demande en attente, la carte n'apparaît pas ; les demandes n'apparaissent pas dans la liste des comptes.

**CA-2 — Accepter**
- **Étant donné** une demande en attente
- **Quand** l'administrateur choisit un rôle et clique sur « Accepter »
- **Alors** le compte est créé, actif, avec ce rôle, et apparaît dans la liste des comptes (dernière connexion
  « Jamais ») ; la demande disparaît de la carte ;
- **Et** la personne reçoit un e-mail « Votre accès à Poule Position est ouvert » avec le bouton « Choisir mon mot de
  passe », valable **7 jours**, qui ouvre la page de choix du mot de passe d'US-019 ; une fois le mot de passe choisi,
  elle est connectée et l'appareil devient connu pour la reconnexion hors ligne (US-005).

**CA-3 — Refuser**
- **Étant donné** une demande en attente
- **Quand** l'administrateur clique sur « ✕ » et confirme dans la ligne
- **Alors** la demande est supprimée, la personne reçoit un e-mail « Votre demande d'accès n'a pas été acceptée », et
  elle peut refaire une demande avec le lien d'invitation.

**CA-4 — Demande déjà traitée**
- **Étant donné** deux administrateurs sur la même demande
- **Quand** le second accepte ou refuse après le premier
- **Alors** il voit « Cette demande a déjà été traitée » et la carte se met à jour.

**CA-5 — Réservé aux administrateurs**
- **Étant donné** un organisateur connecté
- **Quand** il appelle les routes des demandes d'accès
- **Alors** le serveur répond `403` (US-007 CA-6).

**CA-6 — Conforme à la planche 64**
- **Étant donné** la capture `docs/maquettes/acces/64-demandes-acces.png`
- **Quand** on ouvre la page « Comptes » avec des demandes en attente
- **Alors** la carte suit le panneau A ; la recette liste les écarts.

## Comportement hors ligne

Comme le reste de la page « Comptes » (US-007) : les demandes se lisent et se traitent en ligne seulement. Une fois son
mot de passe choisi en ligne, la personne se reconnecte hors ligne comme tout compte (ADR-0006, US-005).

## Cas limites et erreurs

- Un compte a été créé à la main (US-007) avec le même e-mail entre-temps : « Accepter » est refusé avec « Un compte
  utilise déjà cet e-mail » ; la demande peut être refusée.
- Lien « Choisir mon mot de passe » expiré : la personne passe par « Mot de passe oublié » (US-019), qui marche pour
  son compte.
- Un compte accepté mais sans mot de passe choisi ne peut pas se connecter : il apparaît dans la liste avec la mention
  « mot de passe temporaire » (US-007) ; l'administrateur peut aussi lui donner un mot de passe temporaire (US-009).
- E-mail d'acceptation ou de refus qui ne peut pas partir : la décision est tout de même enregistrée ; l'échec est
  journalisé côté serveur.

## Hypothèses

- Validées le 2026-12-01 : rôle choisi par ligne (organisateur par défaut) ; refus = demande supprimée et e-mail de
  refus ; lien « Choisir mon mot de passe » valable 7 jours, sur la page d'US-019.
- Le refus se confirme dans la ligne, comme la désactivation d'un compte (US-008), sans boîte de dialogue du
  navigateur.

## Questions bloquantes

- Aucune.

## Notes techniques

- Routes `GET /acces/demandes`, `POST /acces/demandes/<id>/acceptation`, `DELETE /acces/demandes/<id>`, réservées aux
  administrateurs (protocole §9 bis). L'acceptation crée le compte avec un vérificateur inutilisable et un lien de
  réinitialisation de 7 jours (table `demandes_reinitialisation` d'US-019).

## Suivi

| Date | Événement |
|---|---|
| 2026-12-01 | Créée à la demande de l'utilisateur ; planche 64 validée |
| 2026-12-01 | Implémentée (routes, e-mails, carte « Demandes d'accès » de la page « Comptes ») ; en revue |
| 2026-12-01 | Recette sur la preview, mergée dans dev (série US-196 à US-199) ; terminée |
