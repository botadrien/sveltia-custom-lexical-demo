import {
  $applyNodeReplacement,
  $createParagraphNode,
  $createTextNode,
  $nodesOfType,
  defineExtension,
} from 'lexical';

import { $createCalloutNode, CalloutNode } from './CalloutNode.js';

export { $createCalloutNode, $isCalloutNode, CALLOUT_VARIANTS, CalloutNode } from './CalloutNode.js';

/**
 * Markdown transformer of the callout: `:::callout <variant>\n…\n:::`.
 *
 * Lexical imports Markdown line by line: a classic ElementTransformer (flag `m`) does NOT
 * match, hence the MultilineElementTransformer. Its `regExpEnd` must be
 * `{ regExp, optional: true }` for the transformer to also trigger on the keyboard (Enter
 * key): `runMultilineElementTransformers` of @lexical/markdown skips transformers whose
 * `regExpEnd` is a plain RegExp or `optional: false`.
 */
export const CALLOUT_TRANSFORMER = {
  dependencies: [CalloutNode],
  regExpStart: /^:::callout(?: (info|warning|tip))?$/,
  regExpEnd: { optional: true, regExp: /^:::$/ },
  type: 'multiline-element',

  replace: (rootNode, children, startMatch, _endMatch, linesInBetween) => {
    const node = $applyNodeReplacement($createCalloutNode(startMatch[1] ?? 'info'));
    if (children && children.length > 0) {
      node.append(...children);
    } else if (linesInBetween?.length) {
      // Keyboard shortcut with lines already typed below the opening line: turn them into
      // plain paragraphs (no Markdown parsing here — this demo stays dependency-free)
      for (const block of linesInBetween.join('\n').split('\n\n')) {
        if (block) {
          const p = $createParagraphNode();
          p.append($createTextNode(block));
          node.append(p);
        }
      }
    }
    if (node.getChildrenSize() === 0) {
      node.append($createParagraphNode());
    }
    if (children) {
      // Keyboard shortcut (Enter on the opening line): `rootNode` is that line's paragraph
      rootNode.replace(node);
      node.select(0, 0);
    } else {
      // Markdown import: `rootNode` is the root container
      rootNode.append(node);
    }
  },

  export: (node, exportChildren, _selection, traverseBlocks) => {
    if (!(node instanceof CalloutNode)) return null;
    // The callout contains blocks: traverseBlocks exports them separated by \n\n;
    // exportChildren only flattens inline content
    const content = traverseBlocks ? traverseBlocks(node) : exportChildren(node);
    return `:::callout ${node.getVariant()}\n${content}\n:::`;
  },
};

/**
 * Official Lexical extension (https://lexical.dev/docs/extensions/defining-extensions): a
 * named object carrying the node, consumable as is by any extension-based host — here
 * through the `extensions` prop of the `TextEditor` component of the sveltia-ui fork.
 */
export const CALLOUT_EXTENSION = defineExtension({
  name: 'demo-callout',
  nodes: [CalloutNode],
});

/**
 * Demo of the `register` hook of `CMS.registerLexicalNode()` (which the sveltia-cms fork
 * wires to the `onEditorInit` prop of `TextEditor`): receives the Lexical editor instance
 * and keeps a small badge up to date with the number of callouts in the document.
 * @param {import('lexical').LexicalEditor} editor Lexical editor instance.
 * @returns {() => void} Cleanup function, called when the editor is disposed.
 */
export function registerCalloutEditor(editor) {
  const badge = document.createElement('div');
  badge.className = 'demo-callout-badge';
  document.body.append(badge);

  const updateBadge = () => {
    editor.read(() => {
      const count = $nodesOfType(CalloutNode).length;
      badge.textContent = `${count} callout${count === 1 ? '' : 's'} in this document`;
    });
  };

  updateBadge();
  const unregister = editor.registerUpdateListener(updateBadge);
  return () => {
    unregister();
    badge.remove();
  };
}
