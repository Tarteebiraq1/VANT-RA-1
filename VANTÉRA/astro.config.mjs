import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://vantera.example',           // set to the live domain before launch: used for canonical + social tags
  build: { format: 'preserve', inlineStylesheets: 'never' },
  devToolbar: { enabled: false },
  vite: { build: { chunkSizeWarningLimit: 900 } },
});
