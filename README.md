# Sveltia CMS × custom Lexical node — demo

Live demo: **https://botadrien.github.io/sveltia-custom-lexical-demo/**

A contained, design-system-free demonstration of what the hooks proposed in the Sveltia
forks enable. All the Lexical code (custom node, Markdown transformer, register hook) lives in this
repo under [`src/lexical/`](src/lexical/) — no external Lexical package is involved.

| Fork branch                                                       | What it adds                                                                                            | Demoed here                                     |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `botadrien/sveltia-ui#feat/expose-lexical-editor`                 | `extensions` and `onEditorInit` props on `TextEditor` / `CodeEditor`                                    | via the CMS: the `register(editor)` hook below  |
| `botadrien/sveltia-cms#feat/register-lexical-node-on-editor-init` | `CMS.registerLexicalNode()` API: register a Lexical node class + transformer as a WYSIWYG editor component | `/admin/`                                       |

The `onEditorInit` prop is what delivers the Lexical editor instance to the
`register(editor)` hook of `CMS.registerLexicalNode()`; the `extensions` prop is available
for consumers mounting `TextEditor` directly.

## Pages

- `/` — front page rendering the Markdown content **headlessly with the same
  `CalloutNode`** (`@lexical/headless`), so the `:::callout … :::` syntax edited in the
  CMS round-trips to HTML with zero extra code.
- `/admin/` — Sveltia CMS (test-repo backend, OPFS persistence). The callout is a native
  WYSIWYG Lexical node: Insert menu → « Callout », or type `:::callout info` + Enter. The
  `register(editor)` hook shows a live counter badge (proof the host received the editor
  instance through `onEditorInit`).

## The custom node

`src/lexical/CalloutNode.js` — an `ElementNode` rendered as `<aside class="callout
callout--info|warning|tip">` in the editor, stored in Markdown as:

```markdown
:::callout warning
Content
:::
```

## How it's built

Same two-level architecture as [sveltia-lexical-dsfr-demo](https://github.com/botadrien/sveltia-lexical-dsfr-demo):

- `scripts/build-vendor.sh` builds the two fork branches and packs the CMS as
  `vendor/sveltia-cms.tgz` (gitignored, regenerated in CI), consumed via a `file:`
  dependency. The CMS fork is built against the UI fork, whose `dist/` is overlaid into its
  `node_modules/@sveltia/ui` (a git dependency only ships the files listed in `files`,
  i.e. no `dist/`).
- `lexical` / `@lexical/*` are pinned to `0.54.0` via `overrides`, so the editor and this
  repo's node code share a single Lexical copy (Lexical error #365).
- Vite (two pages: `/` and `/admin/`), Playwright E2E locally and against production,
  GitHub Actions CI + Pages.

```bash
bash scripts/build-vendor.sh                       # build the vendored forks
npm install --ignore-scripts --no-audit --no-fund --package-lock=false
npm run build
env -u CI npx playwright test                      # E2E on the local preview
BASE_URL=https://botadrien.github.io/sveltia-custom-lexical-demo npx playwright test   # E2E prod
```

## Note on the editor preview

The in-editor preview pane is disabled with `editor.preview: false` in
`public/admin/config.yml` — a stock Sveltia CMS option, no fork change needed. The front
page of this demo already renders the entries headlessly, so the sidebar would be
redundant. Covered by E2E test 4.

## Note on OPFS

All demos on `botadrien.github.io` share one origin, hence one OPFS `sveltia-cms-test`
repository — and the CMS only seeds it when it doesn't exist yet. To stay isolated anyway,
this demo uses its own collection folder (`pages/`, see `public/admin/config.yml`) and
`admin/seed.js` writes the missing seed files into it before `CMS.init()`, so a browser that
already ran another demo on this origin shows only this demo's entries (covered by E2E test
5). Note that clearing the browser *cache* does not clear OPFS — use the CMS's « Erase All
Data » or the browser's site data settings.

## Related

- [botadrien/sveltia-lexical-dsfr-demo](https://github.com/botadrien/sveltia-lexical-dsfr-demo) —
  the same integration with DSFR components, backed by the `lexical-dsfr` /
  `markdown-it-dsfr` packages (follow-up tracked in its issues).
