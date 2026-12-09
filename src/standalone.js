import { $convertToMarkdownString, registerMarkdownShortcuts, TRANSFORMERS } from '@lexical/markdown';
import { initLocales, TextEditor } from '@sveltia/ui';
import { mount } from 'svelte';

import { CALLOUT_EXTENSION, CALLOUT_TRANSFORMER } from './lexical/index.js';
import './lexical/style.css';

// English UI labels of @sveltia/ui (the CMS page does this itself)
initLocales({ fallbackLocale: 'en-US', initialLocale: 'en-US' });

mount(TextEditor, {
  target: document.getElementById('editor'),
  props: {
    value: 'Type `:::callout info` on its own line, then press Enter.\n\nOr just edit this text.',
    format: 'markdown',
    // sveltia-ui fork prop: additional Lexical extensions the editor is built with
    extensions: [CALLOUT_EXTENSION],
    // sveltia-ui fork prop: called with the Lexical editor instance once initialized;
    // the returned function is called when the editor is disposed
    onEditorInit: (editor) => {
      const unregisterShortcuts = registerMarkdownShortcuts(editor, [CALLOUT_TRANSFORMER]);
      const out = document.getElementById('md-out');
      const unregisterListener = editor.registerUpdateListener(() => {
        editor.read(() => {
          out.textContent = $convertToMarkdownString([CALLOUT_TRANSFORMER, ...TRANSFORMERS]);
        });
      });
      return () => {
        unregisterShortcuts();
        unregisterListener();
      };
    },
  },
});
