import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react'
import { api } from '@/api'
import { useAuth } from '@/context/useAuth'

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  workos_not_configured: 'WorkOS AuthKit is not configured on this server yet.',
  invalid_state: 'Sign-in session expired or could not be verified. Please try again.',
  auth_cancelled: 'Sign-in was cancelled. Please try again when ready.',
  account_deactivated: 'This administrator account has been deactivated.',
  unauthorized_role: 'Your account does not have permission to access the Admin Console.',
  auth_failed: 'Unable to complete WorkOS sign-in. Please try again.',
}

function resolveCallbackError(code: string | null): string {
  if (!code) return ''
  return AUTH_ERROR_MESSAGES[code] ?? 'Unable to complete sign-in. Please try again.'
}

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const [mode, setMode] = useState<'login' | 'forgot'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [redirectingToWorkOS, setRedirectingToWorkOS] = useState(false)
  const [error, setError] = useState(() => resolveCallbackError(searchParams.get('error')))
  const [resetSent, setResetSent] = useState(false)
  const [authConfig, setAuthConfig] = useState<{
    workosEnabled: boolean
    devAuthEnabled: boolean
  }>({
    workosEnabled: false,
    devAuthEnabled: true,
  })

  useEffect(() => {
    if (searchParams.has('error')) {
      const nextParams = new URLSearchParams(searchParams)
      nextParams.delete('error')
      setSearchParams(nextParams, { replace: true })
    }
  }, [searchParams, setSearchParams])

  useEffect(() => {
    let active = true
    api
      .getAuthConfig()
      .then((cfg) => {
        if (!active) return
        setAuthConfig({
          workosEnabled: Boolean(cfg.workosEnabled),
          devAuthEnabled: Boolean(cfg.devAuthEnabled),
        })
      })
      .catch(() => {
        // Keep local/preview fallback defaults when the API is unavailable.
      })
    return () => {
      active = false
    }
  }, [])

  function handleWorkOSSignIn() {
    setError('')
    setRedirectingToWorkOS(true)
    window.location.href = '/api/admin/auth/workos'
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')

    if (mode === 'forgot') {
      if (!email.trim()) {
        setError('Enter your administrator email address to receive a reset link.')
        return
      }
      setResetSent(true)
      return
    }

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.')
      return
    }

    setSubmitting(true)
    try {
      await login(email.trim(), password)
      navigate('/gallery', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="bs-admin-login-page">
      <div className="bs-admin-login-shell bs-page-enter">
        {/* Left Form Panel */}
        <div className="flex flex-col justify-center px-7 py-10 sm:px-11 sm:py-12">
          <div className="mx-auto w-full max-w-[23.5rem]">
            {/* Brand Lockup */}
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 ring-1 ring-[#e2e8f0]">
                <img src="/logo.PNG" alt="BrightStart" className="h-full w-full object-contain" />
              </span>
              <div>
                <p className="font-heading text-[18px] leading-tight font-extrabold tracking-[-0.02em] text-[#17243a]">
                  Bright<span className="text-[#e58d0b]">Start</span>
                </p>
                <p className="text-[11.5px] font-bold tracking-[0.1em] text-[#28458b] uppercase">
                  Admin Portal
                </p>
              </div>
            </div>

            {mode === 'login' ? (
              <>
                <div className="mt-7">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f1f5fb] px-3 py-1 text-[11.5px] font-bold tracking-[0.08em] text-[#28458b] uppercase">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Administrator Access
                  </span>
                  <h1 className="mt-3 font-heading text-[28px] leading-tight font-extrabold tracking-[-0.025em] text-[#17243a]">
                    Sign in to Admin
                  </h1>
                  {authConfig.workosEnabled && !authConfig.devAuthEnabled && (
                    <p className="mt-2 text-[14.5px] leading-relaxed text-[#64748b]">
                      Use your BrightStart administrator account to continue through WorkOS AuthKit.
                    </p>
                  )}
                </div>

                {error && (
                  <div
                    role="alert"
                    className="mt-6 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13.5px] font-medium text-[#b91c1c]"
                  >
                    {error}
                  </div>
                )}

                {authConfig.workosEnabled && (
                  <div className="mt-6">
                    <button
                      type="button"
                      onClick={handleWorkOSSignIn}
                      disabled={redirectingToWorkOS || submitting}
                      aria-busy={redirectingToWorkOS}
                      className="bs-tactile inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#28458b] py-3.5 font-heading text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(40,69,139,0.65)] hover:bg-[#1f3770] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <span>
                        {redirectingToWorkOS ? 'Redirecting to WorkOS…' : 'Continue with WorkOS'}
                      </span>
                      <ArrowRight className="h-4.5 w-4.5" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {authConfig.workosEnabled && authConfig.devAuthEnabled && (
                  <div className="relative my-6 flex items-center">
                    <div className="flex-1 border-t border-[#e2e8f0]" />
                    <span className="px-3 text-[12px] font-semibold tracking-[0.06em] text-[#64748b] uppercase">
                      or local dev sign-in
                    </span>
                    <div className="flex-1 border-t border-[#e2e8f0]" />
                  </div>
                )}

                {!authConfig.workosEnabled && !authConfig.devAuthEnabled && (
                  <div
                    role="status"
                    className="mt-6 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-3 text-[13.5px] leading-relaxed text-[#475569]"
                  >
                    Administrator authentication is not configured yet. Set{' '}
                    <code className="font-mono text-[12.5px] text-[#17243a]">WORKOS_API_KEY</code>{' '}
                    and{' '}
                    <code className="font-mono text-[12.5px] text-[#17243a]">WORKOS_CLIENT_ID</code>{' '}
                    on the API server.
                  </div>
                )}

                {authConfig.devAuthEnabled && (
                  <form
                    onSubmit={handleSubmit}
                    className={authConfig.workosEnabled ? 'space-y-4' : 'mt-7 space-y-4'}
                    noValidate
                  >
                    <div>
                      <label
                        htmlFor="admin-email"
                        className="block text-[13.5px] font-semibold text-[#334155]"
                      >
                        Email address
                      </label>
                      <div className="relative mt-1.5">
                        <Mail className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-[#94a3b8]" />
                        <input
                          id="admin-email"
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@gmail.com"
                          className="w-full rounded-full border border-[#dbe2ec] bg-[#f8fafc] py-3 pr-5 pl-11 text-[14.5px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="admin-password"
                          className="block text-[13.5px] font-semibold text-[#334155]"
                        >
                          Password
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setMode('forgot')
                            setError('')
                            setResetSent(false)
                          }}
                          className="text-[13px] font-semibold text-[#28458b] hover:text-[#e58d0b]"
                        >
                          Forgot password?
                        </button>
                      </div>
                      <div className="relative mt-1.5">
                        <Lock className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-[#94a3b8]" />
                        <input
                          id="admin-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter your password"
                          className="w-full rounded-full border border-[#dbe2ec] bg-[#f8fafc] py-3 pr-12 pl-11 text-[14.5px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute top-1/2 right-4 -translate-y-1/2 text-[#94a3b8] hover:text-[#17243a]"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4.5 w-4.5" />
                          ) : (
                            <Eye className="h-4.5 w-4.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting || redirectingToWorkOS}
                      aria-busy={submitting}
                      className={
                        authConfig.workosEnabled
                          ? 'bs-tactile mt-2 w-full rounded-full border border-[#dbe2ec] bg-white py-3 font-heading text-[14.5px] font-bold text-[#17243a] hover:border-[#28458b] hover:bg-[#f8fafc] disabled:cursor-not-allowed disabled:opacity-60'
                          : 'bs-tactile mt-2 w-full rounded-full bg-[#28458b] py-3.5 font-heading text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(40,69,139,0.65)] hover:bg-[#1f3770] disabled:cursor-not-allowed disabled:opacity-60'
                      }
                    >
                      {submitting ? 'Signing in…' : 'Sign in to Admin Console'}
                    </button>
                  </form>
                )}
              </>
            ) : (
              <div className="mt-7">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login')
                    setError('')
                    setResetSent(false)
                  }}
                  className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#28458b] hover:text-[#17243a]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to sign in</span>
                </button>

                <h1 className="mt-4 font-heading text-[26px] font-extrabold tracking-[-0.02em] text-[#17243a]">
                  Reset password
                </h1>
                <p className="mt-1.5 text-[14.5px] text-[#64748b]">
                  Enter your administrator email and we&apos;ll send password recovery instructions.
                </p>

                {resetSent ? (
                  <div className="mt-6 rounded-2xl border border-[#cbead8] bg-[#f2fbf6] p-4 text-[14px] text-[#163a2a]">
                    If an admin account exists for <strong>{email}</strong>, password reset
                    instructions have been queued.
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                    {error && (
                      <div
                        role="alert"
                        className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13.5px] font-medium text-[#b91c1c]"
                      >
                        {error}
                      </div>
                    )}
                    <div>
                      <label
                        htmlFor="reset-email"
                        className="block text-[13.5px] font-semibold text-[#334155]"
                      >
                        Email address
                      </label>
                      <div className="relative mt-1.5">
                        <Mail className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-[#94a3b8]" />
                        <input
                          id="reset-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@gmail.com"
                          className="w-full rounded-full border border-[#dbe2ec] bg-[#f8fafc] py-3 pr-5 pl-11 text-[14.5px] text-[#17243a] outline-none placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="bs-tactile w-full rounded-full bg-[#28458b] py-3.5 font-heading text-[15px] font-bold text-white hover:bg-[#1f3770]"
                    >
                      Send reset link
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Brand Visual Panel */}
        <div className="bs-admin-login-art">
          <div className="relative z-10 text-white">
            <p className="text-[11.5px] font-extrabold tracking-[0.14em] text-[#f9a21a] uppercase">
              Jubilee &amp; TEN Partners · STCCI
            </p>
            <h2 className="mt-2 font-editorial text-[30px] leading-[1.2] font-semibold">
              BrightStart Operations
            </h2>
          </div>
        </div>
      </div>
    </div>
  )
}
