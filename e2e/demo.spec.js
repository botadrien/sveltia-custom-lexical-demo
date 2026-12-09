import { expect, test } from '@playwright/test';

/**
 * E2E of the Sveltia × custom Lexical node demo.
 *
 * Goal: validate the proposed hooks of the sveltia forks with a self-contained custom
 * Lexical node (defined in this repo, src/lexical/):
 *   sveltia-cms fork — CMS.registerEditorComponent({ node, transformer, register }): Insert
 *   menu → WYSIWYG insertion → `:::callout` Markdown shortcut → Markdown export → save →
 *   OPFS persistence → re-import on reload; plus the `register(editor)` hook (callout
 *   counter badge), wired through the sveltia-ui fork's `extensions` prop.
 * - Test 1: front page renders the seed callouts (headless Lexical, same node).
 * - Test 2: smoke sign-in test-repo + entry list.
 * - Test 3: full integration scenario on the « Plain » entry (plain Markdown seed: opening
 *   the editor runs no custom transformer, so each path is tested in isolation).
 * - Test 4: the seed « Home » entry imports its callouts into the WYSIWYG editor.
 * - Test 5: regression — an OPFS repository already used by another demo on this origin
 *   must not leak its entries.
 * - Test 6: dark mode — the callout text keeps a WCAG AA contrast ratio in the editor.
 * - Test 7: Enter at the very end of a callout inserts the new paragraph AFTER the callout
 *   (between two callouts), and the Markdown export keeps it outside the ::: block.
 */

const BASE = (process.env.BASE_URL ?? 'http://localhost:4173/sveltia-custom-lexical-demo').replace(
  /\/?$/,
  '/'
);
// page.goto('/admin/') would resolve against the origin (without the base path):
// always build the full URL.
const go = (page, path) => page.goto(BASE + path.replace(/^\//, ''));

// Sign-in test-repo (« Start Demo » button) + close the « Welcome to Sveltia CMS Demo »
// modal (only present on first launch). Tolerant if the session is already active.
const signIn = async (page) => {
  const accountMenu = page.getByRole('button', { name: 'Show Account Menu' });
  const start = page.getByRole('button', { name: 'Start Demo' });
  // Session already active (e.g. after a reload): NEVER click « Start Demo » again, it
  // would reset the test-repo from the seed and wipe the saves. Only click it if the
  // account menu doesn't appear within a reasonable delay.
  try {
    await accountMenu.waitFor({ state: 'visible', timeout: 15_000 });
  } catch {
    await start.waitFor({ state: 'visible', timeout: 60_000 });
    await start.click();
    await accountMenu.waitFor({ state: 'visible', timeout: 60_000 });
  }
  const getStarted = page.getByRole('button', { name: 'Get Started' });
  if (await getStarted.isVisible().catch(() => false)) await getStarted.click();
};

// Opens an entry and waits for the Lexical editor to be rendered. After a reload, Sveltia
// restores the last route: the editor may already be open (no list row visible then) →
// wait for either.
const openEntry = async (page, name) => {
  const editor = page.locator('[data-lexical-editor]').first();
  const row = page.getByRole('row', { name });
  await Promise.race([
    editor.waitFor({ state: 'visible', timeout: 60_000 }),
    row
      .waitFor({ state: 'visible', timeout: 60_000 })
      .then(() => row.click()),
  ]);
  await expect(editor).toBeVisible();
  return editor;
};

test.beforeEach(async ({ page }) => {
  await go(page, 'admin/');
});

test('1. the front page renders the seed callouts (headless Lexical)', async ({ page }) => {
  await go(page, '');
  await expect(page.locator('#content aside.callout--info')).toBeVisible();
  await expect(page.locator('#content aside.callout--warning')).toBeVisible();
  await expect(page.locator('#content aside.callout')).toHaveCount(2);
  // Links to the admin and to the GitHub repository live in the footer
  const footer = page.locator('footer');
  await expect(footer.getByRole('link', { name: 'Open Sveltia CMS' })).toBeVisible();
  await expect(footer.getByRole('link', { name: 'GitHub repo' })).toHaveAttribute(
    'href',
    'https://github.com/botadrien/sveltia-custom-lexical-demo'
  );
});

test('2. sign-in test-repo: both seed entries appear in the list', async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole('button', { name: 'Show Account Menu' })).toBeVisible();
  await expect(page.getByRole('row', { name: /home/i })).toBeVisible();
  await expect(page.getByRole('row', { name: /plain/i })).toBeVisible();
});

