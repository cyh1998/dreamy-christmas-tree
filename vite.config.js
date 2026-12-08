import { defineConfig } from 'vite';

export default defineConfig({
  // Relative URLs work both at / and at GitHub Pages' /repository-name/ path.
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/build/')) return 'three-core';
        },
      },
    },
  },
});
