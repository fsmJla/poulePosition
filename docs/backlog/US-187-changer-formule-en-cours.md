# US-187 — Changer les places tirées ou la consolante en cours d'épreuve, en voyant l'effet

- **Epic :** E6 — Tableau
- **Fonctionnalité :** F2, F10 (exigences §3)
- **Priorité :** P1
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-186 (et US-190 pour les lignes de la consolante)
- **Branche / PR :** `us/US-187-changer-formule-en-cours`

## Récit

**En tant qu'**organisateur, **je veux** décider pendant l'épreuve de faire tirer plus de places, ou d'ouvrir une
consolante, et voir avant de confirmer combien de matchs cela ajoute et combien sont à tirer tout de suite,
**afin de** m'adapter à l'humeur des tireurs et au temps déjà écoulé.

Maquette : planche 58 « Formule : changement en cours d'épreuve » (canevas « Formules de challenge »). Principes
3 et 10.

## Critères d'acceptation

**CA-1 — Bandeau d'état**
- **Étant donné** une épreuve en cours
- **Quand** la page Formule s'affiche
- **Alors** un bandeau (Triangle d'alerte) rappelle où en est l'épreuve (« quarts de finale 2/4, 6 matchs
  restants au tableau, commencé il y a 2 h 40 ») et qu'un changement s'applique aux matchs pas encore tirés.

**CA-2 — Option actuelle et écarts**
- **Étant donné** la carte « Places et consolante »
- **Quand** elle s'affiche en cours d'épreuve
- **Alors** l'option en vigueur porte l'étiquette « formule actuelle », et chaque autre option donne l'écart en
  matchs (« +4 matchs », « −1 match ») et, si des tireurs sont déjà éliminés, combien de matchs seraient à tirer
  tout de suite.

**CA-3 — Confirmer en voyant l'effet**
- **Étant donné** un changement des places tirées, de la consolante ou des touches de classement
- **Quand** l'organisateur choisit « Enregistrer la formule »
- **Alors** une carte « Confirmer le changement de formule » liste l'effet : matchs de classement ajoutés ou
  retirés (avec les places concernées), matchs de consolante, matchs à tirer tout de suite, touches des nouveaux
  matchs, et « Matchs restants : 6 → 17 » avec les pistes libres ;
- **Et** « Confirmer le changement » écrit `FormuleModifiee` ; « Annuler » ne change rien.

**CA-4 — Option refusée**
- **Étant donné** une réduction impossible (US-185 CA-8, US-189 : un match concerné est réglé)
- **Quand** la carte s'affiche
- **Alors** l'option est désactivée, avec sa raison dessous (« Les places 5 à 8 ont déjà un match tiré »).

**CA-5 — Effet immédiat**
- **Étant donné** la confirmation
- **Quand** l'organisateur ouvre l'étape « Tableau »
- **Alors** les nouveaux matchs y sont (US-188, US-190), ceux à tirer tout de suite prêts à être appelés.

**CA-6 — Conforme à la planche 58**
- **Étant donné** la capture `docs/maquettes/formules/58-formule-en-cours.png`
- **Quand** un test E2E affiche la page d'une épreuve aux quarts 2/4, avec la confirmation ouverte
- **Alors** la disposition suit la planche ; la recette liste les écarts.

## Comportement hors ligne

Entièrement sur le pilote : le calcul de l'effet et l'écriture se font sans internet. Les smartphones et l'écran
géant reçoivent les nouveaux matchs au retour du réseau (US-191). Testé en E2E hors ligne.

## Cas limites et erreurs

- Un autre PC prend la main pendant la confirmation : la page passe en lecture seule et la confirmation se ferme
  sans rien écrire (US-029).
- Changement des seules touches du tableau ou des poules : la confirmation existante d'US-028 CA-4 reste.
- Épreuve terminée : formule figée (US-028).

## Hypothèses

- « Pistes libres » vient des pistes de l'épreuve et des matchs appelés (US-112) ; s'il n'y a pas de pistes
  connues, l'information est omise.
- La confirmation est une carte dans la page, comme la confirmation actuelle d'US-028, pas une fenêtre.
- Prises pendant l'implémentation :
  - le bandeau et les écarts n'apparaissent qu'une fois le tableau créé (avant, les options se comparent à « Aucune »,
    comme sur la planche 57) ; « commencée il y a » part du lancement des poules ;
  - « Matchs restants » compte tous les matchs pas encore décidés (tableau principal, classement, consolante) ;
  - un journal importé garde ses envois en attente : le test hors ligne vérifie l'écriture locale puis la relecture.

## Questions bloquantes

- Aucune.

## Notes techniques

- Calculs d'effet dans le domaine (US-185 CA-10, US-189 CA-6). Remplace `confirmationFormule` pour ces champs.

## Suivi

| Date | Événement |
|---|---|
| 2026-12-01 | Créée |
| 2026-12-01 | Implémentée (bandeau, formule actuelle, écarts, refus, carte de confirmation) ; en revue |
| 2026-12-01 | Recette groupée OK (US-185 à US-192) ; mergée dans `dev` ; terminée |
