import {defineConfig} from 'vite';
export default defineConfig({
  base:'./',            // relative URLs: works under any sub-path, e.g. GitHub Pages
  publicDir:'static',   // models and wasm, copied to dist/ as they are
  build:{outDir:'dist',target:'es2022',chunkSizeWarningLimit:900},
});
