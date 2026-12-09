import { ElementNode } from 'lexical';

/** Variants of the demo callout block, also used in the Markdown opening line. */
export const CALLOUT_VARIANTS = ['info', 'warning', 'tip'];

const normalizeVariant = (variant) => (CALLOUT_VARIANTS.includes(variant) ? variant : 'info');

/**
 * Demo custom Lexical node: a callout block rendered as is (WYSIWYG) in the editor via
 * `createDOM()`, stored in Markdown as `:::callout <variant>\n…\n:::`.
 *
 * Rules (same as for any WYSIWYG custom node):
 * - `createDOM()` returns the rendered markup WITHOUT manually added DOM children —
 *   Lexical's reconciler owns the children, adding them by hand breaks Backspace/Enter.
 * - Lexical 0.54 replaces `static importJSON` on subclasses that don't define their own
 *   (the compiled serialization schema doesn't know our `variant` key), so it is defined
 *   explicitly here.
 */
export class CalloutNode extends ElementNode {
  __variant;

  constructor(variant = 'info', key) {
    super(key);
    this.__variant = normalizeVariant(variant);
  }

  static getType() {
    return 'callout';
  }

  static clone(node) {
    return new CalloutNode(node.__variant, node.__key);
  }

  static importJSON(serializedNode) {
    return new CalloutNode(serializedNode.variant ?? 'info').updateFromJSON(serializedNode);
  }

  exportJSON() {
    return { ...super.exportJSON(), variant: this.getVariant() };
  }

  getVariant() {
    return this.getLatest().__variant;
  }

  setVariant(variant) {
    this.getWritable().__variant = normalizeVariant(variant);
  }

  createDOM() {
    const el = document.createElement('aside');
    el.className = `callout callout--${this.getVariant()}`;
    return el;
  }

  updateDOM(prevNode, dom) {
    if (prevNode.__variant !== this.__variant) {
      dom.className = `callout callout--${this.__variant}`;
    }
    return false;
  }

  exportDOM() {
    // $generateHtmlFromNodes appends the exported children into this element
    return { element: this.createDOM() };
  }
}

export function $createCalloutNode(variant = 'info') {
  return new CalloutNode(variant);
}

export function $isCalloutNode(node) {
  return node instanceof CalloutNode;
}
