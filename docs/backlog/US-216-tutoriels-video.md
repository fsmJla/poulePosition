# US-216 — Enregistrer les tutoriels vidéo sous-titrés (technique)

- **Epic :** E13 — Aide et manuel utilisateur
- **Fonctionnalité :** hors exigences §3 (demande de l'utilisateur du 2026-12-02)
- **Priorité :** P2
- **Type :** technique
- **Statut :** En revue
- **Dépend de :** US-210
- **Branche / PR :** us/US-216-tutoriels-video

## Récit

**En tant que** mainteneur, **je veux** produire les tutoriels vidéo par une commande **afin de** les refaire en quelques minutes quand l'interface change.

Maquette : sans objet (produit les vidéos du manuel).

## Critères d'acceptation

**CA-1 — Une commande**
- **Quand** on lance `npm run manuel:videos`
- **Alors** Playwright déroule chaque scénario sur le club de démonstration (US-210), en mode clair, et enregistre une
  vidéo par tutoriel, avec son fichier de sous-titres.

**CA-2 — Les tutoriels**
- **Alors** six clips de 1 à 2 minutes : créer une compétition et inscrire ; de l'émargement aux poules ; la saisie
  smartphone vue de la table ; le tableau jusqu'au classement ; l'écran géant et le direct ; le guide de l'arbitre
  (format smartphone).

**CA-3 — Sous-titres**
- **Alors** chaque étape du scénario porte une phrase de sous-titre, synchronisée avec l'action, et un carton de titre
  ouvre le clip.

**CA-4 — Poids**
- **Alors** chaque clip pèse moins de 5 Mo.

## Comportement hors ligne

Sans objet : outil de développement, lancé en local.

## Cas limites et erreurs

- Un scénario qui échoue n'écrase pas la vidéo précédente.

## Hypothèses

- Pas de voix off : les sous-titres suffisent (décision de l'utilisateur du 2026-12-02).
- Format WebM (lu par Chrome, Edge, Firefox et Safari récents) ; sous-titres en piste WebVTT, traduisibles et accessibles, plutôt qu'incrustés dans l'image.
- Lancée à la main contre le serveur local, jamais en CI ni contre la preview.
- Vidéos versionnées dans le dépôt (20 à 30 Mo en tout).

## Questions bloquantes

- Aucune.

## Notes techniques

- `recordVideo` de Playwright ; ralentir les actions (`slowMo`) pour qu'elles soient lisibles.

## Suivi

| Date | Événement |
|---|---|
| 2026-12-02 | Créée (spécification de l'Epic E13) ; planche 66 et hypothèses validées par l'utilisateur. Prête. |
| 2026-12-02 | Implémentée sur `us/US-216-tutoriels-video` : `npm run manuel:videos` (projet « videos » de `playwright.manuel.config.ts`, actions ralenties), `tests/manuel/tutoriel.ts` (carton de titre, étapes sous-titrées, WebVTT, recompression VP9 par le ffmpeg de Playwright, refus au-delà de 5 Mo, fichiers remplacés seulement en cas de succès) et six clips : creer-competition, emargement-poules, saisie-table, guide-arbitre (smartphone), tableau, ecran-direct ; 380 à 760 Ko chacun, 3,3 Mo en tout. Écart au CA-2 : les clips durent de 25 à 50 s (pas d’allongement artificiel), à faire trancher à la recette. Test des fichiers : `tests/e2e/manuel-videos.spec.ts`. En revue. |
