import http from 'node:http'
import https from 'node:https'
import fs from 'node:fs'
import path from 'node:path'

const distArg = process.argv[2] ?? 'dist'
const distDir = path.resolve(process.cwd(), distArg)
const indexFile = path.join(distDir, 'index.html')
const distParent = path.basename(path.dirname(distDir))
const isPrivateAppDir = distParent === 'admin' || distParent === 'portal'

function isPrivateAppRequest(req) {
  if (isPrivateAppDir) return true
  const rawHost = String(req.headers['x-forwarded-host'] ?? req.headers.host ?? '').toLowerCase()
  return rawHost.startsWith('admin.') || rawHost.startsWith('portal.')
}

const port = Number(process.env.PORT ?? 4173)
const host = process.env.HOST ?? '0.0.0.0'
const rawUpstream = (
  process.env.API_UPSTREAM_URL ??
  process.env.VITE_API_PROXY_TARGET ??
  'http://localhost:4000'
).trim()

let upstreamUrl
try {
  upstreamUrl = new URL(rawUpstream)
} catch {
  console.error(`Invalid API_UPSTREAM_URL: "${rawUpstream}"`)
  process.exit(1)
}

if (!fs.existsSync(indexFile)) {
  console.error(`Build output not found at ${indexFile}. Run the app build first.`)
  process.exit(1)
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
}

const IMMUTABLE_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.svg',
  '.gif',
  '.ico',
  '.woff2',
  '.woff',
])

const HOP_BY_HOP_HEADERS = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailers',
  'transfer-encoding',
  'upgrade',
])

function getCacheControl(urlPath, ext) {
  if (urlPath === '/index.html' || urlPath === '/sw.js' || ext === '.html' || ext === '.webmanifest') {
    return 'no-cache'
  }
  if (urlPath.startsWith('/assets/') || IMMUTABLE_EXTENSIONS.has(ext)) {
    return 'public, max-age=31536000, immutable'
  }
  return 'public, max-age=3600'
}

function proxyToApi(req, res) {
  const isHttps = upstreamUrl.protocol === 'https:'
  const client = isHttps ? https : http
  const upstreamPort = upstreamUrl.port
    ? Number(upstreamUrl.port)
    : isHttps
      ? 443
      : 80

  const headers = {}
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue
    if (HOP_BY_HOP_HEADERS.has(key.toLowerCase())) continue
    headers[key] = value
  }

  const clientHost = req.headers.host ?? ''
  const existingForwardedFor = req.headers['x-forwarded-for']
  const remoteAddr = req.socket.remoteAddress ?? ''
  headers.host = upstreamUrl.host
  if (clientHost) {
    headers['x-forwarded-host'] = clientHost
  }
  headers['x-forwarded-proto'] =
    req.headers['x-forwarded-proto'] ?? (req.socket.encrypted ? 'https' : 'http')
  if (remoteAddr) {
    headers['x-forwarded-for'] = existingForwardedFor
      ? `${existingForwardedFor}, ${remoteAddr}`
      : remoteAddr
  }

  const basePath = upstreamUrl.pathname === '/' ? '' : upstreamUrl.pathname.replace(/\/$/, '')
  const proxyReq = client.request(
    {
      protocol: upstreamUrl.protocol,
      hostname: upstreamUrl.hostname,
      port: upstreamPort,
      method: req.method,
      path: `${basePath}${req.url ?? '/'}`,
      headers,
    },
    (proxyRes) => {
      const responseHeaders = {}
      for (const [key, value] of Object.entries(proxyRes.headers)) {
        if (value === undefined) continue
        if (HOP_BY_HOP_HEADERS.has(key.toLowerCase())) continue
        responseHeaders[key] = value
      }
      res.writeHead(proxyRes.statusCode ?? 502, responseHeaders)
      proxyRes.pipe(res)
    },
  )

  proxyReq.on('error', (err) => {
    console.error(`[proxy] ${req.method} ${req.url} -> ${upstreamUrl.origin} failed:`, err.message)
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify({ error: 'API upstream unavailable' }))
    } else {
      res.destroy()
    }
  })

  req.pipe(proxyReq)
}

function sendFile(req, res, filePath, urlPath, extraHeaders = {}) {
  const ext = path.extname(filePath).toLowerCase()
  const contentType = MIME_TYPES[ext] ?? 'application/octet-stream'
  const cacheControl = getCacheControl(urlPath, ext)

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('Not Found')
      return
    }

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stat.size,
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    })

    if (req.method === 'HEAD') {
      res.end()
      return
    }

    const stream = fs.createReadStream(filePath)
    stream.on('error', () => {
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
        res.end('Internal Server Error')
      } else {
        res.destroy()
      }
    })
    stream.pipe(res)
  })
}

const server = http.createServer((req, res) => {
  const rawUrl = req.url ?? '/'
  const pathname = rawUrl.split('?')[0] || '/'

  if (pathname === '/__health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ ok: true }))
    return
  }

  if (pathname === '/api' || pathname.startsWith('/api/')) {
    proxyToApi(req, res)
    return
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Method Not Allowed')
    return
  }

  let decodedPath
  try {
    decodedPath = decodeURIComponent(pathname)
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Bad Request')
    return
  }

  const relativePath = decodedPath.replace(/^\/+/, '')
  const candidate = path.resolve(distDir, relativePath)

  if (candidate !== distDir && !candidate.startsWith(`${distDir}${path.sep}`)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Forbidden')
    return
  }

  const privateApp = isPrivateAppRequest(req)

  if (!privateApp && decodedPath === '/sw.js') {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Not Found')
    return
  }

  if (privateApp && decodedPath === '/robots.txt') {
    const body = 'User-agent: *\nDisallow: /\n'
    res.writeHead(200, {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Length': Buffer.byteLength(body),
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(req.method === 'HEAD' ? undefined : body)
    return
  }

  if (privateApp && decodedPath === '/sitemap.xml') {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Not Found')
    return
  }

  if (relativePath && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    sendFile(req, res, candidate, decodedPath)
    return
  }

  // Missing versioned/static assets should return 404 rather than HTML.
  if (decodedPath.startsWith('/assets/')) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Not Found')
    return
  }

  sendFile(
    req,
    res,
    indexFile,
    '/index.html',
    privateApp ? { 'X-Robots-Tag': 'noindex, nofollow' } : {},
  )
})

server.listen(port, host, () => {
  console.log(
    `Serving ${distDir} on http://${host}:${port} (proxying /api/* -> ${upstreamUrl.origin})`,
  )
})
