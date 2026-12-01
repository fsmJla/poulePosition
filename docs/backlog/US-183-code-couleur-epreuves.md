# US-183 — Code couleur des épreuves sur les impressions et dans l'onglet

- **Epic :** E7 — Impressions
- **Fonctionnalité :** F11 (exigences §3)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-120, US-032, US-046
- **Branche / PR :** `us/US-183-code-couleur-epreuves`

## Récit

**En tant qu'** organisateur, **je veux** une couleur par épreuve sur toutes ses feuilles et dans l'onglet du
navigateur, **afin de** ne pas me noyer dans les feuilles de poule des nombreuses épreuves d'une compétition (idée
reprise de Belle Poule).

Maquette : canevas « Code couleur des épreuves », option B validée par l'utilisateur le 2026-11-29 (pastilles et
liseré).

## Critères d'acceptation

**CA-1 — Une couleur par épreuve**
- **Étant donné** une nouvelle épreuve (seule, ou d'un lot)
- **Quand** elle est créée
- **Alors** elle prend la couleur suivante de sa manifestation (de sa compétition seule), parmi 16 ; une épreuve sans
  couleur choisie en a une, stable, tirée de son identifiant.

**CA-2 — L'en-tête des impressions (option B)**
- **Étant donné** une impression de l'épreuve (toutes)
- **Quand** la feuille s'affiche ou s'imprime
- **Alors** elle porte un liseré à la couleur de l'épreuve sur toute la hauteur, les pastilles arme (pleine, en
  couleur), catégorie, genre, individuel ou équipes, et un petit carré à la couleur de la compétition.

**CA-3 — L'onglet du navigateur**
- **Étant donné** une page d'épreuve de l'organisateur
- **Quand** elle est ouverte
- **Alors** l'onglet s'appelle « Sabre M13 D · Poules » et son icône est une pastille aux couleurs de l'épreuve et de
  la compétition ; les pages publiques et l'écran géant gardent titre et icône habituels.

**CA-4 — Changer la couleur**
- **Étant donné** les paramètres de l'épreuve
- **Quand** l'organisateur choisit une autre couleur de la palette et enregistre
- **Alors** ses impressions et son onglet la prennent.

## Comportement hors ligne

La couleur est un paramètre du journal de l'épreuve (`ParametresModifies`) : choisie et imprimée sans réseau. La
couleur de la compétition vient de la dernière copie de la hiérarchie du club (absente si inconnue).

## Cas limites et erreurs

- Plus de 16 épreuves dans une manifestation : les couleurs se répètent.
- Couleur hors palette refusée (`COULEUR_INVALIDE`).

## Hypothèses

- Le code couleur n'est montré qu'à l'organisateur, aux arbitres et aux tireurs (feuilles imprimées) ; jamais sur
  les pages publiques ni l'écran géant.
- Imprimantes en couleur (dit par l'utilisateur).
- La couleur est enregistrée dans les paramètres de l'épreuve (pas dans `EpreuveCreee`, dont la forme est fixe).

## Notes techniques

Domaine : `Parametres.couleur`, `PALETTE_EPREUVES`, `couleurDeLEpreuve`, `couleurPourNouvelleEpreuve`. Protocole :
`couleur` dans `ParametresModifies` (le serveur doit être déployé avec l'app). App : `--epreuve-0` à `--epreuve-15`,
`identite-impression.ts`, `FeuilleImprimee`, `onglet-epreuve.ts`, page Paramètres. Tests : `epreuve.test.ts`,
`journal.test.ts` (protocole), `onglet-epreuve.test.ts`, E2E `code-couleur.spec.ts`.

## Suivi

| Date | Événement |
|---|---|
| 2026-11-29 | Maquettes proposées (options A, B, C) ; option B, toutes les impressions, 16 couleurs validées ; implémentée. |
| 2026-12-01 | Recette OK sur dev par l'utilisateur : Terminée. |
