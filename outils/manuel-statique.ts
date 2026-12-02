// Copie statique du manuel utilisateur (E13), à partager sans compte : une page HTML autonome avec tous les chapitres,
// leurs captures et leurs tutoriels vidéo, générée depuis les mêmes fichiers que le manuel de l'application.
// Usage : npx tsx outils/manuel-statique.ts <dossier de sortie>
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyserMarkdown, type Bloc, type Morceau } from '../app/src/lib/markdown';
import { textes } from '../app/src/lib/textes';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const sortie = process.argv[2];
if (!sortie) throw new Error('Usage : npx tsx outils/manuel-statique.ts <dossier de sortie>');

const echapper = (texte: string) =>
  texte.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// L'ordre du sommaire, lu dans app/src/lib/manuel.ts (qui ne s'exécute que sous Vite).
const ordre = [
  ...readFileSync(join(RACINE, 'app/src/lib/manuel.ts'), 'utf-8').matchAll(
    /\{ id: '([a-z0-9-]+)', groupe: '([a-z]+)'(, composant: '([a-z]+)')? \}/g,
  ),
].map(([, id, groupe, , composant]) => ({ id: id as string, groupe: groupe as string, composant }));

interface Chapitre {
  id: string;
  groupe: string;
  titre: string;
  html: string;
}

function enLigne(morceaux: Morceau[]): string {
  return morceaux
    .map((m) =>
      m.sorte === 'gras'
        ? `<strong>${echapper(m.texte)}</strong>`
        : m.sorte === 'lien'
          ? // Un lien vers un chapitre devient une ancre de la page.
            `<a href="#${echapper(m.chemin.replace(/^\/aide\/?/, '') || 'premiers-pas')}">${echapper(m.texte)}</a>`
          : echapper(m.texte),
    )
    .join('');
}

function blocsEnHtml(blocs: Bloc[]): string {
  return blocs
    .map((b) => {
      switch (b.sorte) {
        case 'titre':
        case 'intertitre':
          return `<h3>${echapper(b.texte)}</h3>`;
        case 'paragraphe':
          return `<p>${enLigne(b.morceaux)}</p>`;
        case 'liste': {
          const balise = b.ordonnee ? 'ol' : 'ul';
          return `<${balise}>${b.elements.map((e) => `<li>${enLigne(e)}</li>`).join('')}</${balise}>`;
        }
        case 'encadre':
          return `<aside class="encadre">${enLigne(b.morceaux)}</aside>`;
        case 'capture':
          return `<figure><img src="captures/${b.nom}.webp" alt="${echapper(b.legende)}" loading="lazy"><figcaption>${echapper(b.legende)}</figcaption></figure>`;
        case 'video':
          return (
            `<figure><video controls preload="none"${b.apercu ? ` poster="captures/${b.apercu}.webp"` : ''} aria-label="${echapper(b.legende)}">` +
            `<source src="videos/${b.nom}.webm" type="video/webm">` +
            `<track kind="captions" srclang="fr" label="Français" src="videos/${b.nom}.vtt" default></video>` +
            `<figcaption>${echapper(b.legende)}</figcaption></figure>`
          );
      }
    })
    .join('\n');
}

/** « Comment ça s'organise » est un composant de l'application : on en reprend les textes. */
function organisation(): string {
  const t = textes.aide;
  const niveaux = [t.manifestation, t.competition, t.epreuve]
    .map((n) => `<li><strong>${echapper(n.nom)}</strong> — ${echapper(n.texte)}</li>`)
    .join('');
  const competitions = t.exempleCompetitions
    .map((c) => `<li><strong>${echapper(c.nom)}</strong> : ${c.epreuves.map(echapper).join(', ')}</li>`)
    .join('');
  return (
    `<p>${echapper(t.intro)}</p><h3>${echapper(t.niveaux)}</h3><ol>${niveaux}</ol>` +
    `<h3>${echapper(t.exemple)}</h3><p><strong>${echapper(t.exempleManifestation)}</strong> (${echapper(t.exempleJours)})</p>` +
    `<ul>${competitions}</ul><p>${echapper(t.exempleSeule)} : <strong>${echapper(t.exempleSeuleNom)}</strong>, ${echapper(t.exempleEpreuveSeule)}.</p>`
  );
}

const chapitres: Chapitre[] = ordre.map(({ id, groupe, composant }) => {
  if (composant === 'organisation') return { id, groupe, titre: textes.aide.titre, html: organisation() };
  const blocs = analyserMarkdown(readFileSync(join(RACINE, `app/src/manuel/fr/${id}.md`), 'utf-8'));
  const titre = blocs.find((b) => b.sorte === 'titre');
  if (!titre || titre.sorte !== 'titre') throw new Error(`Chapitre sans titre : ${id}`);
  return { id, groupe, titre: titre.texte, html: blocsEnHtml(blocs.filter((b) => b !== titre)) };
});

