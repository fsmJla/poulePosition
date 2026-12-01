# US-173 — Joindre le logo du club organisateur

- **Epic :** E2 — Compétitions
- **Fonctionnalité :** F2 (exigences §3)
- **Priorité :** P3
- **Type :** fonctionnelle
- **Statut :** Terminée
- **Dépend de :** US-030, US-172
- **Branche / PR :** `us/US-173-logo-club`

## Récit

**En tant qu'** organisateur, **je veux** joindre le logo de mon club à une manifestation (ou à une compétition seule),
**afin qu'il** figure sur les impressions, les pages publiques et l'écran géant.

Maquette : planche 53 (`docs/maquettes/club-organisateur/ClubOrganisateur.html`).

## Critères d'acceptation

**CA-1 — Carte « Logo du club »**
- **Étant donné** l'onglet des fichiers d'une manifestation ou d'une compétition seule, renommé « Affiche, feuille de
  route et logo »
- **Quand** l'organisateur joint une image PNG, JPEG ou WebP
- **Alors** elle est contrôlée comme une affiche (non animée, taille raisonnable), réduite à 512 px au plus en gardant la
  transparence, envoyée, et montrée sur un fond en damier ; elle peut être remplacée ou retirée.

**CA-2 — Logo dans l'entête de la manifestation**
- **Étant donné** un logo joint
- **Quand** la page de la manifestation (ou de la compétition seule) s'affiche
- **Alors** le logo se place devant son nom, avec le club organisateur comme nom accessible (à défaut « Logo »).

**CA-3 — Héritage**
- **Étant donné** une compétition d'une manifestation, ou une épreuve
- **Quand** on cherche son logo
- **Alors** c'est celui de sa compétition seule ou de sa manifestation.

## Comportement hors ligne

Comme l'affiche (US-030 CA-6) : joindre, remplacer et retirer demandent le réseau ; le logo est gardé sur le PC pour
rester affichable et imprimable hors ligne.

## Cas limites et erreurs

- Un PDF ou une image animée est refusé avec la raison habituelle.
- Une compétition d'une manifestation et une épreuve n'ont pas de carte « Logo ».

## Hypothèses

- Le logo est une nouvelle sorte de fichier joint (`logo`) ; le serveur l'accepte après son déploiement.
- Aucune page ne gère encore les fichiers d'une compétition seule : sa carte « Logo » viendra avec elle ; l'héritage et l'affichage la prennent déjà en compte.

## Questions bloquantes

- —

## Notes techniques

Domaine `fichiers.ts` (sorte `logo`, images), réduction sans fond, `FichiersJoints` ; `docs/protocole.md` §15.

## Suivi

| Date | Événement |
|---|---|
| 2026-11-29 | Créée ; maquette validée. |
| 2026-11-29 | Implémentée (sorte `logo`, `COTE_MAX_LOGO`, carte « Logo du club » sur damier, `LogoClub` devant le nom de la manifestation) ; en revue. |
| 2026-12-01 | Recette OK ; mergée dans `dev` ; terminée |
