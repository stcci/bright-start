import net from 'node:net'
import type { Context } from 'hono'
import { getConnInfo } from '@hono/node-server/conninfo'

function normalizeIp(raw: string | undefined | null): string | null {
  if (!raw) return null
  let value = raw.trim()
  if (!value) return null

  // Handle IPv4-mapped IPv6 addresses like ::ffff:127.0.0.1
  if (value.startsWith('::ffff:')) {
    const v4 = value.slice('::ffff:'.length)
    if (net.isIP(v4) === 4) {
      value = v4
    }
  }

  // Strip optional brackets/port from forwarded headers (e.g. [::1]:12345 or 1.2.3.4:5678)
  if (value.startsWith('[')) {
    const closing = value.indexOf(']')
    if (closing > 1) value = value.slice(1, closing)
  } else if (value.includes('.') && value.includes(':')) {
    value = value.split(':')[0] ?? value
  }

  return net.isIP(value) !== 0 ? value : null
}

/**
 * Extracts the client IP address for security audit recording.
 * Checks Cloudflare / reverse-proxy headers first, then falls back to the Node socket peer address.
 */
export function getClientIp(c: Context): string | null {
  const cfIp = normalizeIp(c.req.header('cf-connecting-ip'))
  if (cfIp) return cfIp

  const realIp = normalizeIp(c.req.header('x-real-ip'))
  if (realIp) return realIp

  const xff = c.req.header('x-forwarded-for')
  if (xff) {
    for (const part of xff.split(',')) {
      const candidate = normalizeIp(part)
      if (candidate) return candidate
    }
  }

  try {
    const info = getConnInfo(c)
    const remote = normalizeIp(info.remote.address)
    if (remote) return remote
  } catch {
    // Non-Node runtime or missing socket
  }

  return null
}
