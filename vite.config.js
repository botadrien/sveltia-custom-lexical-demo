import { resolve } from 'path';
import { defineConfig } from 'vite';

// GitHub Pages "project site": the site is served under /<repo>/
const base = process.env.BASE_URL ?? '/sveltia-custom-lexical-demo/';

export default defineConfig({
  base,
  build: {
    target: 'es2022', // OPFS + top-level await on the front page
    commonjsOptions: {
      include: [/node_modules/],
    },
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        admin: resolve(__dirname, 'admin/index.html'),
      },
    },
  },
});
