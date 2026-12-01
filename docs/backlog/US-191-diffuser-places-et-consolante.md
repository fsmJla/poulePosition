# US-191 — Diffuser les matchs de classement et la consolante (smartphones, écran géant, spectateur)

- **Epic :** E9 — Affichage en direct
- **Fonctionnalité :** F8, F13, F14 (exigences §3)
- **Priorité :** P1
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-188, US-190, US-095, US-106, US-132, US-134, US-137
- **Branche / PR :** `us/US-191-diffuser-places-et-consolante`

## Récit

**En tant qu'**arbitre, tireur ou spectateur, **je veux** voir et saisir les matchs de classement et de la
consolante comme ceux du tableau, **afin que** ces matchs en plus se déroulent comme les autres.

Maquette : planches 13, 15 et 18 (smartphone), 31 et 37 (écran géant), 38 (spectateur), et planche 61 « Écran
géant : places et consolante » (canevas « Formules de challenge », https://claude.ai/artifact/XYchsHH9qbYxnieGFZbu9U).

## Critères d'acceptation

**CA-1 — Vue de saisie**
- **Étant donné** un match de classement ou de consolante appelé sur une piste
- **Quand** le pilote publie la vue de saisie (US-095)
- **Alors** le match figure dans les matchs de la piste de l'arbitre (planche 13) et dans « C'est à vous » du
  tireur (planche 18), avec le nom de son tableau (« Places 5 à 8 », « Consolante ») et ses touches ;
- **Et** sa saisie sur smartphone (planche 15) suit US-106, contrôlée avec les touches de classement.

**CA-2 — Écran géant : appel**
- **Étant donné** un tel match appelé
- **Quand** la vue « Appel des matchs » (planche 31) s'affiche
- **Alors** la carte de la piste porte le nom du tableau sous le match.

**CA-3 — Écran géant : vue « Places et consolante »**
- **Étant donné** une épreuve avec des tableaux de classement (au-delà de la 4e) ou une consolante
- **Quand** l'écran géant fait défiler ses vues
- **Alors** une vue à part, « Places et consolante », suit la vue « Tableau » : un cadre par tableau (à gauche les
  tableaux de classement, à droite la consolante), avec son titre, d'où viennent ses tireuses et ses touches ;
- **Et** chaque cadre reprend **l'arbre de la vue « Tableau » telle qu'elle est livrée** (US-143, pas la planche 34
  qui n'est plus à jour) : colonnes de tours de gauche à droite, titres de tour en pilule (le dernier en ambre),
  cartes de match à bord d'accent, gagnant surligné avec son score sur fond d'accent, match appelé bordé d'ambre,
  « Perdante du quart 3 » ou « – » tant que le tireur n'est pas connu ;
- **Et** l'entête porte la pastille « Places et consolante », et le pied le bandeau des derniers scores (US-141),
  préfixés du nom du tableau (« Consolante · … »). La vue « Tableau » ne change pas.

**CA-4 — Pages et choix de la vue**
- **Étant donné** plus de matchs qu'une page n'en contient (par exemple places 5 à 8, places 9 à 16 et consolante)
- **Quand** la vue s'affiche
- **Alors** elle se répartit sur plusieurs pages, deux tableaux entiers par page, en montrant d'abord ceux qui ont
  des matchs en cours ; un tableau trop grand pour un cadre (places 17 à 32) est coupé en moitiés, comme le grand
  tableau (US-143) ;
- **Et** sans places au-delà de la 4e ni consolante, la vue n'existe pas ; le réglage d'un écran (planche 37)
  la propose dans « vues à afficher », et le PC peut l'imposer (US-135).

**CA-5 — Gagnante de la consolante**
- **Étant donné** une consolante terminée
- **Quand** la vue s'affiche
- **Alors** le cadre de la consolante montre sa gagnante sous son titre (« Gagnante : GIRARD Nina »). Le podium de
  l'épreuve ne change pas.

**CA-6 — Conforme à la planche 61**
- **Étant donné** la capture `docs/maquettes/formules/61-ecran-places.png`
- **Quand** un test E2E affiche la vue à 1920 × 1080
- **Alors** la disposition suit la planche, en thème clair comme en thème sombre (US-140) ; la recette liste les
  écarts.

**CA-7 — Spectateur**
- **Étant donné** un spectateur qui suit l'épreuve (planche 38) ou un tireur (planche 39)
- **Quand** un tireur suivi a un match de classement ou de consolante
- **Alors** sa carte l'annonce comme un match du tableau, avec le nom de son tableau.

## Comportement hors ligne

Comme la diffusion actuelle : sans internet, les smartphones passent en saisie suspendue (US-102) et l'écran géant
local (US-136) continue ; tout reprend au retour du réseau.

## Cas limites et erreurs

- Pilote d'avant cette US : la vue ne porte pas de nom de tableau ; le smartphone affiche le match comme un match
  du tableau.

## Hypothèses

- Le protocole de la vue de saisie et de la vue en direct ajoute des champs facultatifs à chaque match : `premiere`
  (match de classement, 4 au moins) et `consolante` (vrai) ; au tableau, `touchesClassement` ; aux scores récents, les
  mêmes `premiere` et `consolante`. Un pilote d'avant cette US n'en publie pas : le smartphone traite le match comme un
  match du tableau.
- Prises pendant l'implémentation :
  - la vue « Places et consolante » s'appelle `places` dans les réglages d'un écran ; un écran créé avant l'US la
    montre (seules les vues masquées sont gardées) ;
  - CA-6 : la logique de la vue (cadres, colonnes, coupe en moitiés, ordre) est couverte par des tests unitaires ; la
    conformité visuelle à la planche 61 se vérifie à la recette sur la preview (pas d'E2E d'écran géant pour une épreuve
    importée, faute de compétition au serveur).
- Écran géant : une vue « Places et consolante » à part (décision de l'utilisateur, 2026-12-01). La gagnante de la
  consolante s'y affiche, pas sur le podium de l'épreuve.
- La planche 61 suit l'écran géant livré (`app/src/pages/EcranGeant.svelte`, arbre d'US-143), pas la planche 34,
  qui date d'avant et n'a pas été mise à jour (remarque de l'utilisateur, 2026-12-01).

## Questions bloquantes

- Aucune.

## Notes techniques

- `paquets/protocole` (vue de saisie, vue en direct), `paquets/domaine/src/vue-saisie.ts` et `vue-direct.ts`.
  Changement de protocole : E2E `@reel` sur la preview.

## Suivi

| Date | Événement |
|---|---|
| 2026-12-01 | Créée |
| 2026-12-01 | Implémentée (vues publiées avec les matchs de classement et de la consolante, vue « Places et consolante » de l'écran géant, smartphone, spectateur) ; en revue |
| 2026-12-01 | Écran géant : vue « Places et consolante » à part (planche 61) ; passe Prête |
| 2026-12-01 | Recette groupée OK (US-185 à US-192) ; mergée dans `dev` ; terminée |
