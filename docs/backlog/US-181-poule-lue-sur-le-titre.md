# US-181 — Photo de feuille de poule : la poule lue dans le titre imprimé

- **Epic :** E5 — Saisie smartphone
- **Fonctionnalité :** F8 (exigences §3)
- **Priorité :** P1
- **Type :** bug
- **Statut :** Terminée
- **Dépend de :** US-180
- **Branche / PR :** `us/US-181-poule-lue-sur-le-titre`

## Récit

**En tant qu'** arbitre, **je veux** que la poule soit lue dans le titre imprimé de la feuille (« Poule 3 · Piste 3 »),
**afin de** ne pas avoir à la choisir quand le QR ne la porte pas (feuilles imprimées avant US-180).

## Critères d'acceptation

**CA-1 — Le titre lu**
- **Étant donné** une feuille dont le QR ne dit pas la poule
- **Quand** elle est photographiée
- **Alors** la poule est lue dans le titre imprimé (et vérifiée avec la piste quand elle est lue) ; sinon, l'arbitre
  la confirme ou la choisit (US-180 CA-3).

## Comportement hors ligne

Lecture sur le téléphone (Tesseract.js et son modèle français « fast », Apache-2.0), chargée à la demande (environ
5 Mo, non précachés). Si elle ne peut pas se charger, l'arbitre choisit la poule.

## Cas limites et erreurs

- Titre illisible, ou poule/piste absente de l'épreuve : l'arbitre confirme ou choisit la poule.

## Hypothèses

- Essai sur les deux vraies feuilles : « Poule 2 · Piste 2 » et « Poule 3 · Piste 3 » lus, 0,7 s chacune.

## Notes techniques

Domaine : `pouleDuTitre`. App : `lecture-feuille/titre.ts`, modèle `public/ocr/fra.traineddata`. Tests :
`lecture-feuille.test.ts` (domaine), E2E `lecture-feuille.spec.ts` (photo avec titre « Poule 2 »).

## Suivi

| Date | Événement |
|---|---|
| 2026-11-29 | Créée et corrigée sur retour d'essai de US-180. |
| 2026-12-01 | Recette OK sur dev par l'utilisateur : Terminée. |
