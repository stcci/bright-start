/**
 * Centralized API client for the BrightStart Admin application.
 * Mirrors the STCCI Admin pattern: sends credentials and redirects to /login on 401s.
 */

import type {
  CategoryRecord,
  LinkedCategoryItem,
  MediaVisibility,
  CategoryScope,
} from '@/modules/gallery/galleryCategoriesData'
import type { StoryRecord } from '@/modules/gallery/galleryStoriesData'
import type {
  DirectoryPartnerRoleType,
  DirectorySnapshot,
  DirectoryUserRole,
} from '@/modules/directory/directoryTypes'
import type {
  AuditLoginsResponse,
  AuditLogsResponse,
  AuditRange,
} from '@/modules/audit/auditTypes'

export interface AdminProfileRecord {
  id: string
  name: string
  email: string
  phone: string | null
  role: 'admin'
  isActive: boolean
  avatarUrl: string | null
  authProvider: 'workos' | 'dev_bypass'
  createdAt: string
  updatedAt: string
  stats: {
    totalLogins: number
    actionsRecorded: number
  }
  recentLogins: {
    id: string
    ipAddress: string | null
    loggedInAt: string
  }[]
}

/** Shape returned by every gallery mutation and the GET /api/admin/gallery snapshot. */
export interface GallerySnapshot {
  mediaLibrary: LinkedCategoryItem[]
  archivedMedia?: LinkedCategoryItem[]
  stories: StoryRecord[]
  galleryCategories: CategoryRecord[]
  storyCategories: CategoryRecord[]
}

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
  // — Auth —
  getMe: () =>
    apiFetch<{ success: boolean; user?: import('./types').AdminUser }>('/api/admin/me', {
      skipAuthRedirect: true,
    }),
  login: (email: string, password: string) =>
    apiFetch<{ success: boolean; user: import('./types').AdminUser }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      skipAuthRedirect: true,
    }),
  forgotPassword: (email: string) =>
    apiFetch<{ success: boolean }>('/api/admin/forgot-password', {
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
    }>('/api/admin/forgot-password/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, code }),
      skipAuthRedirect: true,
    }),
  completeForgotOtp: (resetTicket: string, password: string) =>
    apiFetch<{ ok: boolean; email: string; targetPortal: 'admin' | 'portal' }>(
      '/api/admin/forgot-password/complete',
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
  logout: () => apiFetch<{ success: boolean }>('/api/admin/logout', { method: 'POST' }),

  // — Gallery snapshot —
  getGallery: () => apiFetch<GallerySnapshot>('/api/admin/gallery'),

  // — Media —
  uploadFile: (file: File, folder = 'media') => {
    const form = new FormData()
    form.append('file', file)
    form.append('folder', folder)
    return apiFetch<{
      ok: boolean
      objectKey: string
      url: string
      fileSizeBytes: number
      mediaType: 'image' | 'video'
    }>('/api/admin/uploads', { method: 'POST', body: form })
  },
  createMedia: (items: {
    title?: string | null
    hasTitle?: boolean
    schoolName?: string | null
    caption?: string
    mediaType: 'image' | 'video'
    objectKey: string
    thumbnailKey?: string | null
    duration?: string
    fileSizeBytes: number
    visibility?: MediaVisibility
    uploadedAt: string
    categoryIds?: string[]
    primaryCategoryId?: string | null
  }[]) =>
    apiFetch<GallerySnapshot & { ok: boolean; createdIds: string[] }>(
      '/api/admin/gallery/media',
      { method: 'POST', body: JSON.stringify({ items }) },
    ),
  updateMedia: (
    id: string,
    patch: {
      title?: string | null
      hasTitle?: boolean
      schoolName?: string | null
      caption?: string | null
      visibility?: MediaVisibility
      uploadedAt?: string
      categoryIds?: string[]
      primaryCategoryId?: string | null
    },
  ) =>
    apiFetch<GallerySnapshot & { ok: boolean }>(`/api/admin/gallery/media/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  batchUpdateVisibility: (ids: string[], visibility: MediaVisibility) =>
    apiFetch<GallerySnapshot & { ok: boolean }>('/api/admin/gallery/media-visibility', {
      method: 'PATCH',
      body: JSON.stringify({ ids, visibility }),
    }),
  archiveMedia: (ids: string[]) =>
    apiFetch<GallerySnapshot & { ok: boolean }>('/api/admin/gallery/media/archive', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    }),
  restoreMedia: (ids: string[]) =>
    apiFetch<GallerySnapshot & { ok: boolean }>('/api/admin/gallery/media/restore', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    }),
  deleteMedia: (ids: string[]) =>
    apiFetch<GallerySnapshot & { ok: boolean }>('/api/admin/gallery/media', {
      method: 'DELETE',
      body: JSON.stringify({ ids }),
    }),

  // — Stories —
  createStory: (story: Omit<StoryRecord, 'updatedLabel'>) =>
    apiFetch<GallerySnapshot & { ok: boolean; id: string }>('/api/admin/stories', {
      method: 'POST',
      body: JSON.stringify(story),
    }),
  updateStory: (id: string, patch: Partial<Omit<StoryRecord, 'id' | 'updatedLabel'>>) =>
    apiFetch<GallerySnapshot & { ok: boolean }>(`/api/admin/stories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  deleteStory: (id: string) =>
    apiFetch<GallerySnapshot & { ok: boolean }>(`/api/admin/stories/${id}`, {
      method: 'DELETE',
    }),

  // — Categories —
  createCategory: (scope: CategoryScope, name: string, color: string) =>
    apiFetch<GallerySnapshot & { ok: boolean; id: string }>('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify({ scope, name, color }),
    }),
  updateCategory: (
    id: string,
    patch: { name?: string; color?: string; visibility?: CategoryRecord['visibility'] },
  ) =>
    apiFetch<GallerySnapshot & { ok: boolean }>(`/api/admin/categories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  deleteCategory: (id: string) =>
    apiFetch<GallerySnapshot & { ok: boolean }>(`/api/admin/categories/${id}`, {
      method: 'DELETE',
    }),

  // — Account & Profile —
  getProfile: () => apiFetch<{ ok: boolean; profile: AdminProfileRecord }>('/api/admin/profile'),
  updateProfile: (payload: { fullName: string; phone?: string | null }) =>
    apiFetch<{ ok: boolean; profile: AdminProfileRecord }>('/api/admin/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    apiFetch<{ ok: boolean }>('/api/admin/profile/password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getAvatar: () => apiFetch<{ avatarUrl: string | null }>('/api/admin/profile/avatar'),
  uploadAvatar: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return apiFetch<{ ok: boolean; avatarMediaAssetId: string; avatarUrl: string }>(
      '/api/admin/profile/avatar',
      { method: 'POST', body: form },
    )
  },
  deleteAvatar: () =>
    apiFetch<{ ok: boolean; avatarUrl: null }>('/api/admin/profile/avatar', {
      method: 'DELETE',
    }),

  // — Directory (Districts, Schools, Partners, Users & Roles) —
  getAdminDirectory: () => apiFetch<DirectorySnapshot>('/api/admin/directory'),

  createDistrict: (payload: {
    name: string
    shortName: string
    accentColor: string
    logoKey?: string | null
    sortOrder?: number
  }) =>
    apiFetch<DirectorySnapshot & { ok: boolean; id: string }>('/api/admin/directory/districts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateDistrict: (
    id: string,
    patch: {
      name?: string
      shortName?: string
      accentColor?: string
      logoKey?: string | null
      sortOrder?: number
    },
  ) =>
    apiFetch<DirectorySnapshot & { ok: boolean }>(`/api/admin/directory/districts/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  deleteDistrict: (id: string) =>
    apiFetch<DirectorySnapshot & { ok: boolean }>(`/api/admin/directory/districts/${id}`, {
      method: 'DELETE',
    }),

  createSchool: (payload: {
    districtId: string
    name: string
    community: string
    coverImageKey?: string | null
    sortOrder?: number
  }) =>
    apiFetch<DirectorySnapshot & { ok: boolean; id: string }>('/api/admin/directory/schools', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateSchool: (
    id: string,
    patch: {
      districtId?: string
      name?: string
      community?: string
      coverImageKey?: string | null
      sortOrder?: number
    },
  ) =>
    apiFetch<DirectorySnapshot & { ok: boolean }>(`/api/admin/directory/schools/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  deleteSchool: (id: string) =>
    apiFetch<DirectorySnapshot & { ok: boolean }>(`/api/admin/directory/schools/${id}`, {
      method: 'DELETE',
    }),

  createPartner: (payload: {
    name: string
    shortName: string
    roleType: DirectoryPartnerRoleType
    tagline?: string | null
    logoKey?: string | null
    photoKey?: string | null
    websiteUrl?: string | null
    accentColor: string
    isActive?: boolean
    sortOrder?: number
  }) =>
    apiFetch<DirectorySnapshot & { ok: boolean; id: string }>('/api/admin/directory/partners', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updatePartner: (
    id: string,
    patch: {
      name?: string
      shortName?: string
      roleType?: DirectoryPartnerRoleType
      tagline?: string | null
      logoKey?: string | null
      photoKey?: string | null
      websiteUrl?: string | null
      accentColor?: string
      isActive?: boolean
      sortOrder?: number
    },
  ) =>
    apiFetch<DirectorySnapshot & { ok: boolean }>(`/api/admin/directory/partners/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  deletePartner: (id: string) =>
    apiFetch<DirectorySnapshot & { ok: boolean }>(`/api/admin/directory/partners/${id}`, {
      method: 'DELETE',
    }),

  createUser: (payload: {
    fullName: string
    email: string
    phone?: string | null
    password?: string
    role: DirectoryUserRole
    districtId?: string | null
    schoolId?: string | null
    isActive?: boolean
  }) =>
    apiFetch<DirectorySnapshot & { ok: boolean; id: string }>('/api/admin/directory/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateUser: (
    id: string,
    patch: {
      fullName?: string
      email?: string
      phone?: string | null
      password?: string
      role?: DirectoryUserRole
      districtId?: string | null
      schoolId?: string | null
      isActive?: boolean
    },
  ) =>
    apiFetch<DirectorySnapshot & { ok: boolean }>(`/api/admin/directory/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  archiveUser: (id: string) =>
    apiFetch<DirectorySnapshot & { ok: boolean }>(`/api/admin/directory/users/${id}/archive`, {
      method: 'POST',
    }),
  restoreUser: (id: string) =>
    apiFetch<DirectorySnapshot & { ok: boolean }>(`/api/admin/directory/users/${id}/restore`, {
      method: 'POST',
    }),
  deleteUser: (id: string) =>
    apiFetch<DirectorySnapshot & { ok: boolean }>(`/api/admin/directory/users/${id}`, {
      method: 'DELETE',
    }),

  // — User Invitations —
  getInvitations: () =>
    apiFetch<{ invitations: import('@/modules/directory/directoryTypes').PendingInvitation[] }>(
      '/api/admin/invitations',
    ),
  createInvitation: (payload: {
    fullName: string
    email: string
    phone?: string | null
    role: DirectoryUserRole
    districtId?: string | null
    schoolId?: string | null
  }) =>
    apiFetch<{
      ok: boolean
      id: string
      delivery: 'resend' | 'dev_preview'
      inviteUrl?: string
      invitations: import('@/modules/directory/directoryTypes').PendingInvitation[]
    }>('/api/admin/invitations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  resendInvitation: (id: string) =>
    apiFetch<{
      ok: boolean
      delivery: 'resend' | 'dev_preview'
      inviteUrl?: string
      invitations: import('@/modules/directory/directoryTypes').PendingInvitation[]
    }>(`/api/admin/invitations/${id}/resend`, { method: 'POST' }),
  revokeInvitation: (id: string) =>
    apiFetch<{
      ok: boolean
      invitations: import('@/modules/directory/directoryTypes').PendingInvitation[]
    }>(`/api/admin/invitations/${id}`, { method: 'DELETE' }),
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

  // — Audit Logs & Login Telemetry —
  getAuditLogs: (params: {
    schema?: string
    search?: string
    from?: string
    to?: string
    before?: string
    after?: string
    sort?: 'newest' | 'oldest'
    page?: number
    pageSize?: number
  }) => {
    const qs = new URLSearchParams()
    if (params.schema && params.schema !== 'all') qs.set('schema', params.schema)
    if (params.search?.trim()) qs.set('search', params.search.trim())
    if (params.from) qs.set('from', params.from)
    if (params.to) qs.set('to', params.to)
    if (params.before) qs.set('before', params.before)
    if (params.after) qs.set('after', params.after)
    if (params.sort) qs.set('sort', params.sort)
    if (params.page) qs.set('page', String(params.page))
    if (params.pageSize) qs.set('pageSize', String(params.pageSize))
    const query = qs.toString()
    return apiFetch<AuditLogsResponse>(`/api/admin/audit/logs${query ? `?${query}` : ''}`)
  },
  getAuditLogins: (params: {
    range?: AuditRange
    role?: string
    search?: string
    from?: string
    to?: string
    before?: string
    after?: string
    sort?: 'newest' | 'oldest'
    page?: number
    pageSize?: number
  }) => {
    const qs = new URLSearchParams()
    if (params.range) qs.set('range', params.range)
    if (params.role && params.role !== 'all') qs.set('role', params.role)
    if (params.search?.trim()) qs.set('search', params.search.trim())
    if (params.from) qs.set('from', params.from)
    if (params.to) qs.set('to', params.to)
    if (params.before) qs.set('before', params.before)
    if (params.after) qs.set('after', params.after)
    if (params.sort) qs.set('sort', params.sort)
    if (params.page) qs.set('page', String(params.page))
    if (params.pageSize) qs.set('pageSize', String(params.pageSize))
    const query = qs.toString()
    return apiFetch<AuditLoginsResponse>(`/api/admin/audit/logins${query ? `?${query}` : ''}`)
  },
}
