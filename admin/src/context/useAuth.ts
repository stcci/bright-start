import { createContext, useContext } from 'react'
import type { AdminUser } from '@/types'

export interface AuthContextValue {
  user: AdminUser | null
  loading: boolean
  isPreviewMode: boolean
  login: (email: string, password: string) => Promise<AdminUser>
  logout: () => Promise<void>
  updateCurrentUser: (patch: Partial<AdminUser>) => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
