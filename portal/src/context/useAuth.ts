import { createContext, useContext } from 'react'
import type { PortalUser, PortalUserRole } from '@/types'

export interface PortalAuthContextValue {
  user: PortalUser | null
  loading: boolean
  isPreviewMode: boolean
  login: (email: string, password: string) => Promise<PortalUser>
  logout: () => Promise<void>
  updateCurrentUser: (patch: Partial<PortalUser>) => void
  switchPreviewRole: (role: PortalUserRole) => void
}

export const PortalAuthContext = createContext<PortalAuthContextValue | null>(null)

export function useAuth(): PortalAuthContextValue {
  const ctx = useContext(PortalAuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
