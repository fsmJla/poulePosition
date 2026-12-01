# US-195 — Donner à l'écran géant le style « Orpi » pour une compétition Orpi

- **Epic :** E9 — Affichage en direct
- **Fonctionnalité :** F13 (exigences §3)
- **Priorité :** P2
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-140, US-176
- **Branche / PR :** `us/US-195-style-ecran-orpi`

## Récit

**En tant qu'**organisateur d'un challenge parrainé par Orpi, **je veux** donner à l'écran géant les couleurs et le
logo d'Orpi, **afin de** mettre en valeur notre sponsor pendant la compétition.

Premier cas pratique d'US-144 (style d'un sponsor) : un style prédéfini, sans réglage de couleurs.

Maquette : planche 63 « Écran géant : style Orpi » (`docs/maquettes/orpi/63-ecran-orpi.png`, source
`docs/maquettes/orpi/EcranOrpi.dc.html`), la planche 61 aux couleurs du site https://www.orpi.com/.

## Critères d'acceptation

**CA-1 — Proposé seulement pour une compétition Orpi**
- **Étant donné** la fenêtre de réglage d'un écran géant (planche 37, US-140)
- **Quand** au moins une des épreuves cochées appartient à une compétition dont le nom contient « Orpi » (sans tenir
  compte des majuscules ni des accents : « Challenge ORPI », « Orpi Cup »)
- **Alors** un troisième style, « Orpi », s'ajoute à « Sombre » et « Clair » ;
- **Et** sinon il n'est pas proposé ; si on décoche ces épreuves alors que « Orpi » est choisi, le style revient à
  « Sombre ».

**CA-2 — Les couleurs d'Orpi**
- **Étant donné** un écran au style « Orpi »
- **Quand** il affiche ses vues (appel, poules, classement, tableau, places et consolante, podium)
- **Alors** il reprend la charte du site d'Orpi : fond blanc, texte bleu nuit (`#001825`), accent rouge Orpi
  (`#e30613`, foncé `#a32135`, teinte `#ffedee`), cadres gris très clair (`#fafafa`) aux coins arrondis, police
  Arial (repli du site, la police Orpi n'étant pas libre) ;
- **Et** l'entête est souligné d'un filet rouge, la pastille de la vue et l'étiquette du bandeau des derniers scores
  sont en rouge plein, texte blanc ;
- **Et** les contrastes du texte restent lisibles (au moins 4,5:1, comme les thèmes d'US-140).

**CA-3 — Le logo Orpi à côté de celui du club**
- **Étant donné** un écran au style « Orpi »
- **Quand** il s'affiche
- **Alors** le logo Orpi (rouge) est en haut à gauche, à droite du logo du club (US-176) dont il est séparé par un
  filet ; sans logo de club, il est seul ;
- **Et** il a pour nom accessible « Orpi ».

**CA-4 — Conforme à la planche 63**
- **Étant donné** la capture `docs/maquettes/orpi/63-ecran-orpi.png`
- **Quand** on ouvre la vue « Places et consolante » d'un écran au style « Orpi »
- **Alors** elle suit la planche ; la recette liste les écarts.

## Comportement hors ligne

Comme les autres styles (US-140) : le logo Orpi est livré avec l'application (pas de téléchargement), donc la
fenêtre locale de l'écran (US-136) garde le style et le logo sans internet.

## Cas limites et erreurs

- Compétition renommée sans « Orpi » après coup : l'écran garde son style tant qu'on ne le règle pas à nouveau ;
  à l'ouverture de sa fenêtre de réglage, le style revient à « Sombre » (CA-1).
- Serveur ou pilote d'avant cette US : le style `orpi` est inconnu ; le protocole le refuse et l'écran garde le
  style « Sombre ».

## Hypothèses

- Le style s'appelle `orpi` dans les réglages de l'écran (`STYLES_ECRAN`) : changement de protocole, E2E `@reel` sur
  la preview.
- Le logo Orpi est celui de l'entête du site (`docs/maquettes/orpi/logo-orpi.svg`), utilisé pour un challenge que
  parraine Orpi.
- Prises pendant l'implémentation :
  - le thème `orpi` est un thème clair redéfini (`app.css`) ; le mode sombre du système ne s'y applique pas ;
  - texte discret `#5b666c` et accent de texte `#d1051a` (un peu plus foncés que ceux du site) pour garder 4,5:1
    sur fond blanc ; le rouge Orpi `#e30613` reste celui des aplats (filet, pastille, logo).
- Pas de réglage libre des couleurs ni d'autre sponsor ici : c'est US-144, qui reste à spécifier.

## Questions bloquantes

- Aucune.

## Notes techniques

- `paquets/protocole/src/ecrans.ts` (`STYLES_ECRAN`), `FenetreEcran.svelte` (style proposé selon les compétitions
  cochées), `EcranGeant.svelte` (`data-theme="orpi"`, logo), `app.css` (variables du thème `orpi`), textes.

## Suivi

| Date | Événement |
|---|---|
| 2026-12-01 | Créée à la demande de l'utilisateur (challenge Orpi) ; planche 63 |
| 2026-12-01 | Implémentée (thème, fenêtre de réglage, logo) ; en revue |
| 2026-12-01 | Relais preview redéployé ; mergée dans dev à la demande de l'utilisateur ; terminée |
