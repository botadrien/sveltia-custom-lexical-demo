import {
  $applyNodeReplacement,
  $createParagraphNode,
  $createTextNode,
  $findMatchingParent,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $isTextNode,
  $nodesOfType,
  COMMAND_PRIORITY_HIGH,
  INSERT_PARAGRAPH_COMMAND,
} from 'lexical';

import { $createCalloutNode, $isCalloutNode, CalloutNode } from './CalloutNode.js';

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
 * Editor behavior of the callout, registered through the `register(editor)` hook:
 * pressing Enter at the very end of a callout inserts the new paragraph AFTER the callout
 * instead of inside it, so paragraphs can be interleaved between two callouts. (Lexical's
 * default is to keep inserting paragraphs inside the element, which makes it impossible to
 * get between two sibling callouts with the keyboard.)
 * @param {import('lexical').LexicalEditor} editor Lexical editor instance.
 * @returns {() => void} Cleanup function, called when the editor is disposed.
 */
export function registerCalloutEnterAfter(editor) {
  return editor.registerCommand(
    INSERT_PARAGRAPH_COMMAND,
    () => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection) || !selection.isCollapsed()) {
        return false;
      }
      const callout = $findMatchingParent(selection.anchor.getNode(), $isCalloutNode);
      if (!callout) {
        return false;
      }
      // The caret must be at the very end of the callout: at the end offset at the anchor
      // level, and on the last child at every level up to the callout
      let node = selection.anchor.getNode();
      const { offset, type } = selection.anchor;
      if ($isTextNode(node) && offset !== node.getTextContentSize()) return false;
      if ($isElementNode(node) && type === 'element' && offset !== node.getChildrenSize()) {
        return false;
      }
      while (node !== callout) {
        if (node.getNextSibling() !== null) return false;
        node = node.getParent();
        if (node === null) return false;
      }
      const paragraph = $createParagraphNode();
      callout.insertAfter(paragraph);
      paragraph.select();
      return true;
    },
    COMMAND_PRIORITY_HIGH
  );
}

/**
 * Demo of the `register` hook of `CMS.registerEditorComponent()` (which the sveltia-cms fork
 * wires to the `extensions` prop of `TextEditor`): receives the Lexical editor instance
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
