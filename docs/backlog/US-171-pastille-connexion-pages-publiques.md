# US-171 — Afficher la pastille « Se connecter » sur toutes les pages publiques

- **Epic :** E2 — Compétitions
- **Fonctionnalité :** F2 (exigences §3)
- **Priorité :** P3
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-157
- **Branche / PR :** `us/US-171-pastille-connexion-pages-publiques`

## Récit

**En tant que** visiteur d'une page publique (suivi en direct…), **je veux** trouver la pastille « Se connecter » en
haut à droite, comme sur l'accueil, **afin de** me connecter d'où je suis.

Maquette : pastille de l'accueil public (US-157), sans nouvel écran.

## Critères d'acceptation

**CA-1 — Pages publiques**
- **Étant donné** une page sans compte : suivi en direct, mot de passe oublié, réinitialisation du mot de passe
- **Quand** elle s'affiche
- **Alors** la pastille « Se connecter » est en haut à droite, à gauche du sélecteur de thème, et mène à la connexion.

**CA-2 — Pas sur la connexion**
- **Étant donné** la page de connexion
- **Quand** elle s'affiche
- **Alors** la pastille n'y est pas.

## Comportement hors ligne

Comme sur l'accueil (US-157) : la pastille reste affichée ; la connexion elle-même demande le réseau.

## Cas limites et erreurs

- Déjà connecté : la pastille montre l'état connecté, comme sur l'accueil.

## Hypothèses

- La saisie par smartphone (QR code) et l'écran géant ne sont pas concernés : on n'y entre pas par un compte.

## Questions bloquantes

- —

## Notes techniques

`App.svelte` : la pastille passe dans `BarreOutils` des pages concernées.

## Suivi

| Date | Événement |
|---|---|
| 2026-11-29 | Créée (retour de l'utilisateur). |
| 2026-11-29 | Implémentée (`BarreOutils` porte la pastille : accueil, suivi en direct, mot de passe oublié, réinitialisation) ; en revue. |
| 2026-11-29 | Terminée : mergée dans `dev` à la demande de l'utilisateur ; recette détaillée reportée sur `dev`. |
