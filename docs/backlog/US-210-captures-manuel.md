# US-210 — Générer automatiquement les captures du manuel (technique)

- **Epic :** E13 — Aide et manuel utilisateur
- **Fonctionnalité :** hors exigences §3 (demande de l'utilisateur du 2026-12-02)
- **Priorité :** P2
- **Type :** technique
- **Statut :** En revue
- **Dépend de :** US-208
- **Branche / PR :** us/US-210-captures-manuel

## Récit

**En tant que** mainteneur, **je veux** produire toutes les captures du manuel par une commande **afin qu'**elles restent fidèles à l'interface sans travail manuel.

Maquette : sans objet (produit les images du manuel).

## Critères d'acceptation

**CA-1 — Une commande**
- **Quand** on lance `npm run manuel:captures`
- **Alors** un scénario Playwright crée un club de démonstration fictif sur le serveur local, parcourt les écrans et
  écrit chaque capture déclarée par les chapitres, en mode clair, au format PC (1280 × 800) ou smartphone (390 × 844).

**CA-2 — Données fictives**
- **Alors** les captures ne montrent que des données inventées (club, tireurs, comptes), jamais de vraie personne ni
  d'e-mail réel.

**CA-3 — Captures complètes**
- **Alors** un test unitaire vérifie que chaque capture citée par un chapitre existe, et qu'aucune capture n'est orpheline.

**CA-4 — Stable**
- **Alors** deux exécutions successives produisent les mêmes images à l'œil (dates et heures figées, animations coupées).

## Comportement hors ligne

Sans objet : outil de développement, lancé en local.

## Cas limites et erreurs

- Un écran qui ne se charge pas fait échouer la commande en nommant la capture concernée.
- Le thème sombre éventuel du poste est forcé en clair pendant la capture.

## Hypothèses

- Lancée à la main (par Claude ou l'utilisateur) quand l'interface change, contre le serveur local et jamais contre la preview (quota des Durable Objects) ; pas en CI.
- Images versionnées dans le dépôt, en WebP.

## Questions bloquantes

- Aucune.

## Notes techniques

- Réutilise les aides des E2E (`tests/e2e/`) pour se connecter et créer les données.

## Suivi

| Date | Événement |
|---|---|
| 2026-12-02 | Créée (spécification de l'Epic E13) ; planche 66 et hypothèses validées par l'utilisateur. Prête. |
| 2026-12-02 | Implémentée sur `us/US-210-captures-manuel` : `npm run manuel:captures` (`playwright.manuel.config.ts`, `tests/manuel/`), serveur et app dédiés (8793 / 4283, `app/dist-manuel`), club de démonstration neuf à chaque lancement (administratrice fictive Claire Martin, domaine `.test`), horloge figée au 06/03/2027, mode clair, WebP converti par Chromium ; première capture `accueil-organisateur` citée dans « Premiers pas ». Deux lancements donnent des fichiers identiques. Captures précachées (webp). En revue. |
