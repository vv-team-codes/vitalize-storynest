// Production build from source. The repo root index.html is the
// pre-built output that GitHub Pages serves, so the source entry lives
// in index.source.html. `npm run build:verify` writes to dist/; to
// deploy, copy dist/assets/* to /assets and use dist/index.source.html
// as /index.html.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: { input: 'index.source.html' },
  },
});
