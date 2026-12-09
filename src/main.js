import { renderMarkdownToHtml } from './lexical/render.js';
import './lexical/style.css';

/**
 * Front page of the demo: renders the `pages/home.md` entry (the one edited in /admin/)
 * as HTML, inside the `#content` element of index.html.
 *
 * Content source: the OPFS copy written by the CMS test-repo backend (directory
 * `sveltia-cms-test`, this demo's own collection folder `pages/`) when the entry was
 * edited on this browser, otherwise the bundled seed file. All demos on this origin
 * share one OPFS repository, hence the demo-specific `pages/` folder.
 */

// OPFS path of the edited entry (see TEST_BACKEND_ROOT_DIR_NAME in sveltia-cms)
async function readEditedMarkdown() {
  try {
    const root = await navigator.storage.getDirectory();
    const repo = await root.getDirectoryHandle('sveltia-cms-test');
    const pages = await repo.getDirectoryHandle('pages');
    const file = await pages.getFileHandle('home.md');
    return await (await file.getFile()).text();
  } catch {
    return undefined; // not edited yet (or OPFS unavailable): fall back to the seed
  }
}

// The CMS parses the frontmatter itself; only the body is rendered
const stripFrontmatter = (text) => text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');

const edited = await readEditedMarkdown();
const seed = await (await fetch(`${import.meta.env.BASE_URL}seed/pages/home.md`)).text();

document.querySelector('#content').innerHTML = renderMarkdownToHtml(
  stripFrontmatter(edited ?? seed)
);
if (edited) {
  document.title = 'Home (edited in the admin) — Sveltia CMS × custom Lexical node';
}
