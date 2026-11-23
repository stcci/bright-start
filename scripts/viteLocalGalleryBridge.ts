import fs from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import type { Plugin } from 'vite'

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
  'image/svg+xml': '.svg',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'video/ogg': '.ogv',
}

function readRequestBody(req: IncomingMessage, maxBytes = 60 * 1024 * 1024): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let total = 0
    req.on('data', (chunk: Buffer) => {
      total += chunk.length
      if (total > maxBytes) {
        reject(new Error('Payload too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

function sanitizeFileBase(name: string): string {
  const base = path.basename(name, path.extname(name))
  const clean = base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
  return clean || 'upload'
}

function resolveExtension(fileName: string, contentType: string): string {
  const rawExt = path.extname(fileName).toLowerCase()
  if (/^\.[a-z0-9]{2,5}$/.test(rawExt)) return rawExt
  const mime = contentType.split(';')[0]?.trim().toLowerCase() ?? ''
  return MIME_TO_EXT[mime] ?? '.bin'
}

/**
 * Dev-only Vite plugin shared by both the Public Website/Gallery (:5174) and Admin Portal (:5175).
 * Persists local uploads into `public/_local-uploads/` and syncs gallery state via
 * `.local-dev-store/gallery-state.json` + SSE live updates — zero database required.
 */
export function viteLocalGalleryBridge(repoRoot: string): Plugin {
  const storeDir = path.join(repoRoot, '.local-dev-store')
  const stateFile = path.join(storeDir, 'gallery-state.json')
  const uploadsDir = path.join(repoRoot, 'public', '_local-uploads')

  return {
    name: 'brightstart-local-gallery-bridge',
    apply: 'serve',
    configureServer(server) {
      fs.mkdirSync(storeDir, { recursive: true })
      fs.mkdirSync(uploadsDir, { recursive: true })

      const sseClients = new Set<ServerResponse>()
      let watchDebounce: ReturnType<typeof setTimeout> | null = null

      function broadcastUpdate() {
        const payload = `event: update\ndata: ${JSON.stringify({ ts: Date.now() })}\n\n`
        for (const client of sseClients) {
          try {
            client.write(payload)
          } catch {
            sseClients.delete(client)
          }
        }
      }

      let watcher: fs.FSWatcher | null = null
      try {
        watcher = fs.watch(storeDir, (_eventType, filename) => {
          if (filename && filename !== 'gallery-state.json') return
          if (watchDebounce) clearTimeout(watchDebounce)
          watchDebounce = setTimeout(broadcastUpdate, 70)
        })
      } catch {
        watcher = null
      }

      server.httpServer?.once('close', () => {
        if (watchDebounce) clearTimeout(watchDebounce)
        watcher?.close()
        for (const client of sseClients) {
          try {
            client.end()
          } catch {
            // ignore
          }
        }
        sseClients.clear()
      })

      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url ?? ''
        if (!rawUrl.startsWith('/__local-gallery')) {
          next()
          return
        }

        const parsed = new URL(rawUrl, 'http://localhost')
        const pathname = parsed.pathname

        // 1. Live SSE stream for instant cross-app sync (Admin -> Public Gallery)
        if (pathname === '/__local-gallery/events' && req.method === 'GET') {
          res.statusCode = 200
          res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
          res.setHeader('Cache-Control', 'no-cache, no-transform')
          res.setHeader('Connection', 'keep-alive')
          res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`)
          sseClients.add(res)
          req.on('close', () => {
            sseClients.delete(res)
          })
          return
        }

        // 2. Read current local gallery state JSON
        if (pathname === '/__local-gallery/state' && req.method === 'GET') {
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.setHeader('Cache-Control', 'no-store')
          if (!fs.existsSync(stateFile)) {
            res.statusCode = 200
            res.end(JSON.stringify({ initialized: false }))
            return
          }
          try {
            const raw = fs.readFileSync(stateFile, 'utf8')
            res.statusCode = 200
            res.end(raw)
          } catch {
            res.statusCode = 200
            res.end(JSON.stringify({ initialized: false }))
          }
          return
        }

        // 3. Persist updated local gallery state JSON atomically
        if (pathname === '/__local-gallery/state' && req.method === 'PUT') {
          try {
            const body = await readRequestBody(req, 15 * 1024 * 1024)
            const data = JSON.parse(body.toString('utf8')) as Record<string, unknown>
            const payload = JSON.stringify(
              {
                initialized: true,
                updatedAt: Date.now(),
                ...data,
              },
              null,
              2,
            )
            fs.mkdirSync(storeDir, { recursive: true })
            const tmpPath = `${stateFile}.${process.pid}.${Date.now()}.tmp`
            fs.writeFileSync(tmpPath, payload, 'utf8')
            fs.renameSync(tmpPath, stateFile)
            broadcastUpdate()
            res.statusCode = 200
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(JSON.stringify({ ok: true }))
          } catch (err) {
            res.statusCode = 400
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(
              JSON.stringify({
                ok: false,
                error: err instanceof Error ? err.message : 'Failed to save local gallery state',
              }),
            )
          }
          return
        }

        // 4. Save an uploaded photo/video binary into `public/_local-uploads/`
        if (pathname === '/__local-gallery/upload' && req.method === 'POST') {
          try {
            const body = await readRequestBody(req, 60 * 1024 * 1024)
            const headerName = req.headers['x-file-name']
            const rawName = decodeURIComponent(
              Array.isArray(headerName) ? headerName[0] : (headerName ?? 'upload'),
            )
            const contentType = String(req.headers['content-type'] ?? 'application/octet-stream')
            const ext = resolveExtension(rawName, contentType)
            const base = sanitizeFileBase(rawName)
            const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${base}${ext}`
            fs.mkdirSync(uploadsDir, { recursive: true })
            fs.writeFileSync(path.join(uploadsDir, uniqueName), body)

            res.statusCode = 200
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(
              JSON.stringify({
                ok: true,
                url: `/_local-uploads/${uniqueName}`,
                fileSizeBytes: body.length,
              }),
            )
          } catch (err) {
            res.statusCode = 400
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(
              JSON.stringify({
                ok: false,
                error: err instanceof Error ? err.message : 'Local upload failed',
              }),
            )
          }
          return
        }

        next()
      })
    },
  }
}
