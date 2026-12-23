import { defineConfig } from 'astro/config';

export default defineConfig({
  site: process.env.SITE_URL || 'https://vantera.example',   // set to the live domain before launch: canonical, hreflang, share images and the sitemap switch on with it
  build: { format: 'preserve', inlineStylesheets: 'never' },
  devToolbar: { enabled: false },
  vite: { build: { chunkSizeWarningLimit: 900 } },
});
