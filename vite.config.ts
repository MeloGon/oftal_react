import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      // Mapea `@/` a `src/` en tiempo de build/dev (≈ imports `package:oftal_web/...` en Dart).
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        // Separa dependencias grandes y estables en chunks propios para aprovechar caché
        // inmutable en Cloudflare Pages y evitar un entry bundle monolítico.
        codeSplitting: {
          groups: [
            {
              name: 'vendor-react',
              test: /node_modules\/(react|react-dom|react-router|scheduler)\//,
              priority: 30,
            },
            {
              name: 'vendor-supabase',
              test: /node_modules\/@supabase\//,
              priority: 25,
            },
            {
              name: 'vendor-query',
              test: /node_modules\/@tanstack\//,
              priority: 20,
            },
            {
              name: 'vendor-radix',
              test: /node_modules\/(radix-ui|@radix-ui)\//,
              priority: 15,
            },
            {
              name: 'vendor-charts',
              test: /node_modules\/(recharts|d3-|victory-vendor)/,
              priority: 10,
            },
          ],
        },
      },
    },
  },
})
