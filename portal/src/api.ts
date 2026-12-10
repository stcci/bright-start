import type {
  PortalDirectoryResponse,
  PortalOverviewResponse,
  PortalProfileRecord,
  PortalUser,
} from '@/types'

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
  getMe: () =>
    apiFetch<{ success: boolean; user?: PortalUser }>('/api/portal/me', {
      skipAuthRedirect: true,
    }),
  login: (email: string, password: string) =>
    apiFetch<{ success: boolean; user: PortalUser }>('/api/portal/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      skipAuthRedirect: true,
    }),
  forgotPassword: (email: string) =>
    apiFetch<{ success: boolean }>('/api/portal/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
      skipAuthRedirect: true,
    }),
  verifyForgotOtp: (email: string, code: string) =>
    apiFetch<{
      ok: boolean
      resetTicket: string
      email: string
      fullName: string
      expiresAt: string
    }>('/api/portal/forgot-password/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, code }),
      skipAuthRedirect: true,
    }),
  completeForgotOtp: (resetTicket: string, password: string) =>
    apiFetch<{ ok: boolean; email: string; targetPortal: 'admin' | 'portal' }>(
      '/api/portal/forgot-password/complete',
      {
        method: 'POST',
        body: JSON.stringify({ resetTicket, password }),
        skipAuthRedirect: true,
      },
    ),
  getPasswordReset: (token: string) =>
    apiFetch<{
      ok: boolean
      reset: {
        email: string
        fullName: string
        targetPortal: 'admin' | 'portal'
        expiresAt: string
      }
    }>(`/api/password-resets/${encodeURIComponent(token)}`, { skipAuthRedirect: true }),
  completePasswordReset: (token: string, password: string) =>
    apiFetch<{ ok: boolean; email: string; targetPortal: 'admin' | 'portal' }>(
      `/api/password-resets/${encodeURIComponent(token)}/complete`,
      {
        method: 'POST',
        body: JSON.stringify({ password }),
        skipAuthRedirect: true,
      },
    ),
  getInvitation: (token: string) =>
    apiFetch<{
      ok: boolean
      invitation: {
        email: string
        fullName: string
        role: string
        roleLabel: string
        targetPortal: 'admin' | 'portal'
        districtName: string | null
        districtShortName: string | null
        schoolName: string | null
        expiresAt: string
      }
    }>(`/api/invitations/${encodeURIComponent(token)}`, { skipAuthRedirect: true }),
  acceptInvitation: (token: string, payload: { fullName: string; password: string }) =>
    apiFetch<{ ok: boolean; email: string; role: string; targetPortal: 'admin' | 'portal' }>(
      `/api/invitations/${encodeURIComponent(token)}/accept`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
        skipAuthRedirect: true,
      },
    ),
  logout: () => apiFetch<{ success: boolean }>('/api/portal/logout', { method: 'POST' }),

  getOverview: () => apiFetch<PortalOverviewResponse>('/api/portal/overview'),
  getDirectory: () => apiFetch<PortalDirectoryResponse>('/api/portal/directory'),

  getProfile: () => apiFetch<{ ok: boolean; profile: PortalProfileRecord }>('/api/portal/profile'),
  updateProfile: (payload: { fullName: string; phone?: string | null }) =>
    apiFetch<{ ok: boolean; profile: PortalProfileRecord }>('/api/portal/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    apiFetch<{ ok: boolean }>('/api/portal/profile/password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getAvatar: () => apiFetch<{ avatarUrl: string | null }>('/api/portal/profile/avatar'),
  uploadAvatar: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return apiFetch<{ ok: boolean; avatarMediaAssetId: string; avatarUrl: string }>(
      '/api/portal/profile/avatar',
      { method: 'POST', body: form },
    )
  },
  deleteAvatar: () =>
    apiFetch<{ ok: boolean; avatarUrl: null }>('/api/portal/profile/avatar', {
      method: 'DELETE',
    }),
}
