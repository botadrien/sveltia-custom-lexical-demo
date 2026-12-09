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
 * `CMS.registerEditorComponent()` with the `node` + `transformer` options (branch
 * feat/register-lexical-node-on-editor-init of botadrien/sveltia-cms) takes a Lexical node
 * class and its Markdown transformer as they are: the node renders itself in the rich text
 * editor (WYSIWYG), appears in the Insert menu of every Markdown/RichText field where it is
 * listed in `editor_components`, and round-trips in Markdown (`:::callout … :::`). The
 * `register` hook receives the Lexical editor instance of each field, in the `register` phase
 * of a Lexical extension the CMS builds for the node and passes through the `extensions` prop
 * of the botadrien/sveltia-ui fork.
 */
import { $createParagraphNode } from 'lexical';

import {
  $createCalloutNode,
  CALLOUT_TRANSFORMER,
  CalloutNode,
  registerCalloutEditor,
  registerCalloutEnterAfter,
} from '../src/lexical/index.js';

export function registerCallout(CMS) {
  CMS.registerEditorComponent({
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
    register: (editor) => {
      // Two things the host can do with the editor instance: tweak the Enter behavior of
      // the callout, and show the live counter badge
      const unregisterEnter = registerCalloutEnterAfter(editor);
      const unregisterBadge = registerCalloutEditor(editor);
      return () => {
        unregisterEnter();
        unregisterBadge();
      };
    },
  });
}
