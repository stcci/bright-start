import { useEffect, useState, type ReactNode } from 'react'
import { api } from '@/api'
import { AuthContext } from '@/context/useAuth'
import type { AdminUser } from '@/types'

const PREVIEW_SESSION_KEY = 'brightstart_admin_preview_user'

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
          const preview = import.meta.env.DEV ? readPreviewUser() : null
          setUser(preview)
          setIsPreviewMode(Boolean(preview))
        }
      })
      .catch(() => {
        if (!mounted) return
        const preview = import.meta.env.DEV ? readPreviewUser() : null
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
      // Allow immediate UI inspection during local development before /api/admin backend is live
      if (import.meta.env.DEV) {
        const displayName =
          email
            .split('@')[0]
            .replace(/[._-]+/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase()) || 'BrightStart Admin'
        const previewUser: AdminUser = {
          id: 'preview-admin',
          name: displayName,
          email,
          role: 'super_admin',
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

  return (
    <AuthContext.Provider value={{ user, loading, isPreviewMode, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
