import CMS from '@sveltia/cms';

import '../src/lexical/style.css';
import { registerCallout } from './register-callout.js';

// Registers the demo callout as a native Lexical node of the CMS (fork API
// CMS.registerLexicalNode, wired to the onEditorInit prop of the sveltia-ui fork)
registerCallout(CMS);

CMS.init();
