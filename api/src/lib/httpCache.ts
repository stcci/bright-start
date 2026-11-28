import crypto from 'node:crypto'
import type { Context } from 'hono'

/**
 * Responds with JSON plus a weak ETag and Cache-Control header.
 * Returns HTTP 304 Not Modified when the client's If-None-Match matches.
 */
export function sendCachedJson(
  c: Context,
  payload: unknown,
  cacheControl = 'public, max-age=30, stale-while-revalidate=300',
): Response {
  const body = JSON.stringify(payload)
  const hash = crypto.createHash('sha256').update(body).digest('base64url').slice(0, 22)
  const etag = `W/"${hash}"`

  c.header('ETag', etag)
  c.header('Cache-Control', cacheControl)

  const ifNoneMatch = c.req.header('if-none-match')
  if (ifNoneMatch) {
    const candidates = ifNoneMatch.split(',').map((t) => t.trim())
    if (candidates.includes(etag) || candidates.includes('*')) {
      return c.body(null, 304)
    }
  }

  return c.body(body, 200, { 'Content-Type': 'application/json; charset=UTF-8' })
}
