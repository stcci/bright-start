import { useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ResetPasswordView } from '@brightstart/ui'
import { ApiError, api } from '@/api'

function formatResetError(err: unknown): string {
  if (err instanceof ApiError) {
    return err.message
  }
  return 'This password reset link is invalid or could not be verified. Request a new link from the sign-in screen.'
}

export function ResetPasswordPage() {
  const navigate = useNavigate()
  const { token = '' } = useParams<{ token: string }>()

  const handleGoToLogin = useCallback(() => {
    navigate('/login', { replace: true })
  }, [navigate])

  return (
    <ResetPasswordView
      key={token}
      token={token}
      portalLabel="LMS & M&E Portal"
      pageClassName="bs-portal-login-page"
      cardClassName="bs-portal-login-card"
      loadReset={api.getPasswordReset}
      completeReset={api.completePasswordReset}
      onGoToLogin={handleGoToLogin}
      formatError={formatResetError}
    />
  )
}
