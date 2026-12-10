import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { PortalLayout } from '@/components/PortalLayout'
import { LoginPage } from '@/pages/LoginPage'
import { AcceptInvitePage } from '@/pages/AcceptInvitePage'
import { ResetPasswordPage } from '@/pages/ResetPasswordPage'
import { PortalDashboardPage } from '@/modules/dashboard/PortalDashboardPage'
import { PortalDirectoryPage } from '@/modules/directory/PortalDirectoryPage'
import { AccountPage } from '@/modules/profile/AccountPage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/invite/:token" element={<AcceptInvitePage />} />
          <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<PortalLayout />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<PortalDashboardPage />} />
              <Route path="/directory" element={<PortalDirectoryPage />} />
              <Route path="/profile" element={<AccountPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
