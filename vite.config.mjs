// vite.config.mjs
import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5173,
    open: '/index.html'
  },
  build: {
    rollupOptions: {
      input: {
        index: 'index.html',
        articles: 'articles.html',
        about: 'about.html',
        policy: 'policy.html',
        terms: 'terms.html'
      }
    }
  },
  base: './' // чтобы относительные пути к ассетам работали и в build/preview
});
