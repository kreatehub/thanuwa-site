import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // BASE_PATH lets the same build run under a sub-path (GitHub Pages: /thanuwa/).
  base: process.env.BASE_PATH || '/',
  plugins: [
    preact(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        name: 'Thanuwa guitar school',
        short_name: 'Thanuwa',
        description: 'Free guitar lessons, Sinhala and English songs with chords, a tuner and practice games.',
        lang: 'en',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        background_color: '#fff8ec',
        theme_color: '#ffc93c',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['og/**'],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/\/og\//, /sitemap\.xml$/, /robots\.txt$/],
        runtimeCaching: [
          {
            // Songs, classes and requests from Supabase: fresh when online, last copy when offline.
            urlPattern: ({ url }) => url.pathname.startsWith('/rest/v1/') && !url.pathname.includes('/rpc/'),
            handler: 'NetworkFirst',
            method: 'GET',
            options: {
              cacheName: 'thanuwa-api',
              networkTimeoutSeconds: 4,
              expiration: { maxEntries: 60, maxAgeSeconds: 7 * 24 * 3600 },
            },
          },
        ],
      },
    }),
  ],
  build: { target: 'es2020', sourcemap: true },
  ssr: { noExternal: ['preact-iso', '@fontsource/*'] },
});
