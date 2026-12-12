import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { VitePWA } from 'vite-plugin-pwa';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

// Plugins array - conditionally include PWA only in production
const plugins = [
  tailwindcss(),
  vue(),
];

if (process.env.NODE_ENV !== 'development') {
  plugins.push(VitePWA({
    registerType: 'autoUpdate',
    includeAssets: ['favicon.ico', 'apple-touch-icon.png'],
    manifest: {
      name: 'MobiTrace',
      short_name: 'MobiTrace',
      description: 'Suivi temps réel des bus SOTRA à Abidjan',
      lang: 'fr',
      theme_color: '#123C43',
      background_color: '#F5F7F7',
      display: 'standalone',
      orientation: 'portrait-primary',
      scope: '/',
      start_url: '/',
      icons: [
        {
          src: 'pwa-192x192.png',
          sizes: '192x192',
          type: 'image/png',
          purpose: 'any',
        },
        {
          src: 'pwa-512x512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any',
        },
        {
          src: 'maskable-512x512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        },
      ],
      categories: ['navigation', 'travel'],
      screenshots: [],
      shortcuts: [
        {
          name: 'Voir la carte',
          short_name: 'Carte',
          description: 'Ouvrir la carte des bus SOTRA',
          url: '/',
          icons: [{ src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
        },
        {
          name: 'Partager ma position',
          short_name: 'Partager',
          description: 'Démarrer le partage GPS',
          url: '/share',
          icons: [{ src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
        },
      ],
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
      runtimeCaching: [
        {
          urlPattern: /^https:\/\/api\.maptiler\.com\/.*/i,
          handler: 'CacheFirst',
          options: {
            cacheName: 'map-tiles',
            expiration: { maxEntries: 500, maxAgeSeconds: 30 * 24 * 60 * 60 },
          },
        },
        {
          urlPattern: /^https:\/\/tiles\.openstreetmap\.org\/.*/i,
          handler: 'CacheFirst',
          options: {
            cacheName: 'osm-tiles',
            expiration: { maxEntries: 500, maxAgeSeconds: 30 * 24 * 60 * 60 },
          },
        },
        {
          urlPattern: /\/api\/.*/i,
          handler: 'NetworkFirst',
          options: {
            cacheName: 'api-cache',
            expiration: { maxEntries: 100, maxAgeSeconds: 5 * 60 },
            networkTimeoutSeconds: 10,
          },
        },
      ],
    },
    devOptions: {
      enabled: true,
    },
  }));
}

export default defineConfig({
  plugins: plugins,
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  optimizeDeps: {
    entries: ['index.html'],
  },
  server: {
    port: 5173,
    fs: {
      deny: ['**/screens/**'],
    },
    headers: {
      'Content-Security-Policy': "default-src 'self' http://localhost:5173 http://localhost:3000 https://tile.openstreetmap.org https://demotiles.maplibre.org https://fonts.googleapis.com https://fonts.gstatic.com; script-src 'self' 'unsafe-eval' 'unsafe-inline' http://localhost:5173 http://localhost:3000 blob:; style-src 'self' 'unsafe-inline' http://localhost:5173 https://fonts.googleapis.com https://fonts.gstatic.com; img-src 'self' data: http://localhost:5173 http://localhost:3000 https://tile.openstreetmap.org https://demotiles.maplibre.org; connect-src 'self' http://localhost:5173 http://localhost:3000 ws://localhost:5173 ws://localhost:3000 https://fonts.googleapis.com https://fonts.gstatic.com https://tile.openstreetmap.org; font-src 'self' data: http://localhost:5173 https://fonts.googleapis.com https://fonts.gstatic.com; worker-src 'self' blob: http://localhost:5173;",
    },
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/realtime': {
        target: 'http://localhost:3000',
        ws: true,
      },
    },
  },
  build: {
    target: 'esnext',
    minify: 'esbuild',
    sourcemap: true,
  },
});
