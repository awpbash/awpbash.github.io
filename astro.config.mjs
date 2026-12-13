import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwind from "@astrojs/tailwind";
import react from '@astrojs/react';
import vercel from '@astrojs/vercel';

// https://astro.build/config
export default defineConfig({
  site: 'https://junwei.ng',
  devToolbar: { enabled: false },
  // Pre-bundle the chart's lazy dependencies before the first client navigation.
  vite: {
    optimizeDeps: { include: ['three', 'three/examples/jsm/controls/OrbitControls.js', 'd3-delaunay', 'matter-js'] },
  },
  integrations: [
    react(),
    mdx(),
    sitemap({
      filter: (page) => !page.includes('/fitsensei/') && new URL(page).pathname.replace(/\/$/, '') !== '/labs',
    }),
    tailwind(),
  ],
  // Pages stay prerendered. Only routes with `prerender = false` (the Jev API) run on demand.
  output: 'static',
  adapter: vercel({
    imageService: false,
  }),
  redirects: {
    '/fitsensei': '/blog',
    '/fitsensei/[slug]': '/blog/[slug]',
    '/benchmarks': '/fun/benchmarks',
  },
  base: '/',
  outDir: './dist'
});