test('3. integration: :::callout shortcut + Insert menu + register hook + export + persistence', async ({
  page,
}) => {
  test.slow(); // sign-in ×2 + editing + save + reload: may exceed the default 120 s
  await signIn(page);
  const editor = await openEntry(page, /plain/i);

  // No callout at first (plain Markdown seed)
  await expect(editor.locator('aside.callout')).toHaveCount(0);

  // Markdown shortcut: type the opening line :::callout warning then Enter
  // → conversion to a WYSIWYG node (multiline transformer import path).
  // The caret is at the end of the seed, outside any container.
  await editor.click();
  await page.keyboard.press('Control+End');
  await page.keyboard.press('Enter');
  await page.keyboard.type(':::callout warning');
  await page.keyboard.press('Enter');
  await expect(editor.locator('aside.callout--warning')).toBeVisible();

  // Insertion via the menu: Insert → Callout (caret moved back into a top-level paragraph
  // so the callout is a sibling block, not nested)
  await editor.locator(':scope > p').last().click();
  await page.getByRole('button', { name: 'Insert' }).click();
  await page.getByRole('menuitem', { name: 'Callout' }).click();
  await expect(editor.locator('aside.callout')).toHaveCount(2);

  // The `register(editor)` hook (via the extensions prop) keeps the badge up to date
  await expect(page.locator('.demo-callout-badge')).toHaveText('2 callouts in this document');

  // Raw mode (« Edit in Markdown »): the exported Markdown contains :::callout…:::
  await page.getByRole('button', { name: 'Edit in Markdown' }).click();
  const textarea = page.locator('textarea').first();
  await expect(textarea).toBeVisible();
  // textarea: read the value with toHaveValue (not toContainText)
  await expect(textarea).toHaveValue(/:::callout warning/);
  await expect(textarea).toHaveValue(/:::callout info/);

  // Save (from raw mode) then reload: the components are re-imported from the Markdown
  // persisted in the OPFS of the test-repo backend.
  const saveBtn = page.getByRole('button', { name: 'Save', exact: true });
  await saveBtn.click();
  // Wait for the actual end of the save (async OPFS write of the test-repo backend)
  // before reloading: depending on timing, Sveltia either stays on the editor (Save
  // button disabled again) or goes back to the entry list.
  await Promise.race([
    expect(saveBtn).toBeDisabled({ timeout: 30_000 }),
    page.getByRole('row', { name: /plain/i }).waitFor({ state: 'visible', timeout: 30_000 }),
  ]);
  // ERR_ABORTED can happen if a navigation is in progress at reload time:
  // domcontentloaded + one retry are enough.
  await page
    .reload({ waitUntil: 'domcontentloaded' })
    .catch(() => page.reload({ waitUntil: 'domcontentloaded' }));
  await signIn(page);
  const editor2 = await openEntry(page, /plain/i);
  await expect(editor2.locator('aside.callout')).toHaveCount(2);
  await expect(editor2.locator('aside.callout--warning')).toBeVisible();
});

test('4. the seed « Home » entry imports its callouts into the WYSIWYG editor', async ({ page }) => {
  await signIn(page);
  const editor = await openEntry(page, /home/i);
  // The preview pane is disabled via `editor.preview: false` in config.yml: no preview
  // toggle in the pane header, and a single editor pane (the preview would be an iframe)
  await expect(page.getByRole('button', { name: 'Preview', exact: true })).toHaveCount(0);
  await expect(page.locator('[data-lexical-editor]')).toHaveCount(1);
  await expect(editor.locator('aside.callout--info')).toBeVisible();
  await expect(editor.locator('aside.callout--warning')).toBeVisible();
  await expect(page.locator('.demo-callout-badge')).toHaveText('2 callouts in this document');
});

