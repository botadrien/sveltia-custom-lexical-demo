import { CodeHighlightNode, CodeNode } from '@lexical/code-core';
import { HorizontalRuleNode } from '@lexical/extension';
import { createHeadlessEditor } from '@lexical/headless';
import { $generateHtmlFromNodes } from '@lexical/html';
import { LinkNode } from '@lexical/link';
import { ListItemNode, ListNode } from '@lexical/list';
import { $convertFromMarkdownString, TRANSFORMERS } from '@lexical/markdown';
import { HeadingNode, QuoteNode } from '@lexical/rich-text';
import { TableCellNode, TableNode, TableRowNode } from '@lexical/table';

import { CALLOUT_TRANSFORMER, CalloutNode } from './lexical/index.js';
import './lexical/style.css';

/**
 * Reads the version edited in the admin (test-repo backend → OPFS), if any.
 * OPFS path: /sveltia-cms-test/pages/home.md (see TEST_BACKEND_ROOT_DIR_NAME in sveltia-cms;
 * `pages` is this demo's own collection folder, so it never collides with another demo site
 * on the same origin sharing the OPFS repository).
 * @returns {Promise<string | undefined>} Edited content, or undefined.
 */
async function readEditedContent() {
  try {
    const root = await navigator.storage.getDirectory();
    const repo = await root.getDirectoryHandle('sveltia-cms-test');
    const pages = await repo.getDirectoryHandle('pages');
    const file = await pages.getFileHandle('home.md');
    return await (await file.getFile()).text();
  } catch {
    return undefined;
  }
}

const edited = await readEditedContent();
const seeded = await (await fetch(`${import.meta.env.BASE_URL}seed/pages/home.md`)).text();
// The CMS parses the frontmatter itself; the body is what gets rendered
const stripFrontmatter = (text) => text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
const markdown = stripFrontmatter(edited ?? seeded);

// Headless render with the same node + transformer as the editor: the custom node is
// exported to HTML through its createDOM()/exportDOM(). The standard nodes are the ones
// the Markdown transformers expect (LinkNode, HeadingNode…), as in any Lexical host.
const editor = createHeadlessEditor({
  nodes: [
    HeadingNode,
    QuoteNode,
    ListNode,
    ListItemNode,
    LinkNode,
    CodeNode,
    CodeHighlightNode,
    TableNode,
    TableRowNode,
    TableCellNode,
    HorizontalRuleNode,
    CalloutNode,
  ],
  onError: (error) => console.error(error),
});
editor.update(() => $convertFromMarkdownString(markdown, [CALLOUT_TRANSFORMER, ...TRANSFORMERS]), {
  discrete: true,
});
const html = editor.read(() => $generateHtmlFromNodes(editor));

document.querySelector('#content').innerHTML = html;
document.title = edited
  ? 'Home (edited in the admin) — Sveltia CMS × custom Lexical node'
  : document.title;
