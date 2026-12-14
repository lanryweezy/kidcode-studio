import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Prevents /api/* calls from returning index.html during local `vite` development.
 * Returns structured JSON 503 (AI_NOT_CONFIGURED) when keys are absent, so client
 * offline/fallback helpers engage cleanly instead of crashing on HTML parsing.
 */
function localApiFallbackPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'kidcode-local-api-fallback',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) {
          return next();
        }
        // In local dev without Vercel CLI, return structured JSON instead of SPA index.html
        const hasKey = Boolean(env.GEMINI_API_KEY && !env.GEMINI_API_KEY.startsWith('your_'));
        res.statusCode = 503;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            code: 'AI_NOT_CONFIGURED',
            error: hasKey
              ? 'Run with `vercel dev` to execute edge API routes locally. Using Offline Kid Helper.'
              : 'Cloud AI key not configured locally. Using Offline Kid Helper.',
          })
        );
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, (process as any).cwd(), '');
  return {
    plugins: [
      react(),
      localApiFallbackPlugin(env),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.ico', 'favicon.svg', 'apple-touch-icon.png', 'mask-icon.svg'],
        manifest: {
          name: 'KidCode Studio',
          short_name: 'KidCode',
          description: 'Creative Block Coding, SVG Art & Circuit Platform for Kids',
          theme_color: '#0f172a',
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
            },
          ],
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 5000000,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,wasm,json}'],
        },
      }),
    ],
    css: {
      postcss: './postcss.config.js',
    },
    build: {
      target: 'es2020',
      rollupOptions: {
        output: {
          manualChunks: {
            three: ['three'],
            matter: ['matter-js'],
            'vendor-react': ['react', 'react-dom'],
            'vendor-zustand': ['zustand'],
            'vendor-icons': ['lucide-react'],
            'vendor-i18n': ['i18next', 'react-i18next'],
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': resolve(__dirname, './src'),
      },
    },
    server: {
      port: 3000,
      strictPort: false,
      open: false,
    },
  };
});
