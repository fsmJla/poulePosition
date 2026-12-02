# Glossaire

Vocabulaire à employer **tel quel** dans le code (identifiants en français, sans accents dans les noms de
variables : `epreuve`, `piste`, `poule`), dans les docs et dans l'interface. Si un terme manque, on
l'ajoute ici avant de l'utiliser.

## Escrime

| Terme | Définition | Dans le code |
|---|---|---|
| Arme | Sabre, épée, fleuret ou sabre laser. | `arme` : `sabre`, `epee`, `fleuret`, `sabreLaser` |
| Tireur | Compétiteur. | `tireur` |
| Équipe | 2 ou 3 tireurs (et un remplaçant éventuel) d'une épreuve par équipes. | `equipe` |
| Titulaire | Tireur d'une équipe qui tire les relais (2 ou 3 selon le type d'épreuve). | `titulaires` |
| Remplaçant | Tireur facultatif d'une équipe, qui peut remplacer un titulaire ; il ne compte pas dans le rang de l'équipe. | `remplacant` |
| Rang d'une équipe | Ordre des équipes avant les poules ou le tableau direct : somme des classements de leurs titulaires, tirage au sort à égalité, corrigeable à la main (US-147). | `rangEquipe` |
| Rencontre | Match entre deux équipes, tiré en relais ; seul son score final est saisi (45 touches en équipes de 3, 20 en équipes de 2). | `rencontre` |
| Relais | Portion d'une rencontre entre deux tireurs, jusqu'au prochain multiple de 5 du score cumulé ; l'ordre officiel des relais est imprimé sur la feuille de rencontre (US-153). | `relais` |
| Tableau direct | Déroulé d'une épreuve par équipes sans poules : les équipes, rangées, tirent directement le tableau (US-149). | `tableauDirect` |
| Participant | Terme du code seulement : un tireur en individuel, une équipe par équipes (US-145). | `participant` |
| Manifestation | Rassemblement organisé par le club sur un ou plusieurs jours (souvent un week-end), qui regroupe des compétitions : nom, dates de début et de fin, lieu. Ce mot est employé dans l'interface comme dans le code ; on évite « évènement », qui se confondrait avec l'événement du journal. | `manifestation` |
| Épreuve | Unité qui se tire (inscriptions, poules, tableau) : nom, arme, type, catégorie, sexe, date, horaires, lieu, formule. Une par arme × catégorie × sexe ; appartient **toujours** à une compétition. Elle a son journal et son pilote. | `epreuve` |
| Compétition | Ensemble d'épreuves présentées sous un même nom et une même affiche, éventuellement sur plusieurs jours (ex. « Championnats de Nouvelle-Aquitaine de sabre ») ; arme facultative. Dans une manifestation ou seule : un challenge seul est une compétition à une seule épreuve. | `competition` |
| Grille des épreuves | Écran « Ajouter des épreuves » d'une compétition : catégories en lignes, Dames / Hommes / Mixte en colonnes ; on coche des cases pour créer d'un coup les épreuves du lot (US-048). Une case déjà prise (même arme, catégorie et sexe) ne se coche pas. | `grille`, `lot` |
| Assistant de manifestation | Parcours en quatre étapes (Manifestation, Compétitions, Épreuves, Vérifier) qui crée une manifestation, ses compétitions puis leurs épreuves, avec un aperçu qui se remplit à côté (US-047). Chaque étape validée est enregistrée : quitter l'assistant ne perd rien. | `assistant`, `etapeSuivante` |
| Créer | Point d'entrée unique de la création sur l'accueil de l'organisateur, qui ouvre « Que voulez-vous créer ? » : trois cartes (une manifestation, compléter, une compétition seule), chacune avec une miniature, « quand choisir » et un exemple, plus l'aide « Comment ça s'organise » (US-046). « Compléter » retrouve une manifestation ou une compétition existante pour y ajouter une compétition ou des épreuves. | `creer`, `optionsCompleter`, `actionsCompleter` |
| Plan de la manifestation | Page d'une manifestation : une ligne par compétition, une colonne par jour (plus « Jour à fixer » s'il y a des épreuves sans jour), une tuile par épreuve (US-049). Sur un écran étroit, une liste par jour. On y ajoute des épreuves et on les change de jour. | `plan`, `construireListePlan` |
| Valeur reprise | Valeur d'une épreuve copiée à sa création depuis sa compétition (arme) ou sa manifestation (lieu). Elle ne suit pas les changements ultérieurs ; le plan indique son origine (« comme la compétition », « comme la manifestation ») ou « modifiée ». | `originesDe`, `Origine` |
| Type d'épreuve | Individuelle, équipes de 2 (relais à 20 touches) ou équipes de 3 (relais à 45 touches). | `typeEpreuve` : `individuelle`, `equipes2`, `equipes3` |
| Horaires | Heure d'appel (pointage des tireurs), de scratch (clôture des inscriptions sur place) et de début des poules. | `appel`, `scratch`, `debutPoules` |
| Statut d'une épreuve | En préparation → En cours → Terminée ; Archivée (réversible). | `statut` : `preparation`, `enCours`, `terminee`, `archivee` |
| Match pour la 3e place | Match facultatif entre les perdants des demi-finales ; sans lui, deux 3es ex æquo. Depuis US-185, c'est la valeur « jusqu'à la 4e » des places tirées. | `matchTroisieme` |
| Places tirées | Réglage de la formule : jusqu'à quelle place les tireurs se départagent par des matchs (aucune, jusqu'à la 4e, la 8e, la 16e…, ou toutes) ; au-delà, le rang après poules (US-185). | `placesTirees` |
| Tableau de classement | Tableau où les perdants d'un même tour tirent leurs places (« Places 5 à 8 ») ; ses perdants tirent à leur tour les places du bas (US-185). | `tableauClassement` |
| Match de classement | Match d'un tableau de classement, ou match pour la 3e place ; il se tire avec les touches de classement. | `matchClassement` |
| Touches de classement | Touches des matchs de classement et de la consolante ; par défaut, celles du tableau (US-185). | `touchesClassement` |
| Consolante | Tableau à part pour les éliminés du premier tour du tableau principal, avec sa gagnante et son classement ; elle ne change pas le classement final (US-189). | `consolante` |
| Formule | Enchaînement des tours (ex. un tour de poules puis un tableau à élimination directe). | `formule` |
| Tour | Étape de la formule : tour de poules ou tableau. | `tour` |
| Poule | Groupe de tireurs qui se rencontrent tous (en général 5 à 7), sur une piste. | `poule` |
| Serpentin | Répartition des présents dans les poules par classement : 1 → poule 1… N → poule N, puis N+1 → poule N en remontant (US-086). | `serpentin` |
| Ordre des matchs | Ordre officiel dans lequel les tireurs d'une poule se rencontrent, selon sa taille (US-085). | `ordreDesMatchs` |
| Lancer les poules | Acte qui fige la composition des poules, passe l'épreuve « En cours » et ouvre la saisie des scores (US-087). | `PoulesLancees` |
| Victoire au temps | Victoire d'un tireur qui mène sans avoir atteint les touches de la formule quand le temps est écoulé ; notée « V4 » (US-088). | `auTemps` |
| Retrait des poules | Abandon, forfait ou exclusion d'un tireur pendant les poules : ses matchs restants comptent perdus, il est classé dernier de sa poule (US-089). | `TireurRetireDesPoules` |
| Match | Rencontre entre deux tireurs (5 touches en poule, 15 en tableau). Aussi appelé assaut. | `match` |
| Touche | Point marqué. | `touche` |
| Victoire / défaite | Résultat d'un match (V / D). En poule, le vainqueur est noté V et son score. | `victoire`, `defaite` |
| Touches données / reçues | TD : touches marquées ; TR : touches reçues. | `touchesDonnees`, `touchesRecues` |
| Indice | TD − TR. Sert à départager les tireurs. | `indice` |
| Classement après poules | Tri par V / matchs, puis indice, puis TD. | `classementPoules` |
| Classement des poules | Étape « Classement » : tous les tireurs des poules classés en temps réel, « provisoire » tant qu'un match reste à tirer (US-092). | `classementDesPoules` |
| Boutons score | Saisie d'un score par deux colonnes de boutons (0 à N−1, « V ») ; le second choix enregistre, sans « V » c'est une victoire au temps (US-091, planche 14). | `scoreDesBoutons` |
| Tableau | Élimination directe (tableau de 64, 32, 16…), avec exempts si l'effectif n'est pas une puissance de 2. | `tableau` |
| Exempt | Tireur qualifié d'office pour le tour suivant du tableau, faute d'adversaire. | `exempt` |
| Non tiré (match) | Match de poule ou du tableau resté sans score parce que l'organisateur a créé le tableau ou terminé l'épreuve avant la fin ; il ne compte pas au classement des poules et, au tableau, il est départagé par le rang après poules (US-158). | `nonTire` |
| Anticipé (passage, fin) | Création du tableau avant la fin des poules, ou fin de l'épreuve avant la fin du tableau, décidée par l'organisateur (US-158). | `anticipe` |
| Tête de série | Rang d'un tireur au classement après poules, qui fixe sa place dans le tableau ; affiché « (3) » à côté de son nom (US-108). | `rang` |
| Placement de la FIE | Ordre des places du tableau : au premier tour, le rang r rencontre le rang T + 1 − r, et les meilleurs rangs ne se rencontrent qu'aux derniers tours (US-108). | `placementFIE` |
| Appel (d'un match) | Attribution d'une piste à un match du tableau, avec l'heure ; « En piste N » quand la piste est libre, « À tirer · piste N » quand elle est encore occupée (US-112). | `MatchTableauAppele` |
| Victoire par priorité | Victoire désignée à égalité de touches au tireur qui a la priorité à la fin de la minute supplémentaire (US-108). | `parPriorite` |
| Classement final | Classement de l'épreuve après le tableau : 1er, 2e, 3es (ex aequo sans match pour la 3e place), puis les éliminés de chaque tour par rang après poules (US-115) ; places distinctes jusqu'à la dernière place tirée (US-185). | `classementFinal` |
| Piste | Aire de combat numérotée, où se tient une poule ou un match. | `piste` |
| Arbitre | Personne qui dirige les matchs d'une piste et note les scores. | `arbitre` |
| Feuille de poule | Grille imprimée des matchs et résultats d'une poule. | `feuillePoule` |
| Feuille de match | Feuille d'un match de tableau. | `feuilleMatch` |
| Émargement | Pointage de la présence des tireurs le jour J. | `emargement` |
| Inscrit | Tireur inscrit à une épreuve : nom, prénom, club, classement et licence facultatifs (US-081). | `tireur` |
| Classement (d'un tireur) | Rang du tireur à son inscription (classement national), entier facultatif ; sert à répartir les poules en serpentin. À ne pas confondre avec le classement après poules. | `classement` |
| Licence | Numéro de licence FFE du tireur, facultatif ; deux inscrits de même licence sont le même tireur. | `licence` |
| Homonyme | Inscrit de même nom et prénom qu'un autre, sans licence commune ; l'organisateur décide de l'ajouter quand même. | `homonyme` |
| Présent / absent | État d'un inscrit après l'émargement ; absent par défaut. | `present` |
| Fichier d'inscription FFE | Fichier XML « BaseCompetitionIndividuelle » des inscrits, au format d'Engarde et de BellePoule (US-083). | `fichierFfe` |
| Catégorie | Tranche d'âge (M15, Senior, Vétéran 1…), ou catégorie libre pour un challenge. | `categorie` |
| Sexe d'une épreuve | Hommes, Dames ou Mixte. | `sexe` : `hommes`, `dames`, `mixte` |

## Application

| Terme | Définition | Dans le code |
|---|---|---|
| Pilote | Appareil (le PC de l'organisateur) qui détient l'épreuve et fait foi. | `pilote` |
| Journal | Suite ordonnée des événements d'une épreuve, source de vérité. | `journal` |
| Événement | Fait enregistré dans le journal (`ScoreSaisi`…), avec un numéro de séquence. | `evenement`, `seq` |
| Projection | État calculé à partir du journal. | `projection` |
| Vue | Données d'affichage publiées par le pilote pour l'écran ou les spectateurs. | `vue` |
| Vue en direct | Vue publique d'une épreuve publiée par le pilote : poules et scores, classement, tableau, appel des matchs par piste, podium ; noms selon « Prénom N. » (US-132). | `vueDirect` |
| Écran (géant) | Affichage d'une salle, réglé sur la page de la manifestation : épreuves cochées, durée d'une page, vues masquées ; ouvert par son lien d'écran (US-133). | `ecran` |
| Lien d'écran | Lien secret et régénérable d'un écran ; il affiche les épreuves cochées, publiées ou non (US-133). | `jetonEcran` |
| Vue imposée | Page qu'un organisateur impose à un écran pour une durée, à la place du défilement automatique (US-135). | `vueImposee` |
| Fenêtre locale | Écran géant ouvert dans une seconde fenêtre du PC pilote, alimenté sans réseau (US-136, ADR-0010). | `fenetreLocale` |
| Tireur suivi | Tireur qu'un spectateur a mis dans « Mes tireurs » sur son smartphone (US-138). | `tireursSuivis` |
| Saisie | Proposition de score envoyée par un smartphone, que le pilote accepte ou refuse. | `saisie` |
| Accusé | Réponse du pilote à une saisie : acceptée, refusée ou doublon. | `accuse` |
| Boîte | Saisies stockées par le serveur en attente d'accusé. | `boite` |
| Jeton QR | Secret de 128 bits contenu dans le lien QR des arbitres ou des tireurs. | `jetonQr` |
| Table (de marque) | Mot de l'interface des smartphones pour le pilote : « Table connectée », « Envoyer à la table ». Inconnu de l'organisateur, qui dit « pilote » (maquette, choix retenu 6). | — (libellés seulement) |
| Vue de saisie | Vue publiée par le pilote pour les smartphones : poules, pistes, tireurs, ordre des matchs, scores, classement provisoire, touches et droits (US-095). | `vueSaisie` |
| Identifiant d'appareil | Nom court (`t1`, `t2`…) attribué par le serveur à un smartphone entré par QR ; il signe ses saisies (« arbitre Dupont (t4) », ADR-0007). | `appareilId` |
| Saisie suspendue | État d'un smartphone quand la table est déconnectée (ou lui-même sans réseau) : il ne peut plus saisir et renvoie à la feuille papier (US-102). | `SAISIE_SUSPENDUE` |
| Sauvegarde automatique | Copie du journal de chaque épreuve pilotée, écrite par le PC dans un dossier choisi (clé USB), au format de l'export ; Chrome et Edge seulement (US-131). | `sauvegardeAuto` |
| Saisie écartée | Saisie récupérée au retour du pilote mais rejetée car le match avait déjà un score (le papier fait foi, ADR-0005). | `saisieEcartee` |
| Exclure (un appareil) | Couper l'accès d'un seul smartphone sans régénérer le QR (US-105). | `AppareilExclu` |
| Publication | Réglage d'une épreuve : publiée, elle est visible du public sur la page d'accueil (affiche, dates…) ; non publiée, seuls les organisateurs la voient. Sans rapport avec le réseau : « en ligne / hors ligne » est réservé à l'état du réseau. | `publiee` |
| Prendre la main | Faire de ce PC le pilote d'une épreuve (en ligne) ; l'ancien pilote passe en lecture seule (US-029). | `prendreLaMain`, `PiloteChange` |
| Suppression définitive | Effacement irréversible d'une épreuve sur le serveur et sur les PC, réservé aux administrateurs, interdit pour une épreuve en cours (US-039). Distincte de l'archivage. | `supprimee` |
| Suppression avec contenu | Suppression définitive d'une manifestation ou d'une compétition non vide, avec toutes ses compétitions et ses épreuves (archivées comprises). Réservée aux administrateurs, demandée explicitement, bloquée par une épreuve en cours (US-041, US-042). Dans l'interface, elle n'a plus de libellé propre : c'est l'unique action « Supprimer… », dont la confirmation annonce le contenu (US-057). | `avecContenu` |
| Pierre tombale | Trace gardée par le serveur d'une épreuve supprimée (identifiant et date) : elle empêche son retour par un PC qui en garde une copie et lui fait effacer cette copie. | `pierreTombale` |
| Valeur reprise | Valeur copiée du parent à la création d'une épreuve (lieu et jours de la manifestation, arme de la compétition), modifiable ensuite. L'écran indique « comme la manifestation », « comme la compétition » ou « modifiée ». Ce n'est pas un héritage dynamique : changer le parent ne change pas l'épreuve (décision du 2026-11-08). | `reprise` |
| Plan de la manifestation | Vue de la manifestation en tableau : une ligne par compétition, une colonne par jour, les épreuves dans les cases (US-049). | `PlanManifestation` |
| Grille des épreuves | Tableau catégorie × sexe d'une compétition, où l'on coche les épreuves à créer en une fois (US-048). | `GrilleEpreuves` |
| Archivage | Mise de côté réversible d'une épreuve ou d'une manifestation : lecture seule, masqué des listes et de la page publique (US-033). | `archivee` |
| Maquette | Planches validées par l'utilisateur qui fixent la disposition des écrans, les principes d'IHM et le vocabulaire d'icônes (`docs/maquettes/`). Toute US qui touche un écran cite sa planche. | — |
| Fil d'Ariane | Chemin affiché sous l'entête, depuis « Accueil » jusqu'à la page ouverte (manifestation › compétition › épreuve) ; chaque niveau sauf le dernier est un lien (US-054). | `FilAriane` |
| Menu « ⋯ » | Menu des actions secondaires d'un objet (manifestation, compétition, épreuve), ouvert par le bouton à trois points ; l'action destructrice y est la dernière, en rouge (US-054). | `MenuActions` |
| Nom court | Nom d'une épreuve réduit à sa catégorie et à son sexe (« M13 Dames »), employé là où la compétition est déjà affichée (US-055). Le nom complet de l'épreuve ne change pas. | `nomCourt` |
| Étape (d'une épreuve) | Partie de la page d'une épreuve, dans l'ordre du déroulement : Résumé, Inscriptions, Émargement, Poules, Tableau, Impressions, puis Formule et Paramètres. Une étape pas encore livrée est visible, grisée, « À venir » (US-058). À ne pas confondre avec le tour de la formule ni avec les étapes de l'assistant de manifestation. | `etapesEpreuve` |
| Prochaine étape | Bandeau du résumé d'une épreuve qui indique quoi faire ensuite et propose une seule action (US-064). | `prochaineEtape` |
| Plan du lieu | Petite carte OpenStreetMap centrée sur l’adresse du lieu, dans le récapitulatif d’une manifestation ; absente hors ligne et sans adresse choisie (US-071). | `planDuLieu` |
| Aperçu de document | Vignette de l’affiche ou de la feuille de route, qui s’ouvre en grand dans une fenêtre modale moyenne (US-072, US-073). | `apercuDocument` |
| Mode sélection | État de l'accueil où des cases à cocher apparaissent, avec une barre d'actions par lot (supprimer, rattacher) ; on y entre par « Sélectionner » et on en sort par la croix ou Échap (US-059). | `modeSelection` |
| Épreuve à rattacher | Épreuve dont la compétition a disparu (US-045 CA-7) ; signalée par une alerte sur l'accueil et rangée par « Choisir une compétition » (US-060). | `aRattacher` |
| Écran | Affichage géant (distant ou fenêtre locale). | `ecran` |
| Spectateur | Accès public en lecture seule. | `spectateur` |
| Club | Organisation propriétaire des données (`clubId`). | `club` |
| Compte | Accès nominatif à l'application (e-mail, nom, rôle, état), pour les administrateurs et les organisateurs. Les arbitres et les tireurs n'en ont pas (accès par QR code). | `compte` |
| Rôle | Profil d'un compte : administrateur (tout, y compris la gestion des comptes) ou organisateur (manifestations, compétitions et épreuves). | `role` : `administrateur`, `organisateur` |
| Lien d'invitation | Lien secret du club, partagé par un administrateur, qui permet seulement de demander un accès ; il se régénère ou se désactive (US-196). | `invitation` |
| Demande d'accès | Demande d'une personne qui a ouvert le lien d'invitation : nom et e-mail, confirmée par un lien envoyé à cet e-mail, en attente tant qu'un administrateur ne l'a pas acceptée (avec un rôle) ou refusée (US-197 à US-199). Ce n'est pas un compte. | `demandeAcces` |
| Purge | Effacement automatique d'une manifestation, d'une compétition seule ou d'une épreuve sans rattachement, avec tout leur contenu, un an après leur date (date de purge), et d'un compte un an après sa désactivation (US-201 à US-204, ADR-0014). | `purge`, `datePurge` |
| Journal des actions | Liste, gardée un an, de qui a fait quoi sur le club (comptes, suppressions, prises de main, purges), lue par les administrateurs dans « Comptes ». À ne pas confondre avec le journal d'une épreuve (ses événements). | `journalActions` |
| Manuel | Aide intégrée à l'application, lisible hors ligne : sommaire et chapitres illustrés de captures générées automatiquement, ouverts par « ? » sur le chapitre de l'écran courant (US-208, US-209). | `manuel`, `chapitre` |
| Guide de l'arbitre | Partie du manuel pour l'arbitre entré par QR code, au format smartphone, aussi en lien public `/aide/arbitre` (US-215). | `guideArbitre` |
| Tutoriel vidéo | Clip court (1 à 2 min) sous-titré, enregistré automatiquement sur le club de démonstration, lu dans le manuel avec internet seulement (US-216, US-217). | `tutoriel` |
| Club de démonstration | Club fictif (tireurs, comptes, compétitions inventés) créé sur le serveur local pour produire les captures et les tutoriels ; jamais de vraie personne (US-210). | `clubDemonstration` |
| Session | Preuve de connexion d'un compte sur un appareil, valable 30 jours et prolongée à chaque usage en ligne. | `session` |
| Appareil connu | Appareil sur lequel un compte s'est déjà connecté en ligne : il peut s'y reconnecter hors ligne. | `appareilConnu` |
| Vérificateur local | Empreinte du mot de passe gardée sur un appareil connu pour la connexion hors ligne (ADR-0006). | `verificateurLocal` |
| Session locale | Session ouverte hors ligne avec le vérificateur local, sans jeton du serveur ; revalidée au retour en ligne (US-005). | `SessionLocale` |
| Frein local | Limite des mots de passe faux de la connexion hors ligne, mesurée par l'appareil (US-005). | `essaisLocaux` |
| Mon profil | Page où l'utilisateur connecté modifie son nom et son avatar, et accède au changement de son mot de passe (US-016). À ne pas confondre avec le rôle, que les exigences (F1) appellent aussi « profil ». | `/profil` |
| Avatar | Pastille ronde aux initiales du nom, sur une couleur choisie dans une palette de la charte (US-016). | `avatar` |
| Thème | Apparence de l'application : « Clair », « Sombre » ou « Auto » (suit le système). Le choix est gardé sur l'appareil (US-052). | `theme` |
| Menu de compte | Menu ouvert depuis l'avatar en haut à droite : nom, e-mail, « Éditer le profil » et déconnexions (US-017). | `MenuCompte` |
| Lien de réinitialisation | Lien envoyé par e-mail depuis `no-reply@pessac-escrime.fr`, à usage unique et valable 1 heure, pour choisir un nouveau mot de passe sans administrateur (US-019). | `/reinitialisation#<jeton>`, `jetonDuFragment` |
| Blocage (trop d'essais) | Refus des connexions à un e-mail ou depuis une adresse IP après trop d'échecs, mesuré par le serveur (US-004). | `TROP_D_ESSAIS`, `RegleEssais` |
| Charte graphique | Palette « Calme rétro », polices et styles communs à toutes les pages, définis une seule fois sous forme de variables (US-011). | `charte`, variables CSS |
| Version du mot de passe | Numéro d'un compte qui augmente à chaque changement de mot de passe ; une session d'une version dépassée est refusée (US-010). | `versionMdp`, `v` |
| Mot de passe temporaire | Mot de passe généré par un administrateur à la création ou à la réinitialisation d'un compte, à changer à la première connexion. | `motDePasseTemporaire` |
| Secret d'installation | Secret du déploiement qui autorise la création du premier administrateur. | `SECRET_INSTALLATION` |
