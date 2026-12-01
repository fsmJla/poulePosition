# US-180 — Photo de feuille de poule : la bonne poule, même après une coupure

- **Epic :** E5 — Saisie smartphone
- **Fonctionnalité :** F8 (exigences §3)
- **Priorité :** P1
- **Type :** bug
- **Statut :** Terminée
- **Dépend de :** US-179
- **Branche / PR :** `us/US-180-photo-feuille-poule-fiable`

## Récit

**En tant qu'** arbitre, **je veux** que la photo de la feuille aille toujours à la bonne poule, même si je mets du
temps à la prendre, **afin de** ne jamais mélanger les scores de deux poules.

Retours de l'essai de US-179 : appareil photo ouvert quelques secondes, puis « table déconnectée » et rien ne se passe ;
la feuille de la poule 3 photographiée depuis la poule 2 y a été lue sans rien dire.

## Critères d'acceptation

**CA-1 — La photo survit à une coupure**
- **Étant donné** l'appareil photo ouvert, la page en arrière-plan et la connexion coupée
- **Quand** l'arbitre revient avec sa photo
- **Alors** la photo est lue (le champ ne disparaît plus avec le bouton) et le téléphone se reconnecte aussitôt.

**CA-2 — La poule lue sur le QR de la feuille**
- **Étant donné** une feuille imprimée dont le QR porte sa poule (`&p=N`)
- **Quand** elle est photographiée depuis la piste d'une autre poule
- **Alors** les scores vont à la poule de la feuille, et l'arbitre en est averti ; une feuille d'une autre épreuve est
  refusée.

**CA-3 — Sans QR lisible**
- **Étant donné** un QR non lu (feuille imprimée avant cette version, photo floue)
- **Quand** la feuille est lue depuis une piste
- **Alors** l'arbitre est averti de vérifier la poule ; depuis l'accès arbitre, il choisit la poule.

**CA-4 — Photo avant le choix de la piste**
- **Étant donné** l'accès arbitre, son nom donné
- **Quand** il choisit « Photographier une feuille de poule »
- **Alors** la poule est lue sur le QR et la feuille se vérifie et s'envoie comme depuis la piste.

## Comportement hors ligne

Inchangé (US-179) : lecture du QR (jsQR, Apache-2.0) et des chiffres sur le téléphone ; l'envoi attend la table.

## Cas limites et erreurs

- Les feuilles imprimées avant cette version n'ont pas la poule dans leur QR : réimprimer, ou vérifier à la main (CA-3).

## Hypothèses

- Pas de nouvelle planche : bouton secondaire sous « Commencer » (planche 12), avertissement en orange sur l'écran de
  vérification.

## Notes techniques

Domaine : `lienQrFeuille`, `lireLienFeuille`. App : `lecture-feuille/qr.ts`, champ photo unique dans `Saisie.svelte`,
reconnexion sur `visibilitychange` (`saisie-smartphone.ts`). Tests : `acces-qr.test.ts`, `qr.test.ts`,
`saisie-smartphone.test.ts` (CA-1), E2E `lecture-feuille.spec.ts` (CA-2 à CA-4).

## Suivi

| Date | Événement |
|---|---|
| 2026-11-29 | Créée et corrigée sur retour d'essai de US-179. |
| 2026-12-01 | Recette OK sur dev par l'utilisateur : Terminée. |
