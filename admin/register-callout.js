/**
 * Host-side wiring of the demo callout node into Sveltia CMS (fork), to call before
 * `CMS.init()`:
 *
 * ```js
 * import CMS from '@sveltia/cms';
 * import { registerCallout } from './register-callout.js';
 * registerCallout(CMS);
 * CMS.init();
 * ```
 *
 * `CMS.registerLexicalNode()` (branch feat/register-lexical-node-on-editor-init of
 * botadrien/sveltia-cms) takes a Lexical node class and its Markdown transformer as they
 * are: the node renders itself in the rich text editor (WYSIWYG), appears in the Insert
 * menu of every Markdown/RichText field where it is listed in `editor_components`, and
 * round-trips in Markdown (`:::callout … :::`). The `register` hook receives the Lexical
 * editor instance of each field (through the `onEditorInit` prop of the
 * botadrien/sveltia-ui fork).
 */
import { $createParagraphNode } from 'lexical';

import {
  $createCalloutNode,
  CALLOUT_TRANSFORMER,
  CalloutNode,
  registerCalloutEditor,
} from '../src/lexical/index.js';

const escapeHtml = (text) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export function registerCallout(CMS) {
  CMS.registerLexicalNode({
    id: 'callout',
    label: 'Callout',
    icon: 'info',
    node: CalloutNode,
    createNode: () => {
      const node = $createCalloutNode('info');
      node.append($createParagraphNode());
      return node;
    },
    transformer: CALLOUT_TRANSFORMER,
    createMarkdown: () => ':::callout info\n\nCallout text\n:::',
    pattern: /^:::callout(?: (?<variant>info|warning|tip))?\n(?<body>[\s\S]*?)\n:::$/gm,
    toPreview: ({ variant, body }) =>
      `<aside class="callout callout--${variant ?? 'info'}"><p>${escapeHtml(body ?? '')}</p></aside>`,
    register: registerCalloutEditor,
  });
}