const groupes = Object.entries(textes.manuel.groupes) as [string, string][];
const sommaire = groupes
  .map(([cle, nom]) => {
    const liste = chapitres.filter((c) => c.groupe === cle);
    if (liste.length === 0) return '';
    return `<p class="groupe">${echapper(nom)}</p><ul>${liste.map((c) => `<li><a href="#${c.id}">${echapper(c.titre)}</a></li>`).join('')}</ul>`;
  })
  .join('');

const page = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Manuel de Poule Position</title>
<style>
  :root { --marque: #2f4b4a; --sur-marque: #f7f4ef; --fond: #f7f4ef; --surface: #fff; --surface-2: #efe9e0; --texte: #1f2a29;
    --discret: #5d6866; --accent: #0f7c74; --bordure: #e2dcd2; color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--fond); color: var(--texte); font: 16px/1.6 system-ui, -apple-system, "Segoe UI", sans-serif; }
  header { background: var(--marque); color: var(--sur-marque); padding: 14px 20px; }
  header strong { font-size: 1.15rem; }
  header span { opacity: .85; margin-left: .6rem; font-size: .95rem; }
  .mise { display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; max-width: 72rem; margin: 0 auto; padding: 20px 16px 64px; }
  nav { background: var(--surface); border: 1px solid var(--bordure); border-radius: 14px; padding: 12px 14px; font-size: .92rem; align-self: start; }
  nav .groupe { margin: 10px 0 2px; color: var(--discret); font-size: .75rem; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; }
  nav .groupe:first-child { margin-top: 0; }
  nav ul { list-style: none; margin: 0; padding: 0; }
  nav a { display: block; padding: 4px 8px; border-radius: 8px; color: var(--texte); text-decoration: none; }
  nav a:hover { background: var(--surface-2); }
  main { min-width: 0; max-width: 48rem; }
  .intro { background: var(--surface); border: 1px solid var(--bordure); border-radius: 14px; padding: 16px 18px; }
  section { padding-top: 12px; margin-top: 28px; border-top: 1px solid var(--bordure); scroll-margin-top: 12px; }
  .surtitre { margin: 0; color: var(--discret); font-size: .78rem; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; }
  h1 { font-size: 1.9rem; margin: 0 0 .4rem; } h2 { font-size: 1.55rem; margin: .2rem 0 .6rem; } h3 { font-size: 1.15rem; margin: 1.2rem 0 .4rem; }
  p, ol, ul { margin: .5rem 0; } ol, ul { padding-left: 1.4rem; }
  a { color: var(--accent); font-weight: 600; }
  figure { margin: 1rem 0; } figcaption { color: var(--discret); font-size: .85rem; margin-top: .3rem; }
  img, video { display: block; max-width: 100%; height: auto; border: 1px solid var(--bordure); border-radius: 10px; background: var(--marque); }
  .encadre { border-left: 4px solid var(--accent); background: var(--surface); padding: 10px 14px; border-radius: 0 10px 10px 0; font-size: .92rem; margin: 1rem 0; }
  footer { color: var(--discret); font-size: .85rem; margin-top: 40px; }
  @media (min-width: 52rem) { .mise { grid-template-columns: 15rem minmax(0, 1fr); } nav { position: sticky; top: 16px; max-height: calc(100vh - 32px); overflow: auto; } }
</style>
</head>
<body>
<header><strong>Poule Position</strong><span>Manuel utilisateur</span></header>
<div class="mise">
<nav aria-label="Sommaire du manuel">${sommaire}</nav>
<main>
<h1>Manuel de Poule Position</h1>
<div class="intro"><p>Ce manuel est celui de l'application, repris ici pour être lu sans compte. Les captures et les tutoriels vidéo montrent un club de démonstration : les noms, les clubs et les comptes sont inventés.</p></div>
${chapitres
  .map(
    (c) =>
      `<section id="${c.id}"><p class="surtitre">${echapper(textes.manuel.groupes[c.groupe as keyof typeof textes.manuel.groupes] ?? '')}</p><h2>${echapper(c.titre)}</h2>\n${c.html}</section>`,
  )
  .join('\n')}
<footer>Poule Position · manuel généré le ${new Date().toLocaleDateString('fr-FR', { dateStyle: 'long' })}.</footer>
</main>
</div>
</body>
</html>
`;

mkdirSync(sortie, { recursive: true });
writeFileSync(join(sortie, 'index.html'), page);
cpSync(join(RACINE, 'app/public/manuel/captures'), join(sortie, 'captures'), { recursive: true });
cpSync(join(RACINE, 'app/public/manuel/videos'), join(sortie, 'videos'), { recursive: true });
console.log(`Manuel statique : ${chapitres.length} chapitres dans ${sortie}`);
