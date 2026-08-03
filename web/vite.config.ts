/// <reference types="vitest/config" />

import { defineConfig, loadEnv } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

const SITE_URL_PLACEHOLDER = '__DENTALCORE_SITE_URL__'

function normalizeSiteUrl(value: string | undefined) {
  const siteUrl = value?.trim() || 'http://localhost:5173'

  try {
    return new URL(siteUrl).toString().replace(/\/$/, '')
  } catch {
    throw new Error('VITE_PUBLIC_SITE_URL debe ser una URL absoluta válida')
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const siteUrl = normalizeSiteUrl(env.VITE_PUBLIC_SITE_URL)

  return {
    plugins: [
      {
        name: 'dentalcore-public-site-url',
        transformIndexHtml: {
          order: 'pre',
          handler(html) {
            return html.replaceAll(SITE_URL_PLACEHOLDER, siteUrl)
          },
        },
      },
      react(),
      babel({ presets: [reactCompilerPreset()] }),
      tailwindcss(),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['./src/test-setup.ts'],
      css: true,
    },
  }
})
