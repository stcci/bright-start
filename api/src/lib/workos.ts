import { WorkOS } from '@workos-inc/node'
import { env } from '../env.ts'

export function isWorkOSConfigured(): boolean {
  return Boolean(env.workosApiKey && env.workosClientId)
}

export function getWorkOS(): WorkOS {
  if (!isWorkOSConfigured()) {
    throw new Error(
      'WorkOS credentials are not configured. Set WORKOS_API_KEY and WORKOS_CLIENT_ID.',
    )
  }
  return new WorkOS(env.workosApiKey)
}

export function isRealWorkosUserId(workosId: string): boolean {
  return (
    workosId.startsWith('user_') &&
    !workosId.startsWith('user_dev_') &&
    !workosId.startsWith('user_prov_')
  )
}

export function splitFullName(fullName: string): { firstName: string; lastName?: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return { firstName: 'BrightStart' }
  if (parts.length === 1) return { firstName: parts[0] }
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(' '),
  }
}

export function extractWorkosSessionId(accessToken: string | undefined): string | undefined {
  if (!accessToken) return undefined
  const parts = accessToken.split('.')
  if (parts.length < 2 || !parts[1]) return undefined
  try {
    const decoded = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
      sid?: unknown
    }
    return typeof decoded.sid === 'string' && decoded.sid ? decoded.sid : undefined
  } catch {
    return undefined
  }
}

export function extractWorkosErrorMessage(err: unknown, fallback: string): string {
  if (!err || typeof err !== 'object') return fallback
  if ('errors' in err && Array.isArray(err.errors) && err.errors.length > 0) {
    const first = err.errors[0] as { message?: unknown }
    if (typeof first?.message === 'string' && first.message.trim()) {
      return first.message.trim()
    }
  }
  if ('rawData' in err && err.rawData && typeof err.rawData === 'object') {
    const raw = err.rawData as { error_description?: unknown; message?: unknown }
    if (typeof raw.error_description === 'string' && raw.error_description.trim()) {
      return raw.error_description.trim()
    }
    if (typeof raw.message === 'string' && raw.message.trim()) {
      return raw.message.trim()
    }
  }
  if (err instanceof Error && err.message) {
    return err.message
  }
  return fallback
}
