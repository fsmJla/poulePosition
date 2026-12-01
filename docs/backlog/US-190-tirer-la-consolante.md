# US-190 — Ouvrir une consolante et la tirer

- **Epic :** E6 — Tableau
- **Fonctionnalité :** F2, F10 (exigences §3)
- **Priorité :** P1
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-189, US-186, US-188
- **Branche / PR :** `us/US-190-tirer-la-consolante`

## Récit

**En tant qu'**organisateur d'un challenge, **je veux** ouvrir une consolante pour les éliminés du premier tour
du tableau, avant ou pendant l'épreuve, puis la tirer et annoncer sa gagnante, **afin que** chacun tire davantage.

Maquette : planches 57, 58 et 60 (case « Consolante ») et planche 59 (onglet « Consolante ») du canevas
« Formules de challenge ». Principes 3, 10.

## Critères d'acceptation

**CA-1 — Activer dans la formule**
- **Étant donné** la carte « Places et consolante » de la page Formule
- **Quand** l'organisateur coche « Consolante pour les éliminées du 1er tour du tableau » et enregistre
- **Alors** `FormuleModifiee` porte `consolante: true` ; la case montre le nombre prévu d'entrants, la taille de
  son tableau et les matchs ajoutés (« 8 éliminées du tableau de 32 · tableau de 8 · +7 matchs ») ;
- **Et** l'explication rappelle qu'elle ne change pas le classement final.

**CA-2 — Sans objet**
- **Étant donné** des places tirées qui couvrent déjà le premier tour (par exemple « Toutes les places »)
- **Quand** la carte s'affiche
- **Alors** la case est désactivée, avec « Sans objet : les éliminées du 1er tour tirent déjà leurs places ».

**CA-3 — Onglet « Consolante »**
- **Étant donné** une consolante
- **Quand** l'étape « Tableau » s'affiche
- **Alors** l'onglet « Consolante » suit ceux des places (US-188 CA-1), avec son avancement ; ses pilules montrent
  ses tours, puis « Classement de la consolante ».

**CA-4 — Tirer**
- **Étant donné** un match de consolante
- **Quand** l'organisateur le choisit
- **Alors** il s'appelle, se saisit, se corrige et accepte un retrait comme au tableau (US-188 CA-4).

**CA-5 — Classement de la consolante**
- **Étant donné** la pilule « Classement de la consolante »
- **Quand** elle s'affiche
- **Alors** une table au gabarit du classement final (US-115) liste ses tireurs : place, nom, club, tour
  d'élimination dans la consolante, rang après poules ; « Provisoire » tant qu'un match reste à régler.

**CA-6 — Résumé de l'épreuve**
- **Étant donné** une épreuve terminée avec consolante
- **Quand** le Résumé s'affiche
- **Alors** sous le podium, une ligne donne la gagnante de la consolante.

**CA-7 — Conforme aux planches 57 et 59**
- **Étant donné** les captures de référence
- **Quand** un test E2E affiche la case et l'onglet « Consolante »
- **Alors** la disposition suit les planches ; la recette liste les écarts.

## Comportement hors ligne

Comme le tableau : tout se fait sur le pilote sans internet. Testé en E2E hors ligne.

## Cas limites et erreurs

- Consolante activée avant le tableau : le décompte se fait sur les présents (« Prévu : 8 éliminées du tableau
  de 32 ») et se précise à la création du tableau.
- Consolante retirée alors qu'un de ses matchs est réglé : la case est désactivée avec la raison (US-187 CA-4).

## Hypothèses

- Prises pendant l'implémentation :
  - la case dit aussi pourquoi elle est désactivée quand le premier tour a moins de deux perdants ;
  - ses tours se nomment comme au tableau (« Demies », « Finale ») ; ses matchs « Consolante · Demi-finales · match
    1 » ;
  - au Résumé, une ligne « Vainqueur de la consolante » sous le podium (texte neutre, comme le reste de l'interface).
- Le terme d'interface est « Consolante ». Le podium de l'écran géant reste celui de l'épreuve ; la gagnante de
  la consolante y apparaît par US-191.

## Questions bloquantes

- Aucune.

## Notes techniques

- Réutilise les onglets et la carte de saisie d'US-188.

## Suivi

| Date | Événement |
|---|---|
| 2026-12-01 | Créée |
| 2026-12-01 | Implémentée (case de la formule, onglet et classement de la consolante, vainqueur au Résumé) ; en revue |
| 2026-12-01 | Recette groupée OK (US-185 à US-192) ; mergée dans `dev` ; terminée |
