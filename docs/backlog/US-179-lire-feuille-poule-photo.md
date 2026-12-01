# US-179 — Lire une feuille de poule photographiée sur le téléphone de l'arbitre

- **Epic :** E5 — Saisie smartphone
- **Fonctionnalité :** F8 (exigences §3)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-098, US-099, US-177
- **Branche / PR :** `us/US-179-lire-feuille-poule-photo`

## Récit

**En tant qu'** arbitre, **je veux** photographier la feuille de poule remplie à la main et que les scores soient lus
automatiquement, **afin de** ne pas les ressaisir un par un.

Maquette : écran du téléphone sans planche (« Feuille de la poule N ») ; voir les Hypothèses.

## Critères d'acceptation

**CA-1 — Photographier la feuille**
- **Étant donné** l'arbitre sur sa piste, la poule en cours, la saisie permise
- **Quand** il choisit « Photographier la feuille de la poule N »
- **Alors** l'appareil photo s'ouvre (ou une photo se choisit) et la feuille est lue sur le téléphone ; une feuille
  illisible le dit et propose de reprendre la photo.

**CA-2 — Les scores lus**
- **Étant donné** la photo lue
- **Quand** l'écran de vérification s'affiche
- **Alors** chaque match, dans l'ordre de la feuille, montre l'image de ses deux cases et le score lu, modifiable ; un
  match déjà enregistré l'indique.

**CA-3 — Les alertes**
- **Étant donné** un score lu ou corrigé
- **Quand** il est égal, dépasse les touches du match, ou ne correspond pas à la grille (touches du perdant)
- **Alors** le match est signalé ; une égalité ou des touches impossibles bloquent l'envoi.

**CA-4 — Envoi à la table**
- **Étant donné** les scores vérifiés
- **Quand** l'arbitre choisit « Envoyer les N scores à la table »
- **Alors** chacun part comme une saisie ordinaire de l'arbitre, que le PC pilote accepte ou refuse, et son statut
  s'affiche.

## Comportement hors ligne

La lecture se fait sur le téléphone, sans service en ligne (OpenCV et un réseau MNIST, gratuits). Le premier usage
charge OpenCV (10 Mo, non précaché pour ne pas alourdir l'installation). L'envoi demande la table, comme la saisie
habituelle (US-102).

## Cas limites et erreurs

- Poules individuelles à 9 touches au plus (un chiffre par case) ; pas par équipes.
- Un « 1 » avec crochet est parfois lu « 4 » : la grille le signale, l'arbitre corrige.

## Hypothèses

- Validé par un essai sur deux vraies feuilles remplies par deux personnes : 38 chiffres sur 40 lus juste ; toutes les
  erreurs (et une vraie incohérence de la feuille) signalées par la grille, une fausse alerte.
- La poule est celle en cours sur la piste de l'arbitre (pas de lecture du titre).
- Écran nouveau sans planche, sur le modèle des écrans de saisie du téléphone (planches 13 et 14).

## Notes techniques

Domaine : `scoresDeLaFeuille`, `alerteScore`. App : `lecture-feuille/` (géométrie pure, réseau MNIST en TypeScript
avec ses poids `mnist.json`, lecture OpenCV chargée par une balise de script), `LectureFeuille.svelte`. Tests :
`lecture-feuille.test.ts` (domaine), `chiffres.test.ts` (40 chiffres manuscrits réels, en vignettes sans nom),
`geometrie.test.ts`, E2E `lecture-feuille.spec.ts` (photo d'une vraie feuille dont seules les cases et la grille sont
gardées).

## Suivi

| Date | Événement |
|---|---|
| 2026-11-29 | Créée et implémentée à la demande de l'utilisateur (solution « A » : gratuite, hors ligne). |
| 2026-12-01 | Recette OK sur dev par l'utilisateur : Terminée. |
