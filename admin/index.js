import CMS from '@sveltia/cms';

import '../src/lexical/style.css';
import { registerCallout } from './register-callout.js';
import { ensureSeed } from './seed.js';

// Registers the demo callout as a native Lexical node of the CMS (fork API
// CMS.registerEditorComponent with `node` + `transformer`, whose `register` hook is wired
// through the `extensions` prop of the sveltia-ui fork)
registerCallout(CMS);

// The OPFS repository is shared with other demo sites on this origin: make sure this
// demo's seed files exist before the CMS loads the collection
await ensureSeed();

CMS.init();
