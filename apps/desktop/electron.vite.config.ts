import { readFileSync } from 'node:fs'
import { defaultPractice } from './scripts/default-practice.mts'
import { resolve } from 'path'
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'

// Chromium supports woff2 natively, and the app only renders Latin and Greek glyphs.
function trimFonts(): Plugin {
  const unusedSubsets =
    /\/\*[^*]*(?:cyrillic|greek-ext|vietnamese)[^*]*\*\/\s*@font-face\s*\{[^}]*\}\s*/g
  const legacyKatex = /,url\([^)]+\.(?:woff|ttf)\)\s*format\("[^"]+"\)/g
  return {
    name: 'trim-fonts',
    enforce: 'pre',
    transform(code, id) {
      if (id.includes('katex') && id.endsWith('.css')) {
        return { code: code.replace(legacyKatex, ''), map: null }
      }
      if (id.includes('@fontsource-variable/') && id.endsWith('.css')) {
        return { code: code.replace(unusedSubsets, ''), map: null }
      }
      return null
    }
  }
}

export default defineConfig({
  main: {
    plugins: [
      {
        name: 'default-practice',
        buildStart() {
          this.addWatchFile(resolve('scripts/default-problems.txt'))
          defaultPractice(process.cwd(), (source, target) => {
            this.addWatchFile(source)
            this.emitFile({
              type: 'asset',
              fileName: 'practice/' + target,
              source: readFileSync(source)
            })
          })
        }
      }
    ],
    build: {
      minify: true
    }
  },
  preload: {
    build: {
      minify: true
    }
  },
  renderer: {
    // The renderer loads fonts from local files. Even small subsets must stay out of data URLs.
    build: {
      minify: true,
      assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined)
    },
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src')
      }
    },
    plugins: [trimFonts(), react()]
  }
})
