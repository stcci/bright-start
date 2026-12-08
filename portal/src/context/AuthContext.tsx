import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { ApiError, api } from '@/api'
import { PortalAuthContext } from '@/context/useAuth'
import type { PortalUser, PortalUserRole } from '@/types'

const PREVIEW_SESSION_KEY = 'brightstart_portal_preview_user'
const PREVIEW_AUTH_ALLOWED =
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_PREVIEW_AUTH !== 'false'

function isBackendUnavailableError(err: unknown): boolean {
  if (!(err instanceof ApiError)) return true
  if (err.status === 501) return false
  return err.status === 404 || err.status === 405 || err.status >= 500
}

function readPreviewUser(): PortalUser | null {
  try {
    const raw = sessionStorage.getItem(PREVIEW_SESSION_KEY)
    return raw ? (JSON.parse(raw) as PortalUser) : null
  } catch {
    return null
  }
}

function buildPreviewScope(role: PortalUserRole): Pick<
  PortalUser,
  'districtId' | 'districtName' | 'districtShortName' | 'schoolId' | 'schoolName' | 'schoolCommunity'
> {
  if (role === 'regional_director') {
    return {
      districtId: null,
      districtName: null,
      districtShortName: null,
      schoolId: null,
      schoolName: null,
      schoolCommunity: null,
    }
  }
  if (role === 'district_director' || role === 'siso' || role === 'stem_coordinator') {
    return {
      districtId: 'preview-stma',
      districtName: 'Sekondi-Takoradi Metropolitan Assembly',
      districtShortName: 'STMA',
      schoolId: null,
      schoolName: null,
      schoolCommunity: null,
    }
  }
  return {
    districtId: 'preview-stma',
    districtName: 'Sekondi-Takoradi Metropolitan Assembly',
    districtShortName: 'STMA',
    schoolId: 'preview-stjohn',
    schoolName: 'St. John The Baptist Catholic Primary (Essaman)',
    schoolCommunity: 'Essaman',
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PortalUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [isPreviewMode, setIsPreviewMode] = useState(false)

  useEffect(() => {
    let mounted = true

    api
      .getMe()
      .then((data) => {
        if (!mounted) return
        if (data.success && data.user) {
          setUser(data.user)
          setIsPreviewMode(false)
        } else {
          const preview = PREVIEW_AUTH_ALLOWED ? readPreviewUser() : null
          setUser(preview)
          setIsPreviewMode(Boolean(preview))
        }
      })
      .catch(() => {
        if (!mounted) return
        const preview = PREVIEW_AUTH_ALLOWED ? readPreviewUser() : null
        setUser(preview)
        setIsPreviewMode(Boolean(preview))
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [])

  const login = async (email: string, password: string): Promise<PortalUser> => {
    try {
      const data = await api.login(email, password)
      setUser(data.user)
      setIsPreviewMode(false)
      sessionStorage.removeItem(PREVIEW_SESSION_KEY)
      return data.user
    } catch (err) {
      if (PREVIEW_AUTH_ALLOWED && isBackendUnavailableError(err)) {
        const displayName =
          email
            .split('@')[0]
            .replace(/[._-]+/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase()) || 'BrightStart Educator'
        const previewUser: PortalUser = {
          id: 'preview-portal-user',
          name: displayName,
          email,
          role: 'teacher',
          ...buildPreviewScope('teacher'),
        }
        sessionStorage.setItem(PREVIEW_SESSION_KEY, JSON.stringify(previewUser))
        setUser(previewUser)
        setIsPreviewMode(true)
        return previewUser
      }
      throw err
    }
  }

  const logout = async () => {
    try {
      if (!isPreviewMode) {
        await api.logout()
      }
    } finally {
      sessionStorage.removeItem(PREVIEW_SESSION_KEY)
      setUser(null)
      setIsPreviewMode(false)
    }
  }

  const updateCurrentUser = useCallback(
    (patch: Partial<PortalUser>) => {
      setUser((prev) => {
        if (!prev) return prev
        const next = { ...prev, ...patch }
        if (isPreviewMode) {
          try {
            sessionStorage.setItem(PREVIEW_SESSION_KEY, JSON.stringify(next))
          } catch {
            // Ignore storage errors
          }
        }
        return next
      })
    },
    [isPreviewMode],
  )

  const switchPreviewRole = useCallback(
    (role: PortalUserRole) => {
      if (!isPreviewMode) return
      setUser((prev) => {
        if (!prev) return prev
        const next: PortalUser = {
          ...prev,
          role,
          ...buildPreviewScope(role),
        }
        try {
          sessionStorage.setItem(PREVIEW_SESSION_KEY, JSON.stringify(next))
        } catch {
          // Ignore storage errors
        }
        return next
      })
    },
    [isPreviewMode],
  )

  return (
    <PortalAuthContext.Provider
      value={{
        user,
        loading,
        isPreviewMode,
        login,
        logout,
        updateCurrentUser,
        switchPreviewRole,
      }}
    >
      {children}
    </PortalAuthContext.Provider>
  )
}
