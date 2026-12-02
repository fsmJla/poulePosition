# US-209 — Ouvrir le chapitre de l'écran courant avec « ? »

- **Epic :** E13 — Aide et manuel utilisateur
- **Fonctionnalité :** hors exigences §3 (demande de l'utilisateur du 2026-12-02)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** En revue
- **Dépend de :** US-208
- **Branche / PR :** us/US-209-aide-contextuelle

## Récit

**En tant qu'**organisateur, **je veux** que « ? » m'ouvre directement l'aide de l'écran où je suis **afin de** ne pas chercher dans le sommaire.

Maquette : planche 66 (`docs/maquettes/aide/66-manuel.png`), panneau A (« ? Aide » de l'entête, chapitre « Poules » ouvert depuis les poules).

## Critères d'acceptation

**CA-1 — Chapitre de l'écran**
- **Étant donné** l'organisateur sur un écran couvert par un chapitre (poules, tableau, émargement, comptes…)
- **Quand** il choisit « ? Aide » dans l'entête
- **Alors** le chapitre de cet écran s'ouvre.

**CA-2 — Écran sans chapitre**
- **Alors** « ? Aide » ouvre « Premiers pas ».

**CA-3 — Retour**
- **Quand** il revient en arrière (navigateur ou fil d'Ariane « ⌂ »)
- **Alors** il retrouve l'écran qu'il avait quitté.

**CA-4 — Toutes les routes sont rattachées**
- **Alors** un test vérifie que chaque page de l'organisateur a un chapitre ou est explicitement rattachée à
  « Premiers pas » (une nouvelle page sans choix fait échouer le test).

## Comportement hors ligne

Identique en ligne et hors ligne (le manuel est local).

## Cas limites et erreurs

- Sur écran étroit, « ? » reste accessible par le menu de compte (US-054).

## Hypothèses

- L'infobulle et le nom accessible de « ? » deviennent « Aide » (au lieu de « Comment ça s'organise »).

## Questions bloquantes

- Aucune.

## Notes techniques

- Table de correspondance page → chapitre, à côté des routes.
- Impacte US-054 et la ligne « Point d'interrogation » du vocabulaire d'icônes (`docs/maquettes/README.md`).

## Suivi

| Date | Événement |
|---|---|
| 2026-12-02 | Créée (spécification de l'Epic E13) ; planche 66 et hypothèses validées par l'utilisateur. Prête. |
| 2026-12-02 | Implémentée sur `us/US-209-aide-contextuelle` : table `CHAPITRE_DE_LA_PAGE` typée sur toutes les pages (une page oubliée ne compile pas), « Aide » de l’entête et du menu de compte vers le chapitre de l’écran (« Premiers pas » par défaut). Vocabulaire d’icônes mis à jour. En revue. |
