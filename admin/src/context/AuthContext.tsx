import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { ApiError, api } from '@/api'
import { AuthContext } from '@/context/useAuth'
import type { AdminUser } from '@/types'

const PREVIEW_SESSION_KEY = 'brightstart_admin_preview_user'
const PREVIEW_AUTH_ALLOWED =
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_PREVIEW_AUTH !== 'false'

function isBackendUnavailableError(err: unknown): boolean {
  if (!(err instanceof ApiError)) return true
  if (err.status === 501) return false
  return err.status === 404 || err.status === 405 || err.status >= 500
}

function readPreviewUser(): AdminUser | null {
  try {
    const raw = sessionStorage.getItem(PREVIEW_SESSION_KEY)
    return raw ? (JSON.parse(raw) as AdminUser) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null)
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

  const login = async (email: string, password: string): Promise<AdminUser> => {
    try {
      const data = await api.login(email, password)
      setUser(data.user)
      setIsPreviewMode(false)
      sessionStorage.removeItem(PREVIEW_SESSION_KEY)
      return data.user
    } catch (err) {
      // Allow immediate UI inspection in dev & prototype builds before /api/admin backend is live,
      // while preserving real backend 400/401/403 authentication errors when an API is attached.
      if (PREVIEW_AUTH_ALLOWED && isBackendUnavailableError(err)) {
        const displayName =
          email
            .split('@')[0]
            .replace(/[._-]+/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase()) || 'BrightStart Admin'
        const previewUser: AdminUser = {
          id: 'preview-admin',
          name: displayName,
          email,
          role: 'admin',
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
    let workosLogoutUrl: string | null = null
    try {
      if (!isPreviewMode) {
        const res = await api.logout()
        workosLogoutUrl = res.logoutUrl ?? null
      }
    } finally {
      sessionStorage.removeItem(PREVIEW_SESSION_KEY)
      setUser(null)
      setIsPreviewMode(false)
    }
    if (workosLogoutUrl) {
      window.location.href = workosLogoutUrl
    }
  }

  const updateCurrentUser = useCallback(
    (patch: Partial<AdminUser>) => {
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

  return (
    <AuthContext.Provider value={{ user, loading, isPreviewMode, login, logout, updateCurrentUser }}>
      {children}
    </AuthContext.Provider>
  )
}
