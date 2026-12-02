# US-217 — Regarder les tutoriels vidéo dans le manuel

- **Epic :** E13 — Aide et manuel utilisateur
- **Fonctionnalité :** hors exigences §3 (demande de l'utilisateur du 2026-12-02)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** En revue
- **Dépend de :** US-208, US-216
- **Branche / PR :** us/US-217-videos-dans-manuel

## Récit

**En tant qu'**organisateur ou arbitre, **je veux** regarder le tutoriel d'un chapitre sans quitter le manuel **afin de** voir les gestes en situation.

Maquette : planche 66 (`docs/maquettes/aide/66-manuel.png`), panneaux A, B2 et C.

## Critères d'acceptation

**CA-1 — Lecteur dans le chapitre**
- **Étant donné** un chapitre qui a un tutoriel
- **Alors** un lecteur vidéo s'affiche avec l'image d'une capture comme aperçu, la durée, et la légende « Tutoriel
  vidéo : … (N min, sous-titré) ».

**CA-2 — Sous-titres activés**
- **Quand** la lecture démarre
- **Alors** les sous-titres français s'affichent par défaut ; on peut les couper (« CC »).

**CA-3 — Sans internet**
- **Étant donné** l'appareil hors ligne
- **Alors** à la place du lecteur : « Tutoriel vidéo disponible avec internet. Le texte et les captures de ce chapitre
  restent lisibles hors ligne. »

**CA-4 — Conforme à la planche 66, panneaux A, B2 et C**

## Comportement hors ligne

Vidéos lues en ligne seulement (non précachées, décision du 2026-12-02) ; message du CA-3 hors ligne.

## Cas limites et erreurs

- Pas de lecture automatique.
- Réseau perdu pendant la lecture : la vidéo s'arrête, le message du CA-3 apparaît.

## Hypothèses

- Les vidéos sont servies par Vercel avec l'application (fichiers statiques, plan gratuit).

## Questions bloquantes

- Aucune.

## Notes techniques

- Exclure `manuel/videos/` du précache du service worker.

## Suivi

| Date | Événement |
|---|---|
| 2026-12-02 | Créée (spécification de l'Epic E13) ; planche 66 et hypothèses validées par l'utilisateur. Prête. |
| 2026-12-02 | Implémentée sur `us/US-217-videos-dans-manuel` : bloc Markdown `![légende](video:nom?apercu=capture)`, composant `TutorielVideo` (aperçu, contrôles, sous-titres français `default`, jamais de lecture automatique ; sans réseau ou réseau perdu, message de la planche 66 panneau C, le lecteur revient avec le réseau), six vidéos placées dans leurs chapitres, non précachées. En revue. |
