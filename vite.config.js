import { resolve } from 'path';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import yaml from '@rollup/plugin-yaml';

// GitHub Pages "project site": the site is served under /<repo>/
const base = process.env.BASE_URL ?? '/sveltia-custom-lexical-demo/';

export default defineConfig({
  base,
  // The standalone page mounts TextEditor from @sveltia/ui: its dist ships .svelte
  // sources, compiled here by the Svelte plugin (the CMS bundle is prebuilt JS)
  plugins: [
    // @sveltia/ui eagerly glob-imports its dist/locales/*.yaml (import.meta.glob)
    yaml(),
    svelte(),
  ],
  build: {
    target: 'es2022', // OPFS + top-level await on the front page
    commonjsOptions: {
      include: [/node_modules/],
    },
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        admin: resolve(__dirname, 'admin/index.html'),
        standalone: resolve(__dirname, 'standalone.html'),
      },
    },
  },
});
