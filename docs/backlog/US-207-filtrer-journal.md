# US-207 — Filtrer le journal des actions par auteur, action et période

- **Epic :** E11 — Journal et données personnelles
- **Fonctionnalité :** F17 — Journal des actions (exigences §3)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-206
- **Branche / PR :** us/US-207-filtrer-journal

## Récit

**En tant qu'**administrateur, **je veux** filtrer le journal des actions par auteur, par type d'action et par période
**afin de** retrouver vite une action précise sur toute l'année.

Maquette : planche 65, panneau B, barre de filtres (`docs/maquettes/donnees/65-purge-journal.png`), validée le 2026-12-02.

## Critères d'acceptation

**CA-1 — Filtre « Par »**
- **Étant donné** la carte « Journal des actions »
- **Alors** « Par » propose « Tous », chaque auteur présent dans le journal (ordre alphabétique) et « Purge automatique »
- **Quand** l'administrateur en choisit un
- **Alors** seules les actions de cet auteur s'affichent.

**CA-2 — Filtre « Action » par famille**
- **Alors** « Action » propose « Toutes les actions » et six familles : Connexions et prises de main, Comptes, Accès au
  club, Suppressions, Archivage, Purge automatique ; chaque action appartient à exactement une famille.

**CA-3 — Période**
- **Quand** il renseigne « Du » et/ou « Au »
- **Alors** seules les actions de cette période s'affichent, les deux jours compris (heure de l'appareil).

**CA-4 — Filtres combinés et effacés**
- Les filtres se combinent ; ils portent sur tout le journal (filtrés par le serveur), pas seulement sur les lignes déjà
  affichées, et « Afficher plus » continue avec les mêmes filtres.
- **Quand** un filtre est actif, « ✕ Effacer les filtres » apparaît ; il remet tous les filtres à zéro.

**CA-5 — Aucun résultat**
- **Alors** la carte dit « Aucune action ne correspond à ces filtres. »

## Comportement hors ligne

Comme toute la page « Comptes » : elle exige le réseau (US-007).

## Cas limites et erreurs

- Un paramètre invalide (famille inconnue, date négative) est ignoré par le serveur.
- Une réponse arrivée après un nouveau changement de filtre est ignorée.
- Sur smartphone, les filtres passent à la ligne ; le tableau défile seul, jamais la page.

## Hypothèses

- Le filtre « Par » porte sur le nom de l'auteur au moment de l'action (celui noté dans le journal).

## Questions bloquantes

- Aucune.

## Notes techniques

- Protocole : `FAMILLES_JOURNAL`, `FiltreJournal`, `requeteJournal`, `lireFiltreJournal` ; `auteurs` dans la réponse
  (docs/protocole.md §9 ter).

## Suivi

| Date | Événement |
|---|---|
| 2026-12-02 | Créée à la demande de l'utilisateur, planche 65 (barre de filtres) et filtre par famille validés |
| 2026-12-02 | Recette OK sur la preview de la PR #240 (US-201 à US-207), mergée dans `dev`. Terminée. |
