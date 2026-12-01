# US-186 — Régler les places tirées sur la page Formule, présentée en cartes

- **Epic :** E6 — Tableau
- **Fonctionnalité :** F2 (exigences §3)
- **Priorité :** P1
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-185
- **Branche / PR :** `us/US-186-regler-places-tirees-formule`

## Récit

**En tant qu'**organisateur d'un challenge, **je veux** choisir jusqu'à quelle place les tireurs se départagent,
et à combien de touches, en voyant combien de matchs cela ajoute, **afin de** faire tirer davantage quand le
temps le permet.

Maquette : planche 57 « Formule : réglage avant l'épreuve » et planche 60 « Smartphone : places et consolante »
(canevas « Formules de challenge », https://claude.ai/artifact/XYchsHH9qbYxnieGFZbu9U, sources et captures dans
`docs/maquettes/formules/`). Principes 1, 3, 5, 10, 13. La page Formule, aujourd'hui un formulaire centré
(US-028), passe en cartes.

## Critères d'acceptation

**CA-1 — Page en cartes**
- **Étant donné** la page Formule d'une épreuve individuelle
- **Quand** elle s'affiche
- **Alors** on y trouve, dans cet ordre : l'entête (titre, pastille du statut, formule résumée, menu « ⋯ »), la
  carte « Déroulé prévu », les cartes « Poules » et « Tableau » (touches et temps de match, US-028 et US-161), la
  carte « Places et consolante », puis l'« Historique de la formule » ;
- **Et** l'action principale « Enregistrer la formule » est seule en tiffany ; « Annuler les changements » est
  un bouton neutre.

**CA-2 — Déroulé prévu**
- **Étant donné** des inscrits présents (ou un tableau créé)
- **Quand** la carte « Déroulé prévu » s'affiche
- **Alors** elle montre les blocs de la formule reliés par des flèches (« Poules · 4 poules de 6 · 5 touches »
  → « Tableau de 32 · 24 qualifiées · 15 touches » → « Places 1 à 8 » → « Consolante ») et le total des matchs
  (« 95 matchs au total : 60 en poules, 23 au tableau, 5 de classement, 7 de consolante ») ;
- **Et** avant l'émargement, le décompte se fait sur les inscrits, avec la mention « D'après 24 inscrites ».

**CA-3 — Places tirées**
- **Étant donné** la carte « Places et consolante »
- **Quand** l'organisateur choisit une option de « Places tirées » : « Aucune », « Jusqu'à la 4e » (match pour la
  3e place), « Jusqu'à la 8e », « Jusqu'à la 16e »… « Toutes les places »
- **Alors** chaque option porte son explication et le nombre de matchs qu'elle ajoute (« +5 matchs ») ;
- **Et** seules les options utiles pour la taille du tableau sont proposées (pas « Jusqu'à la 16e » pour un
  tableau de 8) ; « Toutes les places » précise la dernière place (« jusqu'à la 24e »).

**CA-4 — Touches des matchs de classement**
- **Étant donné** la carte
- **Quand** l'organisateur règle « Touches des matchs de classement et de la consolante » (5, 10 ou 15)
- **Alors** la valeur s'enregistre avec la formule ; par défaut, la liste montre les touches du tableau.

**CA-5 — Enregistrer**
- **Étant donné** des changements sur une épreuve pas encore commencée, sur le PC pilote
- **Quand** l'organisateur choisit « Enregistrer la formule »
- **Alors** `FormuleModifiee` est écrit, la formule résumée de l'entête et du Résumé de l'épreuve est mise à jour
  (« places tirées jusqu'à la 8e »), et l'historique montre le changement (« Places tirées jusqu'à la 8e ·
  Classement et consolante en 10 touches »).

**CA-6 — Remplace la case « Match pour la 3e place »**
- **Étant donné** une épreuve dont la formule avait le match pour la 3e place
- **Quand** la page s'affiche
- **Alors** l'option « Jusqu'à la 4e » est cochée ; la case « Match pour la 3e place » n'existe plus.

**CA-7 — Lecture seule**
- **Étant donné** un PC qui n'est pas le pilote, ou une épreuve terminée ou archivée
- **Quand** la page s'affiche
- **Alors** les options sont visibles et désactivées, sans action principale (comme US-028).

**CA-8 — Smartphone**
- **Étant donné** un écran de 390 px
- **Quand** la page s'affiche
- **Alors** les cartes tiennent sur une colonne, « Poules et tableau » est repliée, et « Enregistrer la formule »
  reste visible au-dessus de la barre d'onglets, avec le nombre de matchs ajoutés.

**CA-9 — Conforme aux planches 57 et 60**
- **Étant donné** les captures `docs/maquettes/formules/57-formule.png` et `60-smartphone-formule.png`
- **Quand** un test E2E affiche la page avec 24 présentes à 1360 px puis à 390 px
- **Alors** la disposition suit les planches ; la recette liste les écarts.

## Comportement hors ligne

Comme US-028 : réglage complet sur le PC pilote sans internet (journal local), envoi au retour du réseau. Testé
en E2E hors ligne.

## Cas limites et erreurs

- Épreuve par équipes : la carte « Places et consolante » ne propose que « Aucune » et « Jusqu'à la 4e »
  (US-185, Hypothèses).
- Moins de 4 tireurs : la carte l'indique (« Pas de places à tirer avec 3 tireuses ») et n'offre que « Aucune ».
- Refus du journal : le message s'affiche sous l'option concernée.

## Hypothèses

- La carte « Déroulé prévu » est nouvelle. Elle sert à décider en voyant le volume de matchs, sans estimer de
  durée (une estimation viendra plus tard si besoin).
- Les touches de classement sont communes au match pour la 3e place, aux places 5 et suivantes et à la consolante.
- Prises pendant l'implémentation (écarts à la planche 57, déclarés) :
  - l'entête de l'épreuve (nom, pastille) vient du gabarit commun des étapes, comme pour « Paramètres » ; l'étape
    garde son titre « Formule de l’épreuve » et la formule résumée dessous ; l'historique reste en bas de page (pas
    dans le menu « ⋯ ») ;
  - les temps de match sont dans les cartes « Poules » et « Tableau » ; leur explication est sous le titre de la
    carte « Tableau » ;
  - sans inscrits, toutes les options sont proposées, sans décompte ; avec moins de 4 tireurs, une mention le dit ;
  - la consolante (case de la planche) arrive avec US-190.

## Questions bloquantes

- Aucune.

## Notes techniques

- `app/src/pages/Formule.svelte`, textes dans le catalogue. Nombre de matchs calculé par le domaine (US-185 CA-10).
- Icônes : celles que l'application emploie déjà (étape « Classement » : Liste ; « Formule » et « Tableau » : Arbre
  de tableau). Les tracés des planches ne sont qu'indicatifs.

## Suivi

| Date | Événement |
|---|---|
| 2026-12-01 | Créée |
| 2026-12-01 | Implémentée (page en cartes, déroulé prévu, places tirées, touches de classement, smartphone) ; en revue |
| 2026-12-01 | Recette groupée OK (US-185 à US-192) ; mergée dans `dev` ; terminée |
