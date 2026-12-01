# US-196 — Partager un lien d'invitation pour demander un accès

- **Epic :** E1 — Comptes et authentification
- **Fonctionnalité :** F1 (exigences §3)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-007
- **Branche / PR :** `us/US-196-lien-invitation`

## Récit

**En tant qu'**administrateur, **je veux** un lien d'invitation secret à partager aux bénévoles du club, **afin
qu'**ils demandent eux-mêmes un accès sans que je crée chaque compte à la main.

Maquette : planche 64 « Demandes d'accès », panneau A, bloc « Ou partagez le lien d'invitation » de la carte « Nouveau
compte » (`docs/maquettes/acces/64-demandes-acces.png`, source `docs/maquettes/acces/DemandesAcces.html`).

## Critères d'acceptation

**CA-1 — Un lien commun pour le club**
- **Étant donné** un administrateur sur la page « Comptes », en ligne
- **Quand** la page s'ouvre
- **Alors** la carte « Nouveau compte » montre, sous le formulaire, « Ou partagez le lien d'invitation », le lien du
  club (`<application>/acces#<jeton>`), un bouton « Copier le lien » et un menu « ⋯ » (« Régénérer le lien »,
  « Désactiver le lien ») ;
- **Et** le lien est créé la première fois qu'il est demandé ; il reste le même tant qu'on ne le régénère pas.

**CA-2 — Copier le lien**
- **Étant donné** le lien affiché
- **Quand** l'administrateur clique sur « Copier le lien »
- **Alors** le lien est copié dans le presse-papiers et le bouton affiche « Lien copié ».

**CA-3 — Régénérer le lien**
- **Étant donné** un lien qui a circulé trop loin
- **Quand** l'administrateur choisit « Régénérer le lien » dans le menu « ⋯ »
- **Alors** un nouveau lien remplace l'ancien, qui ne permet plus de demander un accès.

**CA-4 — Désactiver le lien**
- **Étant donné** le lien affiché
- **Quand** l'administrateur choisit « Désactiver le lien »
- **Alors** plus aucun lien ne permet de demander un accès ; le bloc affiche « Aucun lien d'invitation actif » et un
  bouton « Créer un lien d'invitation », qui en tire un nouveau.

**CA-5 — Réservé aux administrateurs**
- **Étant donné** un organisateur connecté
- **Quand** il appelle les routes du lien d'invitation
- **Alors** le serveur répond `403`, comme pour les autres routes des comptes (US-007 CA-6).

**CA-6 — Conforme à la planche 64**
- **Étant donné** la capture `docs/maquettes/acces/64-demandes-acces.png`
- **Quand** on ouvre la page « Comptes »
- **Alors** le bloc du lien d'invitation suit le panneau A ; la recette liste les écarts.

## Comportement hors ligne

Comme le reste de la page « Comptes » (US-007) : le lien se lit et se change en ligne seulement. Hors ligne, le bloc
affiche « Nécessite une connexion internet » et ses boutons sont grisés.

## Cas limites et erreurs

- Deux administrateurs régénèrent le lien en même temps : le dernier l'emporte ; chacun voit le lien renvoyé par le
  serveur.
- Presse-papiers refusé par le navigateur : le lien reste affiché et sélectionnable pour une copie à la main.

## Hypothèses

- Validées le 2026-12-01 : un lien commun au club (pas d'invitation par personne), valable jusqu'à ce qu'on le
  régénère ou le désactive.
- Le jeton (256 bits) est dans le fragment du lien (`#`), comme celui d'US-019 : il n'est jamais envoyé à un
  hébergeur ni dans un en-tête `Referer`. Le serveur le garde en clair (comme le jeton d'un écran, US-133) pour pouvoir
  le réafficher à l'administrateur.

## Questions bloquantes

- Aucune.

## Notes techniques

- DO `Club` : table `invitation` (une ligne au plus) ; routes `GET`, `POST` (régénérer), `DELETE` (désactiver)
  `/acces/invitation`, réservées aux administrateurs (protocole §9 bis). La page de demande (US-197) l'utilise.

## Suivi

| Date | Événement |
|---|---|
| 2026-12-01 | Créée à la demande de l'utilisateur (demande d'accès par lien magique) ; planche 64 validée |
| 2026-12-01 | Implémentée (route, DO Club, bloc de la page « Comptes ») ; en revue |
| 2026-12-01 | Recette sur la preview, mergée dans dev (série US-196 à US-199) ; terminée |
