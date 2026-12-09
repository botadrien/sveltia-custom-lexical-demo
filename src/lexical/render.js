import { CodeHighlightNode, CodeNode } from '@lexical/code-core';
import { HorizontalRuleNode } from '@lexical/extension';
import { createHeadlessEditor } from '@lexical/headless';
import { $generateHtmlFromNodes } from '@lexical/html';
import { LinkNode } from '@lexical/link';
import { ListItemNode, ListNode } from '@lexical/list';
import { $convertFromMarkdownString, TRANSFORMERS } from '@lexical/markdown';
import { HeadingNode, QuoteNode } from '@lexical/rich-text';
import { TableCellNode, TableNode, TableRowNode } from '@lexical/table';

import { CALLOUT_TRANSFORMER, CalloutNode } from './index.js';

/**
 * Render a Markdown body to HTML with a headless Lexical editor, using the very same
 * `CalloutNode` and transformer as the CMS editor — so `:::callout … :::` round-trips to
 * `<aside class="callout…">`. The standard nodes below are the ones the built-in Markdown
 * transformers (TRANSFORMERS) instantiate; without them, importing Markdown that uses a
 * heading, list, link, table… would throw. This is the usual node list of any Lexical host.
 *
 * @param {string} markdown Markdown body (frontmatter already stripped).
 * @returns {string} HTML string.
 */
export function renderMarkdownToHtml(markdown) {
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
  editor.update(
    () => $convertFromMarkdownString(markdown, [CALLOUT_TRANSFORMER, ...TRANSFORMERS]),
    { discrete: true }
  );
  return editor.read(() => $generateHtmlFromNodes(editor));
}