test('5. regression: an OPFS repository already used by another demo on this origin does not leak its entries', async ({
  page,
}) => {
  // Simulate a browser that already ran the DSFR demo on botadrien.github.io: the OPFS
  // repository sveltia-cms-test exists and contains its `content/` folder. The CMS seed is
  // then skipped, so this demo must self-seed its own collection folder (`pages/`).
  await page.addInitScript(async () => {
    const root = await navigator.storage.getDirectory();
    const repo = await root.getDirectoryHandle('sveltia-cms-test', { create: true });
    const content = await repo.getDirectoryHandle('content', { create: true });
    const file = await content.getFileHandle('accueil.md', { create: true });
    const writable = await file.createWritable();
    await writable.write('---\ntitle: Accueil\n---\n\n:::info DSFR leftover\n');
    await writable.close();
  });
  await signIn(page);
  // This demo's own entries are listed (self-seeded into pages/)…
  await expect(page.getByRole('row', { name: /home/i })).toBeVisible();
  await expect(page.getByRole('row', { name: /plain/i })).toBeVisible();
  // …and the other demo's entry is not
  await expect(page.getByRole('row', { name: /accueil/i })).toHaveCount(0);
});

test('7. Enter at the end of a callout inserts a paragraph after it, between two callouts', async ({
  page,
}) => {
  await signIn(page);
  const editor = await openEntry(page, /home/i);
  const firstCallout = editor.locator('aside.callout--info').first();
  await expect(firstCallout).toBeVisible();

  // Caret at the very end of the callout's content: click into its last paragraph to
  // focus the editor, then set the DOM selection to the end of its last text node
  // (the text wraps over several lines, so End alone would only reach the line end)
  const lastP = firstCallout.locator('p').last();
  await lastP.click();
  await page.evaluate(() => {
    const callout = document.querySelector('[data-lexical-editor] aside.callout--info');
    const walker = document.createTreeWalker(callout, NodeFilter.SHOW_TEXT);
    let last;
    while (walker.nextNode()) last = walker.currentNode;
    const range = document.createRange();
    range.setStart(last, last.textContent.length);
    range.collapse(true);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  });
  await page.waitForTimeout(100); // let Lexical pick up the selectionchange
  await page.keyboard.press('Enter');
  await page.keyboard.type('between the callouts');

  // The new paragraph is a top-level sibling of the callouts, NOT inside a callout…
  const between = editor.locator(':scope > p', { hasText: 'between the callouts' });
  await expect(between).toBeVisible();
  await expect(
    editor.locator('aside.callout p', { hasText: 'between the callouts' })
  ).toHaveCount(0);
  // …and it sits exactly between the two seed callouts
  const orderOk = await between.evaluate((el) => {
    const prev = el.previousElementSibling;
    const next = el.nextElementSibling;
    return prev?.matches('aside.callout--info') === true && next?.matches('aside.callout--warning') === true;
  });
  expect(orderOk).toBe(true);
  // The register hook still works: the badge counts the 2 seed callouts
  await expect(page.locator('.demo-callout-badge')).toHaveText('2 callouts in this document');

  // Markdown export: the paragraph is outside the ::: block
  await page.getByRole('button', { name: 'Edit in Markdown' }).click();
  await expect(page.locator('textarea').first()).toHaveValue(/:::\n\nbetween the callouts/);
});

test('6. dark mode: the callout text keeps enough contrast in the editor', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await signIn(page);
  const editor = await openEntry(page, /home/i);
  const callout = editor.locator('aside.callout--info').first();
  await expect(callout).toBeVisible();

  const { color, backgroundColor } = await callout.evaluate((el) => {
    const cs = getComputedStyle(el);
    return { color: cs.color, backgroundColor: cs.backgroundColor };
  });
  const parse = (c) => c.match(/[\d.]+/g).slice(0, 3).map(Number);
  const luminance = ([r, g, b]) => {
    const f = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const [l1, l2] = [luminance(parse(color)), luminance(parse(backgroundColor))];
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  // WCAG AA requires a contrast ratio of at least 4.5:1 for normal text
  expect(ratio).toBeGreaterThanOrEqual(4.5);
});
