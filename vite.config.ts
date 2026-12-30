import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import type { Plugin } from 'vite'

/** robots.txt and sitemap.xml need the site's full address, so they are written at build time from VITE_SITE_URL. */
function forSearchEngines(site: string): Plugin {
  return {
    name: 'for-search-engines',
    apply: 'build',
    generateBundle() {
      if (!site) return
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n` })
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${site}/</loc></url>\n</urlset>\n`,
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), forSearchEngines(loadEnv(mode, '.').VITE_SITE_URL ?? '')],
}))
