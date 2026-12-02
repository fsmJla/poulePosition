# Maquettes de l'interface

Les maquettes validées par l'utilisateur font foi pour la **disposition, la navigation et le vocabulaire d'icônes**
des écrans. Les couleurs et les polices restent celles de la charte « Calme rétro » (US-011, `app/src/app.css`).

| Maquette | Écrans | Validée le | Canevas | Sources |
|---|---|---|---|---|
| Création des manifestations | Assistant, grille des épreuves, plan de la manifestation (US-046 à US-051) | — | https://claude.ai/artifact/Pzn3RPYfvQkfWLDPjMPknZ | — |
| **IHM de l'organisateur** | Accueil, manifestation, épreuve, mode sélection, smartphone | 2026-11-11 | https://claude.ai/artifact/2PXJVMFmMrZGxb4X9aoc4V | [`ihm/`](ihm/) |
| **Déroulé de l'épreuve** | Inscriptions, poules (constitution, ajustement, saisie), tableau, saisie sur smartphone | 2026-11-17 | https://claude.ai/artifact/Xb4Vs7ftyoEGUWXvDKJoBv | [`deroule/`](deroule/) |
| **Saisie des scores** | Afficheur et pavé à la demande : tableau et poules sur le PC, poule et tableau sur smartphone (US-117, US-118) | 2026-11-20 | https://claude.ai/artifact/8u3AY5FxxKCkULtwobhd8b | [`deroule/`](deroule/) (sources `Saisie*.dc.html`) |
| **Impressions** | Étape « Impressions » et les huit documents imprimés de l'épreuve (Epic 7, US-120 à US-128) | 2026-11-20 | https://claude.ai/artifact/G2APfbhZzKQFy4PCi2NQ3P | [`impressions/`](impressions/) |
| **Affichage en direct** | Écran géant (appel, poules, classement, tableau, podium), onglet « Écrans » de la manifestation, réglage d'un écran, spectateur sur smartphone (Epic 9, US-133 à US-138) | 2026-11-21 | https://claude.ai/artifact/XQV7W2qNRrbRHhuKQ8sEA7 | [`direct/`](direct/) |
| **Formules de challenge** | Formule en cartes (places tirées, consolante, changement en cours), onglets des tableaux, smartphone, vue « Places et consolante » de l'écran géant (US-185 à US-192) | 2026-12-01 | https://claude.ai/artifact/XYchsHH9qbYxnieGFZbu9U | [`formules/`](formules/) |

Les canevas sont privés (compte de l'utilisateur). Les dossiers `ihm/` et `deroule/` en gardent deux copies :

- **les captures `.png`**, une par planche, à la taille exacte de la planche : c'est **la référence visuelle**, à ouvrir
  avant d'implémenter un écran et à mettre à côté de la preview pendant la recette ;
- **les sources `.dc.html`** (et `canvas.json` qui les dispose) : elles ne s'ouvrent pas seules dans un navigateur
  (elles dépendent du canevas) ; elles se lisent comme du HTML pour retrouver un libellé, une structure, une icône ou
  une mesure exacte (marges, tailles, rayons).

Quand une planche change, sa capture est refaite dans le même commit.

## Maquette « IHM de l'organisateur » (2026-11-11)

### Les planches

| N° | Planche | Capture (référence visuelle) | Source | Taille | Ce qu'elle fixe |
|---|---|---|---|---|---|
| 1 | Accueil de l'organisateur | [`ihm/1-accueil.png`](ihm/1-accueil.png) | `ihm/Main.dc.html` | 1360 × 1180 | Entête, filtres, alerte « à rattacher », manifestation → compétitions → épreuves |
| 2 | Page d'une manifestation | [`ihm/2-manifestation.png`](ihm/2-manifestation.png) | `ihm/Manifestation.dc.html` | 1360 × 1000 | Fil d'Ariane, onglets, cartes de compétition, menu « ⋯ » (ouvert sur la première carte) |
| 3 | Page d'une épreuve | [`ihm/3-epreuve.png`](ihm/3-epreuve.png) | `ihm/Epreuve.dc.html` | 1360 × 1000 | Navigation par étapes, « Prochaine étape », cartes de résumé |
| 4 | Mode sélection | [`ihm/4-selection.png`](ihm/4-selection.png) | `ihm/Selection.dc.html` | 1360 × 900 | Barre d'actions sur la sélection, liste des épreuves à rattacher |
| 5 | Smartphone : accueil | [`ihm/5-smartphone-accueil.png`](ihm/5-smartphone-accueil.png) | `ihm/MobileAccueil.dc.html` | 390 × 844 | Une colonne, bouton « Créer » flottant |
| 6 | Smartphone : épreuve | [`ihm/6-smartphone-epreuve.png`](ihm/6-smartphone-epreuve.png) | `ihm/MobileEpreuve.dc.html` | 390 × 844 | Entête avec retour, barre d'onglets en bas |

Les planches 5 et 6 concernent l'organisateur sur téléphone. La saisie de l'arbitre et du tireur (E5) est dans la
maquette « Déroulé de l'épreuve » (planches 12 à 18).

### Principes (à respecter par tout nouvel écran)

1. **Trois niveaux et un fil d'Ariane.** Accueil → manifestation → épreuve. Toute page sous l'accueil affiche le fil
   d'Ariane « Accueil › manifestation › compétition › épreuve » (les niveaux qui existent). Pas de page de gestion à
   part : on gère un objet sur sa page ou sur sa ligne.
2. **Un entête unique** sur toutes les pages connectées : marque (retour à l'accueil), recherche, « Créer », « Comptes »
   (administrateurs), aide, thème (trois icônes visibles sur écran large, US-067), menu de compte. Sur un écran étroit : marque, recherche et menu de compte ; « Créer »
   devient un bouton flottant en bas à droite.
3. **Une action principale par écran**, en tiffany (`--palette-tiffany`). Les autres actions sont des boutons neutres
   ou des liens.
4. **Icône + libellé pour naviguer, icône seule pour l'universel.** La navigation (étapes, onglets, « Créer »,
   « Comptes ») porte toujours une icône et un libellé court. L'icône seule est réservée à : rechercher, modifier
   (crayon), autres actions (« ⋯ »), aide, thème, fermer, retour, et le repère « Document » d'une ligne qui porte une
   affiche ou une feuille de route (US-073, expliqué dans la légende sous la liste). Elle a toujours un nom accessible (`aria-label`) et
   une infobulle, et une cible d'au moins 44 × 44 px.
5. **Un menu « ⋯ » par objet** au lieu d'une pile de boutons. Il regroupe les actions secondaires ; l'action
   destructrice est la dernière, en rouge (`--etat-erreur`), sous un séparateur.
6. **Un seul « Supprimer… ».** Il n'y a plus deux actions « Supprimer » et « Supprimer avec son contenu… » : une seule
   action, dont la confirmation détaille ce qui sera supprimé (US-057).
7. **Les états en icônes, le statut en pastille.** Seul le statut de l'épreuve (glossaire) est une pastille de texte.
   La publication et le pilote sont des icônes d'état (tableau ci-dessous), avec un nom accessible et une légende sous
   la liste.
8. **Des noms courts dans leur contexte.** Sous sa compétition, une épreuve s'affiche « catégorie + sexe »
   (« M13 Dames ») ; son nom complet apparaît dans le fil d'Ariane, le titre de l'onglet et les confirmations.
9. **La sélection est un mode.** Les cases à cocher n'apparaissent qu'après « Sélectionner » ; une barre d'actions
   indique le nombre d'objets choisis et propose les actions par lot.
10. **Une explication, une fois.** Un message qui vaut pour toute une liste s'écrit en tête de liste, pas sur chaque
    ligne.
11. **Les étapes à venir sont visibles et grisées.** Une étape de l'épreuve qui n'est pas encore livrée (ou pas encore
    accessible) reste affichée, grisée, avec la mention « À venir » ; elle s'active à sa livraison.
12. **La couleur d'une compétition** (`--plan-*`) est un petit carré devant son nom, pas une bordure.
13. **Étroit d'abord lisible.** Chaque écran a une disposition à 390 px : une colonne, navigation de l'épreuve en barre
    d'onglets en bas (4 étapes et « Plus »).

### Vocabulaire d'icônes

Icônes au trait (24 × 24, trait 1,75, `currentColor`), dessinées en SVG dans l'application : pas de police d'icônes,
pas d'émoji. Une icône garde **le même sens partout**.

| Icône | Sens | Seule ou avec libellé |
|---|---|---|
| Plus | Créer, ajouter | Avec libellé |
| Loupe | Rechercher | Seule |
| Crayon | Modifier | Seule ou avec libellé |
| Trois points | Autres actions (menu) | Seule |
| Corbeille | Supprimer | Avec libellé (dans un menu ou une barre) |
| Œil | Publiée | État, seule |
| Œil barré | Non publiée | État, seule |
| Écran | Ce PC est le pilote | État, seule |
| Cadenas | Lecture seule (un autre PC est le pilote) | État, seule |
| Triangle d'alerte | À traiter (épreuves à rattacher, club en double dans une poule, saisie refusée…) | Avec texte |
| Calendrier | Date, informations | Avec texte |
| Repère de carte | Lieu | Avec texte |
| Document | Affiche et feuille de route | Avec libellé ; seule, repère d'une ligne de la liste (US-073) |
| Maison | Résumé de l'épreuve | Avec libellé |
| Personne et plus | Inscriptions | Avec libellé |
| Liste cochée | Émargement | Avec libellé |
| Grille | Poules | Avec libellé |
| Arbre de tableau | Tableau, formule | Avec libellé |
| Imprimante | Impressions | Avec libellé |
| Curseurs | Paramètres | Avec libellé |
| Point d'interrogation | Aide : le chapitre du manuel de l'écran courant (US-209) | Seule |
| Soleil | Thème clair (groupe de trois icônes : soleil, lune, écran, toujours visibles sur écran large, US-067) | Seule |
| Croix | Fermer, quitter un mode | Seule |
| Flèche gauche | Retour (écran étroit) | Seule |
| Chevron | Déplier, ouvrir | Seule (décorative) |
| Personnes | Comptes ; US-157 : « Se connecter » ou « Accueil de l'organisateur » (pastille de l'accueil public) | Avec libellé ; seule sur écran étroit (pastille) |
| Lune | Thème sombre (groupe de trois icônes ; avec libellé dans le menu de compte étroit) | Seule sur écran large |
| Écran (thème automatique) | Thème automatique, groupé avec Soleil et Lune ; à ne pas confondre avec « Ce PC est le pilote » | Seule sur écran large |
| Coche | Choix en cours dans un menu ; accepté, enregistré (saisie reçue, score enregistré par la table) | Seule (décorative) ; avec texte pour « enregistré » |
| Liste | Onglet « Compétitions » de la page d'une manifestation | Avec libellé |
| Quatre carrés | Onglet « Plan » de la page d'une manifestation | Avec libellé |
| Lien | « Rattacher à une compétition » (barre du mode sélection) | Avec libellé |
| Archive | Archiver, désarchiver (menu « ⋯ ») | Avec libellé |
| Télécharger | Exporter une épreuve dans un fichier (menu « ⋯ », US-034) | Avec libellé |
| Téléverser | Importer une épreuve depuis un fichier (menu « ⋯ » de la liste, US-035) | Avec libellé |
| Flèches croisées | Répartir les poules (automatique), répartir à nouveau (planches 8 et 9) | Avec libellé |
| Échange (deux flèches opposées) | Intervertir les deux tireurs d'un match, entre les cases de score (US-159) | Seule, avec nom accessible et infobulle |
| Chrono (cadran et poussoir) | « Mode arbitrage » sur la saisie smartphone (US-162, planche 44) | Avec libellé |
| Dé | « Tirer au sort la priorité », « Tirer au sort » l’alternance des équipes (US-166, US-167, planches 48 et 50) | Avec libellé |
| Poignée (six points) | Glisser pour déplacer un tireur (planche 9) | Seule, avec nom accessible |
| Lecture (triangle) | Lancer les poules (planche 9) | Avec libellé |
| Smartphone | Saisies reçues des smartphones (planche 10) | Avec libellé |
| Pause | Saisie suspendue, pilote absent (planche 16) | Avec texte |
| Avion en papier | Envoyé, en attente de la table (planches 14 et 15) | Avec texte |

