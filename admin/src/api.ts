/**
 * Centralized API client for the BrightStart Admin application.
 * Mirrors the STCCI Admin pattern: sends credentials and redirects to /login on 401s.
 */

export interface ApiFetchOptions extends RequestInit {
  skipAuthRedirect?: boolean
}

export class ApiError extends Error {
  status: number
  data: unknown

  constructor(message: string, status: number, data: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

export async function apiFetch<T = Record<string, unknown>>(
  url: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string> | undefined) ?? {}),
  }

  if (options.body === undefined || options.body === null || options.body instanceof FormData) {
    delete headers['Content-Type']
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  })

  if (res.status === 401) {
    if (!options.skipAuthRedirect && window.location.pathname !== '/login') {
      window.location.href = '/login'
    }
  }

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>

  if (!res.ok) {
    const message =
      typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${res.status}`
    throw new ApiError(message, res.status, data)
  }

  return data as T
}

export const api = {
  getMe: () => apiFetch<{ success: boolean; user?: import('./types').AdminUser }>('/api/admin/me', {
    skipAuthRedirect: true,
  }),
  login: (email: string, password: string) =>
    apiFetch<{ success: boolean; user: import('./types').AdminUser }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      skipAuthRedirect: true,
    }),
  logout: () => apiFetch<{ success: boolean }>('/api/admin/logout', { method: 'POST' }),
  getDashboard: () => apiFetch('/api/admin/dashboard'),
  getGallery: () => apiFetch('/api/admin/gallery'),
  getStories: () => apiFetch('/api/admin/stories'),
}
