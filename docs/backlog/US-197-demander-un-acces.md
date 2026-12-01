# US-197 — Demander un accès par le lien d'invitation et confirmer son e-mail

- **Epic :** E1 — Comptes et authentification
- **Fonctionnalité :** F1 (exigences §3)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-196, US-018, US-004
- **Branche / PR :** `us/US-197-demander-un-acces`

## Récit

**En tant que** bénévole du club qui a reçu le lien d'invitation, **je veux** demander un accès avec mon nom et mon
e-mail, **afin qu'**un administrateur me donne un rôle sans avoir à saisir mon compte lui-même.

Maquette : planche 64 « Demandes d'accès », panneaux B, C et D (`docs/maquettes/acces/64-demandes-acces.png`).

## Critères d'acceptation

**CA-1 — Le formulaire de demande**
- **Étant donné** le lien d'invitation actif du club (US-196)
- **Quand** je l'ouvre, sur un smartphone ou un PC, sans être connecté
- **Alors** la page « Demander un accès » montre un texte d'explication, les champs « Nom » et « E-mail », le bouton
  « Recevoir le lien de confirmation » et « Déjà un compte ? Se connecter ».

**CA-2 — Lien d'invitation invalide**
- **Étant donné** un lien d'invitation régénéré, désactivé, tronqué ou modifié
- **Quand** j'envoie le formulaire
- **Alors** le message « Ce lien d'invitation n'est plus valable : demandez-en un nouveau à un administrateur du club »
  s'affiche, rien n'est enregistré, et l'essai compte pour la limite par adresse IP (US-004).

**CA-3 — Lien de confirmation par e-mail**
- **Étant donné** un lien d'invitation valable et un e-mail sans compte ni demande en attente
- **Quand** j'envoie le formulaire
- **Alors** la page affiche « Vérifiez votre boîte mail » (panneau C) et un e-mail part de
  `no-reply@pessac-escrime.fr` avec le bouton « Confirmer mon adresse e-mail », le lien en clair et sa durée de
  validité (1 heure), aux couleurs de l'application (US-019 CA-7).

**CA-4 — Pas d'indice sur les comptes existants**
- **Étant donné** un e-mail qui a déjà un compte, ou déjà une demande confirmée en attente
- **Quand** j'envoie le formulaire
- **Alors** la réponse est la même qu'en CA-3 ;
- **Et** si un compte existe, l'e-mail envoyé dit « Vous avez déjà un compte » avec un lien vers « Mot de passe
  oublié » ; pour une demande en attente, aucun e-mail ne part.

**CA-5 — Confirmer son adresse**
- **Étant donné** le lien de confirmation reçu
- **Quand** je l'ouvre
- **Alors** la page « Confirmer ma demande » montre mon nom, mon e-mail et le bouton « Confirmer mon adresse e-mail »
  (l'ouverture seule ne confirme rien, panneau D) ;
- **Et** quand je clique, la page affiche « Demande transmise » : ma demande est enregistrée en attente, sans rôle, et
  je ne peux pas me connecter.

**CA-6 — Lien de confirmation à usage unique, valable 1 heure**
- **Étant donné** un lien de confirmation
- **Quand** il est utilisé une seconde fois, plus d'une heure après son envoi, ou après une nouvelle demande pour le
  même e-mail
- **Alors** il est refusé avec « Ce lien n'est plus valable : refaites une demande avec le lien d'invitation ».

**CA-7 — Limite des demandes**
- **Étant donné** 3 demandes en moins d'une heure pour un même e-mail
- **Quand** une 4e demande est faite
- **Alors** aucun e-mail ne part et la réponse reste la même (CA-4) ; chaque demande compte aussi pour la limite par
  adresse IP (US-004).

**CA-8 — Conforme à la planche 64**
- **Étant donné** la capture `docs/maquettes/acces/64-demandes-acces.png`
- **Quand** on ouvre les pages de demande et de confirmation
- **Alors** elles suivent les panneaux B, C et D ; la recette liste les écarts.

## Comportement hors ligne

La demande et la confirmation exigent le réseau : hors ligne, le bouton est grisé avec « Nécessite une connexion
internet » (comme US-019). Rien n'est gardé sur l'appareil.

## Cas limites et erreurs

- E-mail saisi avec majuscules ou espaces : normalisé (US-002). Nom : mêmes règles que la création d'un compte
  (US-007).
- Lien de confirmation ouvert sur un autre appareil que celui de la demande : il fonctionne.
- E-mail qui ne peut pas partir (US-018 CA-4) : la réponse reste la même ; l'échec est journalisé côté serveur.
- Une demande non confirmée disparaît à l'expiration de son lien (ADR-0014 : rien n'est gardé sans raison).

## Hypothèses

- Validées le 2026-12-01 : lien de confirmation de 1 heure, à usage unique ; 3 demandes par heure et par e-mail, plus
  la limite par adresse IP ; même réponse quel que soit l'e-mail, et e-mail « Vous avez déjà un compte » pour un
  compte existant.
- La page de confirmation demande un clic : certaines messageries (Outlook) ouvrent les liens d'elles-mêmes pour les
  analyser, ce qui ne doit pas confirmer à la place de la personne.
- Données gardées pour une demande : nom, e-mail, date, et l'empreinte du jeton tant qu'il n'est pas utilisé
  (ADR-0014).

## Questions bloquantes

- Aucune.

## Notes techniques

- DO `Club` : table `demandes_acces` ; routes publiques `POST /acces/demande`, `POST /acces/confirmation/apercu` (nom et e-mail de la
  demande, sans consommer le lien) et `POST /acces/confirmation`, sur le modèle de `/mot-de-passe-oublie` (protocole §9 bis). Pages publiques `/acces` et `/acces/confirmation`.

## Suivi

| Date | Événement |
|---|---|
| 2026-12-01 | Créée à la demande de l'utilisateur ; planche 64 validée |
| 2026-12-01 | Implémentée (routes publiques, e-mails, pages « Demander un accès » et « Confirmer ma demande ») ; en revue |
| 2026-12-01 | Recette sur la preview, mergée dans dev (série US-196 à US-199) ; terminée |
