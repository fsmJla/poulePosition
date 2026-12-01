# US-198 — Prévenir les administrateurs d'une demande d'accès

- **Epic :** E1 — Comptes et authentification
- **Fonctionnalité :** F1 (exigences §3)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-197
- **Branche / PR :** `us/US-198-prevenir-administrateurs`

## Récit

**En tant qu'**administrateur, **je veux** recevoir un e-mail dès qu'une personne a confirmé sa demande d'accès,
**afin de** la traiter sans aller vérifier la page « Comptes ».

Maquette : planche 64 « Demandes d'accès », panneau E (`docs/maquettes/acces/64-demandes-acces.png`).

## Critères d'acceptation

**CA-1 — Un e-mail à chaque administrateur actif**
- **Étant donné** une demande qui vient d'être confirmée (US-197 CA-5)
- **Quand** la confirmation est enregistrée
- **Alors** chaque compte administrateur actif reçoit un e-mail « Nouvelle demande d'accès : <nom> », avec le nom et
  l'e-mail de la personne, « Son e-mail est vérifié », « Tant que vous ne lui donnez pas de rôle, cette personne n'a
  accès à rien » et le bouton « Traiter la demande », qui ouvre la page « Comptes » ;
- **Et** les organisateurs et les comptes désactivés ne reçoivent rien.

**CA-2 — L'envoi ne bloque pas la personne**
- **Étant donné** un e-mail aux administrateurs qui ne peut pas partir (US-018 CA-4)
- **Quand** la demande est confirmée
- **Alors** la personne voit tout de même « Demande transmise » ; l'échec est journalisé côté serveur et la demande
  reste visible dans la page « Comptes » (US-199).

**CA-3 — Conforme à la planche 64**
- **Étant donné** la capture `docs/maquettes/acces/64-demandes-acces.png`
- **Quand** on ouvre l'e-mail dans une messagerie
- **Alors** il suit le panneau E, aux couleurs des e-mails d'US-019 (CA-7), avec une version texte.

## Comportement hors ligne

Sans objet : l'e-mail part du serveur au moment de la confirmation, qui exige le réseau (US-197).

## Cas limites et erreurs

- Un seul e-mail par demande confirmée : un lien de confirmation déjà utilisé ne renvoie rien (US-197 CA-6).
- Le lien « Traiter la demande » ouvre l'application de production, ou la preview d'où vient la demande, comme le lien
  d'US-019 ; un administrateur non connecté passe d'abord par la connexion.

## Hypothèses

- Validée le 2026-12-01 : tous les administrateurs actifs sont prévenus (pas d'adresse fixe).

## Questions bloquantes

- Aucune.

## Notes techniques

- Gabarit `courrielNouvelleDemande` (`serveur/src/gabarits.ts`), envoyé après la réponse (`waitUntil`).

## Suivi

| Date | Événement |
|---|---|
| 2026-12-01 | Créée à la demande de l'utilisateur ; planche 64 validée |
| 2026-12-01 | Implémentée (e-mail à chaque administrateur actif à la confirmation) ; en revue |
| 2026-12-01 | Recette sur la preview, mergée dans dev (série US-196 à US-199) ; terminée |
