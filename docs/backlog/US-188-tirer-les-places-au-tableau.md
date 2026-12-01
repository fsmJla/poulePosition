# US-188 — Voir, appeler et saisir les matchs de classement dans l'étape Tableau

- **Epic :** E6 — Tableau
- **Fonctionnalité :** F10 (exigences §3)
- **Priorité :** P1
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-185, US-110, US-111, US-112, US-113, US-115
- **Branche / PR :** `us/US-188-tirer-les-places-au-tableau`

## Récit

**En tant qu'**organisateur, **je veux** retrouver les tableaux de classement à côté du tableau principal, et les
appeler, saisir et corriger comme les autres matchs, **afin de** les faire tirer sans changer mes habitudes.

Maquette : planche 59 « Tableau : places 5 à 8 et consolante » (canevas « Formules de challenge »), qui complète
la planche 11 (`docs/maquettes/deroule/11-tableau.png`). Principes 3, 5, 10.

## Critères d'acceptation

**CA-1 — Onglets des tableaux**
- **Étant donné** des places tirées au-delà de la 4e
- **Quand** l'étape « Tableau » s'affiche
- **Alors** une rangée d'onglets précède les pilules des tours : « Tableau principal », puis un onglet par tableau
  de classement (« Places 5 à 8 », « Places 9 à 16 »…), chacun avec son avancement (« 0/4 ») ;
- **Et** sans places tirées au-delà de la 4e, la rangée n'apparaît pas : l'étape reste celle de la planche 11.

**CA-2 — Tours d'un tableau de classement**
- **Étant donné** l'onglet « Places 5 à 8 »
- **Quand** il est choisi
- **Alors** les pilules montrent ses tours (« Demi-finales », « Places 5 et 6 », « Places 7 et 8 ») et l'arbre
  montre ses matchs, avec « Perdante du quart 3 » tant que le tireur n'est pas connu, et l'état de chaque match.

**CA-3 — Match pour la 3e place**
- **Étant donné** des places tirées
- **Quand** le tableau principal s'affiche
- **Alors** le match pour la 3e place reste la pilule « 3e place » du tableau principal (US-114).

**CA-4 — Appeler, saisir, corriger, retirer**
- **Étant donné** un match de classement dont les deux tireurs sont connus
- **Quand** l'organisateur le choisit
- **Alors** la carte de saisie (« Places 5 à 8 · match 1 · Piste 2 · 10 touches ») permet d'appeler (US-112), de
  saisir et corriger (US-111, US-117) et de retirer un tireur (US-113), comme au tableau ;
- **Et** le score est contrôlé avec les touches de classement (US-185 CA-3).

**CA-5 — Classement final**
- **Étant donné** des places tirées jusqu'à la 8e
- **Quand** la pilule « Classement final » s'affiche
- **Alors** les places 1 à 8 sont distinctes et la colonne « tour d'élimination » indique le match qui les a
  données (« Places 5 et 6 », « 7e place ») ; les suivantes restent classées par le rang après poules.

**CA-6 — Fin de l'épreuve**
- **Étant donné** des matchs de classement non réglés
- **Quand** l'organisateur veut terminer l'épreuve
- **Alors** l'action principale « Terminer l'épreuve » n'apparaît qu'une fois tous les matchs réglés ; la fin
  anticipée du menu « ⋯ » (US-158) compte les matchs de classement dans les matchs non tirés.

**CA-7 — Saisies reçues**
- **Étant donné** une saisie d'un smartphone pour un match de classement
- **Quand** elle arrive
- **Alors** elle apparaît dans le journal des saisies reçues (US-119) avec le nom du tableau.

**CA-8 — Conforme à la planche 59**
- **Étant donné** la capture `docs/maquettes/formules/59-tableau-places.png`
- **Quand** un test E2E affiche l'onglet « Places 5 à 8 » à 1360 px
- **Alors** la disposition suit la planche ; la recette liste les écarts.

## Comportement hors ligne

Comme le tableau (US-110 à US-113) : tout se fait sur le pilote sans internet. Testé en E2E hors ligne.

## Cas limites et erreurs

- Onglet d'un tableau de classement retiré par une réduction (US-185 CA-8) : l'étape revient au tableau principal.
- Smartphone de l'organisateur (390 px) : les onglets défilent horizontalement dans leur rangée, sans défilement
  de la page.

## Hypothèses

- Les onglets ajoutés par cette US servent aussi à la consolante (US-190).
- Prises pendant l'implémentation :
  - les tours d'un tableau de classement se nomment par leurs places (« Places 5 à 8 », « Places 5 et 6 », « Places 7
    et 8 ») ; la planche disait « Demi-finales » pour le premier ;
  - l'onglet choisi n'est pas gardé dans l'adresse (comme le tour choisi aujourd'hui) ;
  - la pilule « Classement final » reste dans l'onglet « Tableau principal ».

## Questions bloquantes

- Aucune.

## Notes techniques

- `app/src/pages/Tableau.svelte` et ses composants ; le choix de l'onglet se garde dans l'adresse
  (`?tableau=places-5-8`).

## Suivi

| Date | Événement |
|---|---|
| 2026-12-01 | Créée |
| 2026-12-01 | Implémentée (onglets des tableaux, tours et arbre des places, saisie aux touches de classement) ; en revue |
| 2026-12-01 | Recette groupée OK (US-185 à US-192) ; mergée dans `dev` ; terminée |
