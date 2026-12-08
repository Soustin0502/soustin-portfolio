import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'

const ROOT = dirname(fileURLToPath(import.meta.url))
const CONTENT = join(ROOT, 'src/content/content.json')
const UPLOADS = join(ROOT, 'public/uploads')

/** Link previews need absolute image URLs; resolve site paths against the live address. */
function absolute(path: string, siteUrl?: string) {
  if (!siteUrl || /^https?:\/\//.test(path)) return path
  try {
    return new URL(path.replace(/^\//, ''), siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`).href
  } catch {
    return path
  }
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function readBody(req: IncomingMessage, limit: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    req.on('data', (c: Buffer) => {
      size += c.length
      if (size > limit) {
        reject(new Error('Payload too large'))
        req.destroy()
      } else chunks.push(c)
    })
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

/**
 * Admin panel support.
 *  - Dev server: `/__admin/*` endpoints let /admin/ save content.json and
 *    upload images straight to disk (same-origin requests only).
 *  - Build: the SEO tags in index.html are filled from content.json, and a
 *    copy of it is published as /admin/content.json for the admin to load.
 */
function portfolioAdmin(): Plugin {
  let lastAdminWrite = 0
  return {
    name: 'portfolio-admin',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        if (!html.includes('%%SEO_')) return html
        const c = JSON.parse(readFileSync(CONTENT, 'utf8'))
        return html
          .replaceAll('%%SEO_TITLE%%', esc(c.seo.title))
          .replaceAll('%%SEO_DESCRIPTION%%', esc(c.seo.description))
          .replaceAll('%%SEO_SHARE%%', esc(c.seo.shareDescription))
          .replaceAll('%%SEO_NAME%%', esc(c.site.name))
          .replaceAll('%%SEO_IMAGE%%', esc(absolute(c.seo.image || '/assets/og-image.jpg', c.seo.siteUrl)))
          .replace('%%SEO_URL_TAGS%%', c.seo.siteUrl ? `<link rel="canonical" href="${esc(c.seo.siteUrl)}" />
    <meta property="og:url" content="${esc(c.seo.siteUrl)}" />` : '')
      },
    },
    // Saves made from the admin refresh its preview themselves; don't reload every open tab.
    handleHotUpdate({ file }) {
      if (Date.now() - lastAdminWrite < 3000 && (file === CONTENT.replace(/\\/g, '/') || file.includes('/public/uploads/'))) return []
    },
    configureServer(server) {
      server.middlewares.use('/__admin', async (req, res) => {
        try {
          const url = new URL(req.url ?? '/', 'http://local')
          if (req.method === 'GET' && url.pathname === '/status') return send(res, 200, { mode: 'local' })
          if (req.method === 'GET' && url.pathname === '/content') return send(res, 200, JSON.parse(readFileSync(CONTENT, 'utf8')))

          // writes: same-origin only, so other sites can't post to the dev server
          const origin = req.headers.origin
          if (req.method !== 'POST' || !origin || new URL(origin).host !== req.headers.host) return send(res, 403, { error: 'Forbidden' })

          if (url.pathname === '/content') {
            const data = JSON.parse((await readBody(req, 4 * 1024 * 1024)).toString('utf8'))
            if (!data || typeof data !== 'object' || !Array.isArray(data.projects) || !data.site) throw new Error('Not a content document')
            lastAdminWrite = Date.now()
            writeFileSync(CONTENT, JSON.stringify(data, null, 2) + '\n')
            return send(res, 200, { ok: true })
          }
          if (url.pathname === '/upload') {
            const name = (url.searchParams.get('name') ?? '').replace(/[^a-z0-9._-]/gi, '-')
            if (!/^[a-z0-9][a-z0-9._-]*\.(webp|png|jpe?g|gif|svg|avif)$/i.test(name)) throw new Error('Bad file name')
            const data = await readBody(req, 15 * 1024 * 1024)
            mkdirSync(UPLOADS, { recursive: true })
            lastAdminWrite = Date.now()
            writeFileSync(join(UPLOADS, name), data)
            return send(res, 200, { path: `/uploads/${name}` })
          }
          send(res, 404, { error: 'Not found' })
        } catch (e) {
          send(res, 400, { error: e instanceof Error ? e.message : 'Bad request' })
        }
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'admin/content.json', source: readFileSync(CONTENT, 'utf8') })
    },
  }
}

export default defineConfig({
  // GitHub Pages serves the site from /<repo>/ — the deploy workflow sets BASE_PATH
  base: process.env.BASE_PATH || '/',
  plugins: [react(), tailwindcss(), portfolioAdmin()],
  server: { port: 5173, strictPort: false },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1400,
    rolldownOptions: {
      input: {
        main: join(ROOT, 'index.html'),
        admin: join(ROOT, 'admin/index.html'),
      },
    },
  },
})
