# US-208 — Consulter le manuel utilisateur dans l'application, même hors ligne

- **Epic :** E13 — Aide et manuel utilisateur
- **Fonctionnalité :** hors exigences §3 (demande de l'utilisateur du 2026-12-02)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** En revue
- **Dépend de :** US-054, US-046
- **Branche / PR :** us/US-208-socle-manuel

## Récit

**En tant qu'**organisateur, **je veux** un manuel intégré à l'application, avec un sommaire et des chapitres, **afin d'**apprendre à m'en servir sans document externe, y compris en salle sans réseau.

Maquette : planche 66 (`docs/maquettes/aide/66-manuel.png`), panneau A.

## Critères d'acceptation

**CA-1 — Page « Aide »**
- **Étant donné** un organisateur connecté
- **Quand** il ouvre `/aide`
- **Alors** il voit l'entête, le fil d'Ariane « ⌂ › Aide », le sommaire groupé (Préparer, Dérouler, Diffuser et hors
  ligne, Administrer, Arbitres) et le chapitre « Premiers pas ».

**CA-2 — Lire un chapitre**
- **Quand** il choisit un chapitre du sommaire
- **Alors** l'adresse devient `/aide/<chapitre>`, le chapitre est surligné dans le sommaire, le fil d'Ariane devient
  « ⌂ › Aide › <chapitre> », et le bas du chapitre propose le précédent et le suivant.

**CA-3 — « Comment ça s'organise » devient un chapitre**
- **Alors** l'aide de l'US-046 est le chapitre `/aide/organisation` ; l'ancienne adresse `/creer/aide` et le lien de
  « Que voulez-vous créer ? » y mènent.

**CA-4 — Smartphone**
- **Alors** sur un écran étroit, le sommaire passe au-dessus du chapitre (repliable) ; la page ne défile jamais en largeur.

**CA-5 — Conforme à la planche 66, panneau A**

## Comportement hors ligne

Le manuel (textes et captures) fait partie de l'application installée : il se lit sans réseau, testé par un E2E réseau coupé. Les vidéos font exception (US-217).

## Cas limites et erreurs

- Chapitre inconnu (`/aide/xyz`) : retour au sommaire avec « Ce chapitre n'existe pas. »
- Le manuel ne demande pas de connexion pour les chapitres publics (guide de l'arbitre, US-215).

## Hypothèses

- Pas de recherche dans le manuel pour cette version : le sommaire suffit (une quinzaine de chapitres).
- Contenu en français seulement ; la structure permet une traduction plus tard (E12).

## Questions bloquantes

- Aucune.

## Notes techniques

- Contenu en Markdown, un fichier par chapitre (`app/src/manuel/fr/<chapitre>.md`), converti au build ; pas de HTML libre.
- Captures dans `app/public/manuel/captures/` (WebP), précachées par la PWA ; budget de poids à surveiller (< 5 Mo).
- Impacte US-046 (page `/creer/aide` remplacée par le chapitre).

## Suivi

| Date | Événement |
|---|---|
| 2026-12-02 | Créée (spécification de l'Epic E13) ; planche 66 et hypothèses validées par l'utilisateur. Prête. |
| 2026-12-02 | Implémentée sur `us/US-208-socle-manuel` : page `/aide` et `/aide/<chapitre>` (sommaire groupé, fil d’Ariane, précédent / suivant, sommaire repliable sur smartphone), chapitres en Markdown (`app/src/manuel/fr/`) analysés sans HTML libre, « Comment ça s’organise » devenu le chapitre `organisation` (`/creer/aide` y redirige), « ? » de l’entête renommé « Aide » et pointé sur le manuel. En revue. |