Ajouter une icône à ce tableau avant de l'employer dans un écran.

### De la maquette à la charte : couleurs et mesures

Les planches sont dessinées **en thème clair, avec des couleurs écrites en dur**. L'application, elle, n'écrit aucune
couleur en dur dans ses composants (test de garde d'US-011) : chaque couleur de la maquette se traduit par la variable
de `app/src/app.css` ci-dessous. Le thème sombre n'a pas de planche : il découle des mêmes variables, et son contraste
AA est vérifié comme pour le thème clair.

| Couleur de la maquette | Emploi dans les planches | Variable de la charte |
|---|---|---|
| `#f7f4ef` | Fond de page ; texte sur l'entête | `--fond` ; `--sur-marque` |
| `#ffffff` | Cartes, lignes, menus | `--surface` |
| `#efe9e0` | Ligne de compétition, étiquettes, pastille « En préparation », survol | `--surface-2` |
| `#1c2b2a` | Texte | `--texte` |
| `#55615f` | Texte secondaire (dates, lieux, détails) | `--texte-discret` |
| `#e2dbd0` | Bordures des cartes, séparateurs | `--bordure` |
| `#7d8886` | Bordures des boutons neutres et des champs | `--bordure-champ` |
| `#2f4b4a` | Entête, filtre choisi, bandeau « Prochaine étape » | `--marque` |
| `#066f6c` | Liens, actions en texte (« + Épreuves »), étape ou onglet ouvert | `--accent` |
| `#0abab5` | Fond de l'action principale (« Créer », « Publier ») | `--palette-tiffany` |
| `#b3362f` | « Supprimer… » | `--etat-erreur` |
| `#a86b12` | Icône et bordure de l'alerte « à rattacher » | `--etat-attente` |
| `#1f7a4d` | Point « Ce PC est le pilote » | `--etat-ok` |
| `#066f6c`, `#7358a8`, `#9c5214` | Carré de couleur d'une compétition | `--plan-0` à `--plan-7`, dans l'ordre d'US-050 |

Couleurs de la maquette **sans variable aujourd'hui** : US-054 les ajoute à la charte, en clair et en sombre, avec leur
test de contraste. Aucun composant ne les écrit en dur.

| Couleur de la maquette | Emploi | Variable à créer (US-054) |
|---|---|---|
| `#0f1716` | Texte et icône posés sur l'action principale tiffany | `--sur-tiffany` |
| `#044e4c` | Lien survolé | `--accent-survol` |
| `#e3f1f0`, `#f1f8f7`, `#b9dcda` | Fonds et bordure teintés d'accent (barre du mode sélection, étape ouverte, élément coché) | `--accent-teinte`, `--accent-teinte-bordure` |
| `#dcefe5` et `#14573a` | Pastille « En cours », étiquette « Aujourd'hui » (fond et texte) | `--etat-ok-fond`, `--sur-etat-ok-fond` |
| `#fbf3e2`, `#e6cf9c`, `#8a560c` | Alerte « à rattacher » (fond, bordure sur smartphone, icône) | `--etat-attente-fond`, `--etat-attente-bordure`, `--sur-etat-attente-fond` |
| `#8d9694`, `#a3aaa8` | Étape ou onglet « À venir », grisé | `--texte-inactif` |
| `#b3362f`, `#1f7a4d` | Côtés de la piste dans la saisie smartphone : gauche rouge, droite vert (planches 14 et 15) ; US-159 : le premier appelé à droite (FIE t.22), interversion possible | `--cote-gauche`, `--cote-droit` (à créer par l'US de saisie, distincts des états erreur et ok) |

Mesures à reprendre des planches (les sources `.dc.html` donnent la valeur exacte de chaque élément) :

| Élément | Mesure |
|---|---|
| Polices | Titres en `--police-titre` (Bricolage Grotesque 700), le reste en `--police-texte` (Figtree 400 et 600) |
| Corps du texte | 16 px ; lignes de liste et boutons 15 px ; détails 14 px ; pastilles et mentions 13 px |
| Titre de page | 30 à 32 px (24 px sur smartphone) ; nom de manifestation dans une carte 19 à 21 px ; titre de carte 16 à 18 px |
| Rayons | Boutons et champs 10 px (`--rayon`) ; cartes 14 px ; pastilles et filtres en pilule (999 px) ; carré de compétition 4 px |
| Boutons | Hauteur 44 px ; icône de 20 px à gauche du libellé, écart 6 px |
| Entête | Marge intérieure 8 px × 24 px ; champ de recherche haut de 40 px, large de 440 px au plus |
| Colonne de contenu | Centrée, 1040 px au plus sur l'accueil et la manifestation ; 1240 px au plus, navigation latérale comprise, sur l'épreuve |
| Smartphone | 390 px de large, marges latérales de 16 px, barre d'onglets fixe en bas |

Une différence de quelques pixels n'est pas un écart ; un ordre, un alignement, une hiérarchie ou une couleur
différents de la capture en sont un.

### Navigation de l'épreuve

Étapes, dans l'ordre : **Résumé, Inscriptions, Émargement, Poules, Tableau, Impressions**, puis les réglages
**Formule** et **Paramètres**. À la date de la maquette, seuls Résumé, Formule et Paramètres existent ; les autres
étapes sont grisées (« À venir ») et s'activent avec leurs Epics (E3, E4, E6, E7).

### Écarts connus avec l'application au 2026-11-11

L'application existante est alignée par les US-054 à US-064 (voir `docs/backlog/README.md`). Tant qu'une US n'est
pas `Terminée`, l'écran correspondant garde son ancienne disposition.

**Livré par US-054 (entête, fil d'Ariane, icônes, menu « ⋯ ») :** l'entête commun, le fil d'Ariane, le composant d'icône,
le bouton à icône seule et le menu « ⋯ » sont en place sur les pages connectées. Restent à venir : le bouton « Créer » flottant des smartphones (US-061, d'ici là une entrée « Créer » est dans le menu de compte
étroit), la mise en page des écrans (US-055 à US-058).

**Livré par US-058 (page d'une épreuve par étapes) :** la navigation latérale (étapes à venir grisées, liste unique dans
`app/src/lib/etapes-epreuve.ts`), l'entête de l'épreuve et le Résumé en cartes.

**Livré par US-061 (smartphone de l'organisateur, planches 5 et 6) :** sous 40 rem (640 px), l'accueil tient sur une colonne
(lignes d'épreuve compactes : nom court, statut en texte, icônes d'état, chevron) avec un bouton « Créer » flottant, et la page
d'une épreuve a un entête compact (flèche de retour vers le niveau supérieur du fil, nom court, compétition et arme, « ⋯ »)
et une barre d'onglets fixe en bas (Résumé, Inscrits, Poules, Tableau, Plus). Toute cible y fait au moins 44 × 44 px.

**Livré par US-062 (recherche) :** le champ de recherche de l'entête (après la marque, sur écran large) et la loupe des smartphones, qui ouvre la barre
en pleine largeur ; résultats groupés (manifestations, compétitions, épreuves), au clavier (combobox), sur l'appareil, sans requête.

**Livré par US-033 (archivage) :** « Archiver » et « Désarchiver » sont des entrées du menu « ⋯ » d'une épreuve, d'une manifestation
et d'une ligne de l'accueil (icône « Archive », ajoutée au vocabulaire), avec une confirmation en fenêtre modale ; l'étiquette « Archivée » marque une manifestation
archivée. Aucune planche : écart déclaré dans les Hypothèses de l'US.

**Livré par US-034 (export) :** « Exporter » est une entrée du menu « ⋯ » d'une épreuve (icône « Télécharger », ajoutée au vocabulaire) ; son résultat
s'affiche dans un message sous l'entête. Aucune planche : écart déclaré dans les Hypothèses de l'US.

**Livré par US-035 (import) :** « Importer une épreuve… » est l'entrée d'un menu « ⋯ » de la liste de l'organisateur (icône « Téléverser », ajoutée
au vocabulaire) ; le résumé se confirme dans une fenêtre modale, et la reprise au retour en ligne est un bouton de la carte « Pilote » de l'épreuve.
Aucune planche : écart déclaré dans les Hypothèses de l'US.

**Livré par US-064 (prochaine étape) :** le bandeau « Prochaine étape » du Résumé, dont la règle est
`paquets/domaine/src/prochaine-etape.ts` ; chaque Epic qui livre une étape y ajoute son cas.

**Livré par US-059 (mode sélection) :** sur l'accueil, les cases n'existent que dans le mode sélection (bouton « Sélectionner »
du titre), avec une barre d'actions sous l'entête.

**Livré par US-060 (épreuves à rattacher) :** une alerte d'une ligne annonce les épreuves dont la compétition a disparu ; « Les rattacher »
ouvre leur liste (ou le mode sélection, d'office), avec un choix de compétition par ligne, et la barre du mode sélection propose
« Rattacher à une compétition » pour un lot.

**Livré par US-063 (filtres de la liste) :** sous le titre de l'accueil, quatre filtres en pilules (999 px) : « À venir et en cours » (par défaut),
« Terminées », « Archivées », « Toutes », chacun avec son nombre d'épreuves ; le filtre choisi est en `--marque`. Ils remplacent la case « Afficher les archives ».

**Livré par US-109 (créer le tableau) :** l'étape « Tableau » (icône Arbre de tableau), grisée jusqu'au lancement des poules ;
un avis tant que des matchs de poule restent à tirer, puis l'aperçu du premier tour (rangs entre parenthèses, exempts, ex aequo
signalés par un Triangle d'alerte) et l'action principale « Créer le tableau ». L'état « avant création » n'a pas de planche :
écart validé, déclaré dans l'US.

**Livré par US-110 (voir le tableau) :** les tours en pilules avec leur avancement (« terminé », « 4/8 »), le tour en cours en
`--marque` ; l'arbre (composant `ArbreTableau`) du tour choisi à la finale, quatre colonnes au plus, les matchs reliés deux
par deux par une accolade `--accent-teinte-bordure` ; l'état de chaque match en bas de sa carte. À 390 px, pilules et arbre
défilent dans leur cadre.

**Livré par US-111 (saisie du tableau sur le PC) :** la carte de saisie au-dessus de l'arbre (bordure `--accent` de 2 px) :
match, piste et heure d'appel, tireurs avec leur rang, deux champs de touches, action principale « Valider le score ». Une
égalité ouvre « Vainqueur par priorité » (deux boutons radio, bordure `--etat-attente-bordure`) : aucune planche, écart
déclaré dans l'US.

**Livré par US-112 à US-115 :** l'appel sur une piste sous la piste de la carte de saisie ; « Abandon, forfait,
exclusion… » (fenêtre `RetraitTableau`) ; la pilule « 3e place » et ce match sous la finale ; la pilule « Classement
final » (composant `ClassementFinal`, gabarit de la planche 20) avec l'action principale « Terminer l'épreuve », et la
carte « Podium » du Résumé. Aucune planche pour ces écrans : écarts déclarés dans les US.

**Livré par US-117 (retour de l'utilisateur, 2026-11-20) :** dans la carte de saisie du tableau, les deux champs de touches
sont remplacés par les boutons de score des poules (0 à N−1 et « V », 0 présélectionné) et le champ « Piste » par des
pastilles de piste (un clic appelle le match ; la proposée soulignée, les occupées en pointillés ; « Autre… » et « Retirer »
en liens).

**Livré par US-158 (déroulé assoupli) :** le menu « ⋯ » de l'étape « Tableau » propose « Créer le tableau sans attendre
la fin des poules… » et « Terminer l'épreuve sans attendre la fin du tableau… » (actions secondaires, avec confirmation) ;
un match sans score devient « Non tiré » (poules, arbre, impressions, direct). Sur la planche 8, « Première piste »
devient « Pistes » : un numéro ou une liste (« 4, 5, 10-13 »), avec la ligne « Pistes utilisées : … » dessous.

## Maquette « Déroulé de l'épreuve » (2026-11-17)

Elle prolonge la maquette « IHM de l'organisateur » (mêmes entête, fil d'Ariane, navigation par étapes, charte et
principes) et sert de base à la rédaction des US des Epics E3 (inscriptions), E4 (poules), E5 (saisie smartphone)
et E6 (tableau). Les planches poursuivent la numérotation (7 à 19 ; la planche 19, « Émargement », validée le 2026-11-17, se lit entre les planches 7 et 8). Les données sont celles d'un même exemple :
l'épreuve « M13 Dames » de sabre, 24 tireuses de 6 clubs, 4 poules de 6, puis un tableau de 32.

Comme `ihm/`, le dossier `deroule/` garde une capture `.png` par planche (la référence visuelle), les sources
`.dc.html` et `canvas.json`. Les planches 7, 8, 14 et 15 sont interactives dans le canevas ; leur capture montre
l'état initial.

### Les planches

| N° | Planche | Capture (référence visuelle) | Source | Taille | Ce qu'elle fixe |
|---|---|---|---|---|---|
| 7 | Inscriptions : saisie des tireurs | [`deroule/7-inscriptions.png`](deroule/7-inscriptions.png) | `deroule/Main.dc.html` | 1360 × 1620 | Saisie rapide en ligne (Nom, Prénom, Club proposé d'après les clubs déjà saisis, Classement facultatif, « Ajouter » ; Entrée enchaîne), alerte d'homonyme, liste filtrable triée par classement, crayon et « ⋯ » par ligne, « Importer un fichier… » |
| 8 | Poules : constituer | [`deroule/8-poules-constituer.png`](deroule/8-poules-constituer.png) | `deroule/Repartition.dc.html` | 1360 × 1000 | Nombre de présents (émargement), choix du nombre de poules (propositions selon la formule), répartition automatique (serpentin, clubs séparés, non classés au hasard) ou manuelle (poules vides), première piste, explication du serpentin |
| 9 | Poules : vérifier et ajuster | [`deroule/9-poules-ajuster.png`](deroule/9-poules-ajuster.png) | `deroule/Ajustement.dc.html` | 1360 × 1080 | Une carte par poule (piste, moyenne des rangs), déplacement par glisser-déposer ou « ⋯ › Déplacer vers… », alerte de club en double, avertissement au dépôt, « Répartir à nouveau », action principale « Lancer les poules » qui fige la répartition |
| 10 | Poules : saisie des scores sur le PC | [`deroule/10-poules-saisie.png`](deroule/10-poules-saisie.png) | `deroule/SaisiePoules.dc.html` | 1360 × 1100 | Onglets des poules avec avancement, feuille de poule (V5 / défaite, V, V/M, TD, TR, indice, rang provisoire), saisie du match en cours dans l'ordre officiel, liste « Ordre des matchs », journal des saisies reçues des smartphones (acceptée, refusée avec motif) |
| 11 | Tableau : visualisation et saisie | [`deroule/11-tableau.png`](deroule/11-tableau.png) | `deroule/Tableau.dc.html` | 1360 × 1100 | Tours en pilules (tableau de 32 à finale), carte de saisie du match choisi (têtes de série, piste, « Abandon, forfait, exclusion… »), arbre du tableau de 16 à la finale avec l'état de chaque match (terminé, en piste, à tirer, en attente) |
| 12 | Smartphone arbitre : accès | [`deroule/12-smartphone-arbitre-acces.png`](deroule/12-smartphone-arbitre-acces.png) | `deroule/MobileArbitreAcces.dc.html` | 390 × 844 | Ouverture par le QR des arbitres : nom de l'arbitre et choix de la piste |
| 13 | Smartphone arbitre : matchs de la piste | [`deroule/13-smartphone-arbitre-matchs.png`](deroule/13-smartphone-arbitre-matchs.png) | `deroule/MobileArbitreMatchs.dc.html` | 390 × 844 | État de la table dans l'entête, match à saisir maintenant, matchs suivants, matchs terminés avec correction (crayon), « Changer de piste » |
| 14 | Smartphone : saisie d'un match de poule | [`deroule/14-smartphone-saisie-poule.png`](deroule/14-smartphone-saisie-poule.png) | `deroule/MobileSaisie.dc.html` | 390 × 844 | Reprise de l'IHM du projet précédent : une colonne par tireur (gauche en rouge, droite en vert), boutons 0 à 4 et « V » à toucher, contrôle (un seul V), « Retour » et « Envoyer à la table », puis « en attente » et « enregistré par la table » ; feuille de la poule en dessous, la case du match reflétant la saisie (planche interactive) |
| 15 | Smartphone : saisie d'un match du tableau | [`deroule/15-smartphone-saisie-tableau.png`](deroule/15-smartphone-saisie-tableau.png) | `deroule/MobileSaisieTableau.dc.html` | 390 × 844 | Même principe en 15 touches : score affiché en grand, dizaine (0 ou 10) puis unité sur un pavé 1–9 / 0 (unités au-delà de 15 désactivées), contrôle (pas d'égalité, victoire au temps signalée), extrait du tableau (match voisin et quart de finale, où le vainqueur s'inscrit) (planche interactive) |
| 16 | Smartphone : saisie suspendue | [`deroule/16-smartphone-saisie-suspendue.png`](deroule/16-smartphone-saisie-suspendue.png) | `deroule/MobileSuspendue.dc.html` | 390 × 844 | Planche 13 quand le pilote est absent : « Table déconnectée », bandeau « Saisie suspendue » (rapporter la feuille à la table), saisie et correction désactivées |
| 17 | Smartphone tireur : qui êtes-vous ? | [`deroule/17-smartphone-tireur-qui.png`](deroule/17-smartphone-tireur-qui.png) | `deroule/MobileTireurQui.dc.html` | 390 × 844 | Ouverture par le QR des tireurs : recherche de son nom dans les inscrits, lien spectateur |
| 18 | Smartphone tireur : mes matchs | [`deroule/18-smartphone-tireur-matchs.png`](deroule/18-smartphone-tireur-matchs.png) | `deroule/MobileTireurMatchs.dc.html` | 390 × 844 | « C'est à vous » avec « Saisir le score », classement provisoire de sa poule, ses matchs terminés, « Ce n'est pas moi » |
| 19 | Émargement : pointer les présents | [`deroule/19-emargement.png`](deroule/19-emargement.png) | `deroule/Emargement.dc.html` | 1360 × 1720 | Compteur « 16 présentes sur 24 », appel et scratch ; recherche (Entrée pointe le seul résultat), filtres Toutes / Absentes / Présentes ; une ligne cliquable par inscrit (case, classement, nom, club, « Présente · 08:41 » ou « Absente ») ; « Inscrire sur place » (inscrit et pointé), « ⋯ » (feuille de présence, remettre tout le monde absent) ; action principale « Constituer les poules » (planche interactive) |
| 18 bis | Smartphone tireur : autres matchs de ma poule (validée le 2026-11-19) | [`deroule/18bis-smartphone-tireur-autres.png`](deroule/18bis-smartphone-tireur-autres.png) | `deroule/MobileTireurAutres.dc.html` | 390 × 1140 | Planche 18 déroulée, plus « Autres matchs de ma poule · à tirer » : une ligne par match à tirer de la poule, avec « Saisir » (US-104) |
| 20 | Classement des poules (validée le 2026-11-18) | [`deroule/20-poules-classement.png`](deroule/20-poules-classement.png) | `deroule/ClassementPoules.html` | 1360 × 1480 | Étape « Classement » entre Poules et Tableau ; « Provisoire · 42 matchs sur 60 » ; un tableau de toutes les tireuses (rang, « = » des ex aequo, nom, club, poule, V, M, V/M, indice, TD, TR, état) ; retirées en fin sans rang ; « ⋯ » (imprimer) |
| 21 | Paramètres : accès par QR code et appareils connectés (validée le 2026-11-19) | [`deroule/21-parametres-acces.png`](deroule/21-parametres-acces.png) | `deroule/ParametresAcces.dc.html` | 1360 × 1660 | Section « Accès par QR code » (QR Arbitres et Tireuses, lien, « Copier le lien », « Régénérer… », action principale « Imprimer les QR codes ») ; « Appareils connectés » (identifiant, qui, piste ou poule, état, saisies, « ⋯ › Exclure cet appareil… ») ; droits des smartphones et affichage public (US-032, US-096, US-105) |

### Choix retenus

1. **Saisie des inscrits en ligne** (planche 7) plutôt qu'en fenêtre modale : la saisie de 20 à 60 noms d'affilée
   se fait au clavier, sans ouvrir ni fermer de fenêtre. L'import (CSV, fichier fédéral) est un bouton neutre visible,
   car c'est le second moyen d'inscription.
2. **La constitution des poules est un écran de réglages** (planche 8) dont le résultat se vérifie avant d'être
   figé (planche 9) : « Lancer les poules » est l'acte qui fige la répartition et ouvre la saisie des scores.
3. **La saisie sur le PC suit l'ordre officiel des matchs** (planche 10) ; un clic dans une case de la feuille ouvre
   la saisie ou la correction de ce match. Les saisies des smartphones permises par les droits (Paramètres, US-032)
   sont acceptées d'office ; la liste des saisies reçues les rend visibles, avec le motif d'un refus.
4. **Le smartphone saisit le score final** d'un match, pas les touches une à une : pas de score en direct.
   La saisie reprend l'IHM du projet précédent (planches 14 et 15) : on **touche** le score de chaque tireur
   (pas de compteur − / +), une colonne par tireur aux couleurs de la piste (gauche rouge, droite vert), et le
   contexte (feuille de poule ou extrait du tableau) reste visible sous la saisie.
5. **L'arbitre choisit sa piste** à l'ouverture (le QR vaut pour toute l'épreuve, ADR-0007) et peut en changer.
6. **Les mots de l'interface du smartphone** : « la table » (de marque) désigne le pilote, mot inconnu des arbitres
   et des tireurs.

### Icônes

Six icônes nouvelles sont entrées au vocabulaire (Flèches croisées, Poignée, Lecture, Smartphone, Pause, Avion en
papier) ; la Coche y a pris le sens « accepté, enregistré » et le Triangle d'alerte celui de saisie refusée et de club
en double dans une poule.

### Points ouverts pour les US

- Le format du fichier d'import des inscrits (CSV libre, export fédéral) et les colonnes obligatoires.
- Les règles exactes de la répartition automatique (échange pour séparer les clubs, tirage des non classés) et du
  tableau (placement des exempts, abandon, forfait, exclusion).
- La victoire au temps en poule (vainqueur à moins de 5 touches, noté V et ses touches) : la planche 14 ne
  la saisit pas, car « V » vaut 5 touches. Les équipes (relais en 45 touches) : la rangée des dizaines irait de 0 à 40,
  comme dans le projet précédent.
- Le rouge et le vert des côtés de piste sont proches des couleurs d'erreur et de succès de la charte : à
  distinguer par le libellé « à gauche » / « à droite » et la place, jamais par la seule couleur.
- La disposition à 390 px des planches 7 à 11 (organisateur sur smartphone, principe 13) : elle suivra la planche 6
  (barre d'onglets en bas) ; la feuille de poule et l'arbre du tableau défilent dans leur cadre.

## Maquette « Saisie des scores » (2026-11-20)

Elle remplace la **zone de saisie du score** des planches 10, 11, 14 et 15 (le reste de ces planches ne change pas).
L'utilisateur a comparé trois propositions pour la carte du tableau sur le PC et retenu l'**afficheur et pavé à la
demande** (variante « 1 bis »), puis l'a étendue à toutes les saisies (US-118).

| Planche remplacée | Artboard du canevas | Source | Taille | Ce qu'elle fixe |
|---|---|---|---|---|
| 11 (carte de saisie) | 1 bis · Tableau PC : deux choix = enregistré | `deroule/SaisieTableauPC.dc.html` | 1120 × 580 | En tête : titre, piste, pastilles de piste (proposée soulignée, occupée en pointillés, piste du match en puce foncée avec « × »), « Autre… » ; au centre : NOM (rang) [case] – [case] NOM (rang), pavé 0–14 et « V » sur une ligne ; en pied : « Abandon, forfait, exclusion… » en bouton secondaire |
| 10 (carte de saisie) | Poules PC : carte de saisie | `deroule/SaisiePoulesPC.dc.html` | 480 × 560 | Noms au-dessus de deux cases, pavé 0–4 et « V » ; deux choix enregistrent et passent au match suivant ; égalité et deux « V » refusés |
| 14 (saisie) | Smartphone : saisie de poule | `deroule/SaisieMobilePoule.dc.html` | 390 × 844 | Deux grandes cases, pavé 3 × 2 sur toute la largeur ; « Envoyer à la table » quand le score est complet |
| 15 (saisie) | Smartphone : saisie du tableau | `deroule/SaisieMobileTableau.dc.html` | 390 × 844 | Deux grandes cases, pavé 4 × 4 (0–14 et « V ») à la place de la dizaine et de l'unité ; égalité : priorité |

Principes communs :

1. **Une case de score par tireur**, aux couleurs de son côté de piste ; la case dont le pavé est ouvert est teintée
   (`--cote-gauche-teinte`, `--cote-droit-teinte`).
2. **Un seul pavé**, ouvert sur le tireur de gauche ; un choix passe à l'autre tireur ; le second choix complète le
   score. Toucher une case rouvre le pavé sur ce tireur (correction).
3. **Deux choix = enregistré sur le PC** (pas de bouton « Valider ») ; le smartphone garde « Envoyer à la table », car
   il propose le score au pilote.
4. **Égalité** : au tableau, « Égalité : qui a la priorité ? » et un bouton par tireur ; en poule, refusée.
5. **Les actions secondaires sont des boutons**, pas des liens soulignés (un lien navigue, un bouton agit).

Les captures de référence de ces artboards ne sont pas dans le dépôt (le canevas n'est pas accessible au navigateur
de test) : la recette compare l'écran au canevas ouvert par l'utilisateur.

## Maquette « Impressions » (2026-11-20)

Les documents imprimés de l'épreuve (F11, ADR-0009), avec les données de l'exemple « M13 Dames ». Les documents sont
dessinés à la taille du papier (96 ppp : A4 portrait 794 × 1123, A4 paysage 1123 × 794), noir sur blanc. Les planches
poursuivent la numérotation. Les captures ne sont pas dans le dépôt (le canevas n'est pas accessible au navigateur de
test) : la recette compare l'écran ou l'aperçu d'impression au canevas.

| N° | Planche | Source | Taille | Ce qu'elle fixe |
|---|---|---|---|---|
| 22 | Étape « Impressions » | `impressions/Main.dc.html` | 1360 × 1180 | Trois groupes (Avant les poules, Poules, Tableau), une ligne par document : nom, description, choix (poules, tour, format), « Imprimer » ; document indisponible grisé avec sa raison |
| 23 | Feuille de présence | `impressions/Presence.dc.html` | A4 | Tri alphabétique ; n°, tireur, club, classement, case « Présente » (cochée si pointé), signature |
| 24 | Feuille de poule à remplir | `impressions/PouleVierge.dc.html` | A4 | « Poule N · Piste P », QR code des arbitres, grille vide, ordre des matchs avec cases de score, cadres Arbitre et Fin de poule ; une page par poule |
| 25 | Feuille de poule avec résultats | `impressions/PouleResultats.dc.html` | A4 | Grille remplie, V, V/M, TD, TR, Ind, Rg, « Provisoire · n matchs sur N », scores de l'ordre des matchs |
| 26 | Poules par piste | `impressions/PoulesPistes.dc.html` | A4 | Un cadre par poule (« Poule N · Piste P »), ses tireurs, en gros caractères, pour la salle |
| 27 | Classement des poules | `impressions/ClassementPoules.dc.html` | A4 | Colonnes de la planche 20, « Provisoire » ou « Définitif » |
| 28 | Feuilles de match du tableau | `impressions/FeuillesMatch.dc.html` | A4 | Deux feuilles par page, « couper ici » ; match, piste, tireurs gauche et droite, cases de touches, vainqueur, au temps, priorité, trois signatures |
| 29 | Tableau à afficher | `impressions/TableauImprime.dc.html` | A4 paysage | Colonnes de tours, scores, vainqueur en gras, état des matchs ; 4 tours par page (A3 : une page jusqu'au tableau de 32) |
| 30 | Classement final | `impressions/ClassementFinal.dc.html` | A4 | Podium, puis place, tireur, club, tour d'élimination, rang après poules |

Principes : chaque document porte le même en-tête (Poule Position, épreuve, arme, compétition, date) et le même pied
(« Imprimé le … à … », page n / N) ; il reste noir sur blanc quel que soit le thème ; il s'imprime sans internet.

## Maquette « Affichage en direct » (2026-11-21)

Epic 9 (US-133 à US-138). Les planches de l'écran géant sont en **thème sombre**, à 1920 × 1080 ; celles de
l'organisateur suivent la planche 2 ; celles du spectateur sont à 390 × 844. Les données sont celles d'un même exemple
(Challenge de Pessac 2026, Sabre M13 Dames, 24 tireuses). Les captures `.png` de `direct/` sont la référence
visuelle ; les sources `.dc.html` donnent les mesures exactes.

| N° | Planche | Capture (référence visuelle) | Source | Taille | Ce qu'elle fixe |
|---|---|---|---|---|---|
| 31 | Écran géant : appel des matchs | [`direct/31-ecran-appel.png`](direct/31-ecran-appel.png) | `direct/Main.dc.html` | 1920 × 1080 | Bandeau haut (manifestation, épreuve, page, heure) ; une carte par piste (« En piste » turquoise, « À tirer » ambre, « Libre »), tireurs aux couleurs de leur côté, match suivant ; bandeau bas (page n sur N, page suivante, avancement, heure de mise à jour) |
| 32 | Écran géant : poules en cours | [`direct/32-ecran-poules.png`](direct/32-ecran-poules.png) | `direct/EcranPoules.dc.html` | 1920 × 1080 | Deux poules par page : grille des scores, V, indice, match en piste encadré |
| 33 | Écran géant : classement | [`direct/33-ecran-classement.png`](direct/33-ecran-classement.png) | `direct/EcranClassement.dc.html` | 1920 × 1080 | Douze lignes par page sur deux colonnes : rang, nom et club, V/M, indice, touches données ; « Provisoire » ou « Définitif » |
| 34 | Écran géant : tableau | [`direct/34-ecran-tableau.png`](direct/34-ecran-tableau.png) | `direct/EcranTableau.dc.html` | 1920 × 1080 | Matchs du tour en cours (score, « En piste N », « À tirer · piste N », « À appeler »), tour suivant à droite |
| 35 | Écran géant : podium | [`direct/35-ecran-podium.png`](direct/35-ecran-podium.png) | `direct/EcranPodium.dc.html` | 1920 × 1080 | Podium 1, 2, 3 ex aequo, « Épreuve terminée » |
| 36 | Manifestation : onglet « Écrans » | [`direct/36-manifestation-ecrans.png`](direct/36-manifestation-ecrans.png) | `direct/Ecrans.dc.html` | 1360 × 1100 | Quatrième onglet ; « Ajouter un écran » ; carte d'écran (état, épreuves, réglages, « Afficher sur l'écran » et son choix épreuve / page / durée, bandeau « Vue imposée », lien, QR, « Copier le lien », « Ouvrir sur ce PC », « ⋯ ») |
| 37 | Régler un écran | [`direct/37-regler-un-ecran.png`](direct/37-regler-un-ecran.png) | `direct/EcranReglages.dc.html` | 1360 × 1100 | Fenêtre : nom, épreuves cochées par compétition (publiées ou non), durée d'une page, vues à afficher |
| 38 | Spectateur : suivre une épreuve | [`direct/38-spectateur-epreuve.png`](direct/38-spectateur-epreuve.png) | `direct/DirectPoules.dc.html` | 390 × 844 | Pastille « En direct » ; onglets Appel, Poules, Classement, Tableau (grisé à venir), ★ Mes tireurs ; étoile par tireur ; heure de mise à jour |
| 39 | Spectateur : mes tireurs | [`direct/39-spectateur-mes-tireurs.png`](direct/39-spectateur-mes-tireurs.png) | `direct/DirectTireurs.dc.html` | 390 × 844 | Recherche « Suivre un tireur » ; une carte par tireur suivi (en piste ou prochain match, poule, victoires, rang provisoire) |
| 35 bis | Écran géant : mode Accueil (validée le 2026-11-28, US-160) | [`direct/35bis-ecran-accueil.png`](direct/35bis-ecran-accueil.png) | `direct/EcranAccueil.html` (animée) | 1920 × 1080 | Avant le lancement des poules : plans de 8 s en boucle (affiche en zoom lent sur son flou, nom lettre par lettre et type, horaires avec la prochaine étape en tête, inscrits et émargés en anneaux) ; repères des plans en haut à droite ; compte à rebours fixe en bas (« Appel dans 42:12 », frise des étapes), « Début imminent » une fois l’heure passée |

Choix retenus : l'écran géant n'a ni entête de l'application ni action ; ses vues (planches 31 à 35) se suivent selon
l'avancement (US-134 CA-2). Les captures sont rendues hors du canevas, en HTML statique ; le QR de la planche 36 est
un motif provisoire.

Captures de référence fournies par l'utilisateur le 2026-11-22 (retours de recette) :
[`direct/ref-32bis-poules-quatre.png`](direct/ref-32bis-poules-quatre.png) remplace la planche 32 (quatre poules par page,
colonnes V, M, V/M, TD, TR, Ind, Rang, sans le fond jaune du rang, US-142) ;
[`direct/ref-34bis-tableau-arbre.png`](direct/ref-34bis-tableau-arbre.png) remplace la planche 34 (arbre symétrique, finale
et petite finale au centre, US-143). Les couleurs violettes et le logo relèvent du style personnalisé (US-144).

## Maquette « Épreuves par équipes » (validée le 2026-11-22)

Planches de l'Epic 10, dessinées en HTML statique (sources `equipes/*.html` et `equipes/commun.css`, mêmes couleurs et
mesures que les planches 7 à 21), avec une capture `.png` par planche. Exemple : M15 Dames par équipes de 3, six équipes.

| N° | Planche | Capture | Source | Taille | Contenu |
|---|---|---|---|---|---|
| 40 | Inscriptions : équipes | [`equipes/40-inscriptions-equipes.png`](equipes/40-inscriptions-equipes.png) | `equipes/Equipes.html` | 1360 × 1100 | Onglets « Tireuses / Équipes », alerte des tireuses sans équipe, liste rangée (flèches « Monter » et « Descendre », rang, Σ des classements, « tirage au sort », « rang modifié »), titulaires et remplaçante, crayon et « ⋯ », « Nouvelle équipe » (US-146, US-147) |
| 40 bis | Fenêtre « Nouvelle équipe » | [`equipes/40bis-nouvelle-equipe.png`](equipes/40bis-nouvelle-equipe.png) | `equipes/NouvelleEquipe.html` | 1360 × 900 | Nom proposé, tireuses sans équipe à marquer « Titulaire » ou « Remplaçante », résumé (Σ, club ou « Mixte ») (US-146) |
| 41 | Émargement par équipes | [`equipes/41-emargement-equipes.png`](equipes/41-emargement-equipes.png) | `equipes/EmargementEquipes.html` | 1360 × 1700 | Compteur « 5 équipes complètes sur 6 », une carte par équipe (titulaires, remplaçante), état « Complète · avec remplaçante » ou « Incomplète · 2 présentes sur 3 », filtres, « Créer le tableau » (US-148) |
| 42 | Saisie d'une rencontre sur le PC | [`equipes/42-saisie-rencontre.png`](equipes/42-saisie-rencontre.png) | `equipes/SaisieRencontre.html` | 1120 × 520 | Carte de saisie : phase, piste, équipes et tireuses, deux cases de score, pavé des dizaines (0 à 40) puis des unités ; l'unité enregistre (US-150, US-151) |
| 42 bis | Smartphone : saisie d'une rencontre | [`equipes/42bis-smartphone-saisie-rencontre.png`](equipes/42bis-smartphone-saisie-rencontre.png) | `equipes/MobileSaisieRencontre.html` | 390 × 844 | Deux colonnes d'équipe (gauche rouge, droite verte), dizaines puis unités, rappel de vérifier avec la feuille, « Envoyer à la table » (US-152) |
| 43 | Feuille de rencontre (A4) | [`equipes/43-feuille-rencontre.png`](equipes/43-feuille-rencontre.png) | `equipes/FeuilleRencontre.html` | 794 × 1123 | Équipes et numéros à écrire (1 à 3, 4 à 6), ordre des 9 relais avec le score cumulé à atteindre, score final, vainqueur, signatures (US-153) |

## Maquette « Mode arbitrage » (validée le 2026-11-28)

Prototype jouable sur smartphone (`arbitrage/ModeArbitrage.html`, canevas : https://claude.ai/artifact/ML7qTLgD4R5qQC5dAenLEA),
une capture `.png` par planche, 390 × 844. Inspiration fonctionnelle et visuelle : l'application « SPUC Escrime »
(dépôt `fsmJla/fencing`), sans lien entre les deux applications. Mode facultatif : l'écran de saisie actuel ne change pas.

| N° | Planche | Capture | Contenu |
|---|---|---|---|
| 44 | Saisie actuelle et bouton « Mode arbitrage » | [`arbitrage/44-saisie-bouton-arbitrage.png`](arbitrage/44-saisie-bouton-arbitrage.png) | Planche 14 inchangée, plus un bouton neutre « Mode arbitrage » (icône chrono) au-dessus de « Retour » et « Envoyer à la table », sur smartphone seulement (US-162) |
| 45 | Arbitrage d'un match | [`arbitrage/45-arbitrage-poule.png`](arbitrage/45-arbitrage-poule.png) | Bande (touches, temps, arme), rappel « 1 min sans touche : non-combativité ? » ; deux cadres de côté (gauche rouge, droite vert) : nom, cartons reçus, score en grand, « − » et « +1 », cartons à donner (jaune, rouge, noir) ; entre les cadres « ⇄ » et, à l'épée, « Coup double » vertical ; chrono (« Halte » / « Allez », appui long pour corriger) avec le compteur « Sans touche » ; « Retour à la saisie » (US-162, US-164, US-165) |
| 46 | Périodes et repos | [`arbitrage/46-periodes-repos.png`](arbitrage/46-periodes-repos.png) | « Période 1 / 3 », repos en ambre (suspendre, passer) (US-163) |
| 47 | Cartons | [`arbitrage/47-cartons.png`](arbitrage/47-cartons.png) | Cartons reçus sous le nom ; confirmation du carton noir en feuille du bas (US-164) |
| 48 | Égalité et priorité | [`arbitrage/48-priorite.png`](arbitrage/48-priorite.png) | « Égalité 4 – 4 », « Tirer au sort la priorité » (lumière alternée qui ralentit), puis « Minute supplémentaire » et pastille « Priorité » (US-166) |
| 49 | Fin et envoi | [`arbitrage/49-fin-envoi.png`](arbitrage/49-fin-envoi.png) | « Victoire de DUBOIS, 5 à 3 », « Reprendre » et « Envoyer à la table », puis « en attente » et « Enregistré par la table » (US-162) |
| 50 | Équipes : alternance et ordre | [`arbitrage/50-equipes-alternance.png`](arbitrage/50-equipes-alternance.png) | Équipe qui prend 1 à 3 (choix ou tirage au sort), ordre des tireurs (monter, descendre), « Commencer la rencontre » (US-167) |
| 51 | Équipes : relais | [`arbitrage/51-equipes-relais.png`](arbitrage/51-equipes-relais.png) | « Relais 4 / 9 », « jusqu'à 20 », numéro et nom du tireur de chaque équipe, score cumulé, « Relais » (liste des 9 relais) (US-167) |

US-170 (2026-11-29) : la planche 50 se lit en étapes : tirage au sort (ou équipe gagnante désignée), à deux le choix
ABAB / ABBA de l'équipe gagnante, puis les lettres (A, B / C, D) ou numéros de chaque tireur.

## Maquette « Club organisateur et logo » (validée le 2026-11-29)

Page de planches (`club-organisateur/ClubOrganisateur.html`, canevas : https://claude.ai/artifact/CRZd7EcsH42L5dhJktuzdr),
avec un bouton « Avec logo / Sans logo ». Le nom du club n'est affiché nulle part : seul le logo apparaît (décision de
l'utilisateur) ; sans logo, chaque écran reste celui d'avant.

| N° | Planche | Contenu |
|---|---|---|
| 52 | Modifier la manifestation | Champ « Club organisateur » avec la liste des clubs connus et leur nombre de tireurs ; même champ pour une compétition seule (US-172) |
| 53 | Page de la manifestation | Logo devant le nom ; onglet « Affiche, feuille de route et logo » avec la carte « Logo du club » sur damier (US-173) |
| 54 | Impressions | Logo à gauche de l'en-tête du gabarit commun, 14 mm de haut (US-174) |
| 55 | Pages publiques | Logo devant le nom de la manifestation sur l'accueil public, et dans l'en-tête du suivi en direct (US-175) |
| 56 | Écran géant | Logo en haut à gauche, devant le nom de l'épreuve, sur toutes les vues (US-176) |

## Maquette « Formules de challenge » (validée le 2026-12-01)

Places tirées (tableaux de classement) et consolante, réglables avant et pendant l'épreuve (US-185 à US-192).
Canevas : https://claude.ai/artifact/XYchsHH9qbYxnieGFZbu9U ; sources et captures dans [`formules/`](formules/). La planche
61 suit l'écran géant livré (arbre d'US-143), pas la planche 34, qui n'est plus à jour.

| N° | Planche | Capture | Source | Taille | Ce qu'elle fixe |
|---|---|---|---|---|---|
| 57 | Formule : réglage avant l'épreuve | [`formules/57-formule.png`](formules/57-formule.png) | `formules/Main.dc.html` | 1360 × 1720 | Page Formule en cartes : « Déroulé prévu » (blocs et total des matchs), Poules, Tableau, « Places et consolante » (places tirées avec le nombre de matchs de chaque option, case « Consolante », touches de classement), historique, « Enregistrer la formule » (US-186, US-190) |
| 58 | Formule : changement en cours d'épreuve | [`formules/58-formule-en-cours.png`](formules/58-formule-en-cours.png) | `formules/FormuleEnCours.dc.html` | 1360 × 1500 | Bandeau d'état, étiquette « formule actuelle », écarts en matchs, carte « Confirmer le changement de formule » (matchs ajoutés, à tirer tout de suite, « Matchs restants : 6 → 17 », pistes libres) (US-187) |
| 59 | Tableau : places 5 à 8 et consolante | [`formules/59-tableau-places.png`](formules/59-tableau-places.png) | `formules/TableauPlaces.dc.html` | 1360 × 1120 | Onglets « Tableau principal · Places 5 à 8 · Consolante » avec avancement, au-dessus des pilules des tours ; carte de saisie et arbre du tableau choisi (US-188, US-190) |
| 60 | Smartphone : places et consolante | [`formules/60-smartphone-formule.png`](formules/60-smartphone-formule.png) | `formules/MobileFormule.dc.html` | 390 × 1500 | Une colonne, « Poules et tableau » repliée, barre « +11 matchs » et « Enregistrer la formule » au-dessus des onglets (US-186) |
| 61 | Écran géant : places et consolante | [`formules/61-ecran-places.png`](formules/61-ecran-places.png) | `formules/EcranPlaces.dc.html` | 1920 × 1080 | Vue à part : un cadre par tableau (places, consolante), arbre de l'écran livré, bandeau des derniers scores préfixés du tableau (US-191) |

Les captures sont faites à partir des sources par un rendu local (gabarits remplis, Playwright), à la taille de la
planche.

## Maquette « Fil d'Ariane » (validée le 2026-12-01)

Cinq propositions comparées dans [`fil-ariane/propositions.html`](fil-ariane/propositions.html) (A : le fil d'US-054) ;
l'utilisateur a retenu la E, le bandeau segmenté (US-193).

| N° | Planche | Capture | Source | Taille | Ce qu'elle fixe |
|---|---|---|---|---|---|
| 62 | Fil d'Ariane : bandeau segmenté | [`fil-ariane/62-fil-ariane.png`](fil-ariane/62-fil-ariane.png) | `fil-ariane/propositions.html` (E) | 1180 × 307 | Bandeau sur fond de carte, un segment par niveau, accueil en maison, parents en texte discret, page courante teintée ; en clair et en sombre (US-193) |

## Maquette « Style Orpi » (validée le 2026-12-01)

Premier style de sponsor de l'écran géant (US-195), d'après le site https://www.orpi.com/ : la planche 61 recolorée.

| N° | Planche | Capture | Source | Taille | Ce qu'elle fixe |
|---|---|---|---|---|---|
| 63 | Écran géant : style Orpi | [`orpi/63-ecran-orpi.png`](orpi/63-ecran-orpi.png) | `orpi/EcranOrpi.dc.html` | 1920 × 1080 | Fond blanc, texte bleu nuit, accent rouge Orpi, filet rouge sous l'entête, logo du club puis logo Orpi, pastille et étiquette du bandeau en rouge plein, cadres gris clair arrondis, police Arial (US-195) |

## Maquette « Demandes d'accès » (validée le 2026-12-01)

Demande d'accès par un lien d'invitation et un lien de confirmation par e-mail, puis acceptation par un administrateur
(US-196 à US-199). Le panneau A part de l'écran « Comptes » existant (US-007), qui n'avait pas de planche.

| N° | Planche | Capture | Source | Taille | Ce qu'elle fixe |
|---|---|---|---|---|---|
| 64 | Demandes d'accès | [`acces/64-demandes-acces.png`](acces/64-demandes-acces.png) | `acces/DemandesAcces.html` | 1696 × 1505 | A : « Comptes » avec la carte « Demandes d'accès » (nombre, une ligne par demande : rôle, « Accepter », « ✕ ») au-dessus de « Nouveau compte », et sous son formulaire « Ou partagez le lien d'invitation » (lien, « Copier le lien », « ⋯ » : régénérer, désactiver) ; B : page « Demander un accès » (nom, e-mail) ; C : « Vérifiez votre boîte mail » ; D : « Confirmer ma demande » (bouton) puis « Demande transmise » ; E : e-mail aux administrateurs (« Traiter la demande ») |

## Maquette « Purge et journal des actions » (validée le 2026-12-02)

Annonce de la purge à un an et journal des actions du club (US-203, US-206).

| N° | Planche | Capture | Source | Taille | Ce qu'elle fixe |
|---|---|---|---|---|---|
| 65 | Purge et journal | [`donnees/65-purge-journal.png`](donnees/65-purge-journal.png) | `donnees/PurgeJournal.html` | 1244 × 1502 | A : accueil de l'organisateur, bandeau « N compétitions seront purgées d'ici 30 jours » (style de l'alerte « à rattacher »), détail (compétition, date, « Purgée le », « Ouvrir pour exporter »), « Purger maintenant » pour les administrateurs avec confirmation ; B : « Comptes », carte « Journal des actions » sous la liste des comptes (date, par, action en gras et cible, « Afficher plus ») ; filtres « Par », « Action » (par famille), « Du », « Au » et « Effacer les filtres » (US-207) |
| 66 | Manuel utilisateur | [`aide/66-manuel.png`](aide/66-manuel.png) | `aide/Manuel.html` | 1700 × 1340 | A : manuel de l'organisateur ouvert par « ? Aide » sur le chapitre de l'écran courant : fil d'Ariane « ⌂ › Aide › chapitre », sommaire groupé (Préparer, Dérouler, Diffuser et hors ligne, Administrer, Arbitres), chapitre (gestes numérotés, actions en gras, capture et légende, tutoriel vidéo sous-titré, encadré « Sans internet », précédent / suivant) ; B1 : « ? » en haut des matchs de la piste de l'arbitre (planche 13) ; B2 : guide de l'arbitre au format smartphone, « ‹ Retour à la saisie » ; C : vidéo hors ligne remplacée par un message (US-208 à US-217) |

## Règle pour les nouvelles US

Une US qui crée ou modifie un écran :

- cite la planche concernée dans son récit (« Maquette : planche 3… ») ;
- respecte les principes ci-dessus, le vocabulaire d'icônes et la table « De la maquette à la charte » ;
- porte un critère d'acceptation **« Conforme à la planche N »** : un test E2E affiche l'écran avec les données de la
  planche, à la taille de la planche, vérifie sa structure (régions, ordre, absence de défilement horizontal) et joint
  une capture au rapport ; la recette (`/recette`) met cette capture à côté de la capture de référence et liste les
  écarts ;
- si l'écran n'a pas de planche, ou s'il s'écarte d'un principe, le dit dans ses **Hypothèses** et propose une planche
  ou un amendement de ce document, que l'utilisateur valide avant l'implémentation.
