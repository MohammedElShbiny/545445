import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  const cdnBase = process.env.VITE_CDN_BASE_URL;
  return {
    base: cdnBase ? (cdnBase.endsWith('/') ? cdnBase : `${cdnBase}/`) : './',
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
      dedupe: [
        'react',
        'react-dom',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'react-is',
      ],
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'react-is',
        'recharts',
        'motion/react',
        'lucide-react',
        'react-leaflet',
        'leaflet',
        '@react-oauth/google',
        'firebase/app',
        'firebase/auth',
        'firebase/firestore',
      ],
    },
    build: {
      target: 'es2020',
      minify: 'esbuild',
      cssMinify: 'esbuild',
      cssCodeSplit: true,
      sourcemap: false,
      modulePreload: {
        polyfill: false,
      },
      chunkSizeWarningLimit: 900,
      reportCompressedSize: false,
      esbuild: {
        legalComments: 'none',
        drop: process.env.NODE_ENV === 'production' ? ['console', 'debugger'] : [],
      },
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('leaflet') || id.includes('react-leaflet')) {
                return 'vendor-maps';
              }
              if (id.includes('recharts') || id.includes('d3-')) {
                return 'vendor-charts';
              }
              if (id.includes('@react-oauth') || id.includes('@google/genai')) {
                return 'vendor-ai';
              }
              if (
                id.includes('react-dom') ||
                /node_modules\/(react|react-is|scheduler|use-sync-external-store)\//.test(id)
              ) {
                return 'vendor-react';
              }
              if (id.includes('lucide-react')) {
                return 'vendor-icons';
              }
              if (id.includes('motion')) {
                return 'vendor-motion';
              }
              if (id.includes('@capacitor')) {
                return 'vendor-capacitor';
              }
              if (id.includes('xlsx')) {
                return 'vendor-xlsx';
              }
              if (id.includes('jspdf') || id.includes('html2canvas')) {
                return 'vendor-pdf';
              }
              if (id.includes('date-fns')) {
                return 'vendor-date';
              }
              if (id.includes('crypto-js')) {
                return 'vendor-crypto';
              }
              if (id.includes('firebase')) {
                return 'vendor-firebase';
              }
              if (id.includes('arabic-persian-reshaper')) {
                return 'vendor-arabic';
              }
            }
            if (id.includes('offline-db-food') || id.includes('offlineFoodData')) {
              return 'offline-food-db';
            }
            if (id.includes('data/foods')) {
              return 'data-foods';
            }
          },
        },
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
