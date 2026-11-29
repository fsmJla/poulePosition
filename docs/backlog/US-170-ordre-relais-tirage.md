# US-170 — Tirer au sort l'ordre des relais : ABAB ou ABBA à deux, numéros 1 à 3 à trois

- **Epic :** E10 — Équipes
- **Fonctionnalité :** F15 (exigences §3)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-167
- **Branche / PR :** `us/US-170-ordre-relais-tirage`

## Récit

**En tant qu'** arbitre d'une rencontre par équipes, **je veux** que la préparation de la rencontre suive la règle de
la compétition (tirage au sort, puis choix de l'équipe gagnante à deux), **afin de** m'y retrouver sans réfléchir aux
numéros.

Maquette : planche 50 (avant la rencontre), avec un écart déclaré dans les Hypothèses.

## Critères d'acceptation

**CA-1 — Équipes de 2 : le gagnant du tirage choisit**
- **Étant donné** une rencontre par équipes de deux, en préparation
- **Quand** l'arbitre tire au sort (animation d'US-166)
- **Alors** l'équipe gagnante est désignée et choisit son ordre : « ABAB » ou « ABBA » ; l'autre équipe reçoit le
  complément (ABAB → CDDC, ABBA → CDCD), affiché aussitôt.

**CA-2 — Équipes de 2 : relais**
- **Étant donné** l'ordre choisi
- **Quand** la rencontre se tire
- **Alors** les relais suivent cet ordre (ABAB/CDDC : A-C, B-D, A-D, B-C ; ABBA/CDCD : A-C, B-D, B-C, A-D), de 5 en
  5 touches, puis recommencent si la rencontre en compte plus.

**CA-3 — Équipes de 3 : le tirage désigne l'équipe 1 à 3**
- **Étant donné** une rencontre par équipes de trois
- **Quand** l'arbitre tire au sort
- **Alors** l'équipe gagnante prend les numéros 1 à 3, l'autre 4 à 6, et les 9 relais suivent l'ordre de la FIE
  (3-6, 1-5, 2-4, 1-6, 3-4, 2-5, 1-4, 2-6, 3-5).

**CA-4 — Qui est A, B (ou 1, 2, 3)**
- **Étant donné** le tirage fait
- **Quand** chaque équipe donne l'ordre de ses tireurs (par défaut celui des titulaires)
- **Alors** chaque tireur affiche sa lettre (A/B, C/D) ou son numéro (1 à 6), et la rencontre peut commencer.

**CA-5 — Refaire**
- **Étant donné** le tirage fait, la rencontre pas commencée
- **Quand** l'arbitre choisit « Refaire le tirage »
- **Alors** la préparation repart du tirage.

## Comportement hors ligne

Tout se passe sur le téléphone (US-162 CA-8) : tirage, choix et ordre sont gardés et reviennent après un rechargement.

## Cas limites et erreurs

- Tirage fait hors du téléphone (à la pièce) : l'arbitre peut désigner directement l'équipe gagnante.

## Hypothèses

- Écart avec la planche 50 : l'écran se lit en étapes : 1. tirage au sort (ou désigner l'équipe gagnante), 2. (à deux)
  choix ABAB / ABBA de l'équipe gagnante, 3. ordre des tireurs de chaque équipe avec leur lettre ou leur numéro, 4.
  « Commencer la rencontre ». Le choix direct « Quelle équipe prend les numéros 1 à 3 ? » disparaît.
- La feuille de rencontre imprimée (US-153) garde l'ordre ABAB/CDDC pour les équipes de deux.

## Questions bloquantes

- —

## Notes techniques

Domaine `arbitrage.ts` : un `schema` (`'ABAB' | 'ABBA'`) dans l'état des équipes, les relais d'une rencontre à deux
calculés d'après lui ; un état gardé d'une version précédente repart en préparation (`completer`).

## Suivi

| Date | Événement |
|---|---|
| 2026-11-29 | Créée (retour de recette d'US-167 : l'alternance des équipes de deux ne suit pas la règle). |
| 2026-11-29 | Implémentée (`schema`, `choisirSchema`, `refaireTirage`, `pretACommencer`, `paireDuRelais`, `repereNumero` ; écran de préparation en étapes) ; en revue. Un état gardé d'avant reçoit un choix vide (ABAB par défaut s'il est déjà en relais). |
| 2026-11-29 | Terminée : mergée dans `dev` à la demande de l'utilisateur ; recette détaillée reportée sur `dev`. |
