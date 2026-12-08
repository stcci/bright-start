import { useEffect, useState } from 'react'
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, Lock, Mail, X } from 'lucide-react'

interface PortalLoginPageProps {
  returnLabel?: string
  onBack: () => void
}

export function PortalLoginPage({
  returnLabel = 'Back to BrightStart',
  onBack,
}: PortalLoginPageProps) {
  const [mode, setMode] = useState<'login' | 'forgot'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<{ kind: 'info' | 'error'; title: string; message: string } | null>(
    null
  )

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 6000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const portalAppUrl = (import.meta.env.VITE_PORTAL_APP_URL || 'http://localhost:5176').replace(
    /\/$/,
    '',
  )

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim() || !password.trim()) {
      setToast({
        kind: 'error',
        title: 'Missing credentials',
        message: 'Enter both your email address and password to continue.',
      })
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/portal/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      })

      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean
        error?: string
      }

      if (res.ok && data.success) {
        window.location.assign(`${portalAppUrl}/dashboard`)
        return
      }

      if (res.status === 400 || res.status === 401 || res.status === 403) {
        setToast({
          kind: 'error',
          title: 'Sign-in failed',
          message: data.error || 'Invalid email address or password.',
        })
        return
      }

      setToast({
        kind: 'info',
        title: 'Prototype preview',
        message: `Sign-in preview for ${email.trim()}. Connect the Bright Start LMS backend to authenticate live educator and coordinator sessions.`,
      })
    } catch {
      setToast({
        kind: 'info',
        title: 'Prototype preview',
        message: `Sign-in preview for ${email.trim()}. Connect the Bright Start LMS backend to authenticate live educator and coordinator sessions.`,
      })
    } finally {
      setSubmitting(false)
    }
  }

  async function handleForgotSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) {
      setToast({
        kind: 'error',
        title: 'Email required',
        message: 'Enter the email address associated with your account.',
      })
      return
    }

    setSubmitting(true)
    try {
      await fetch('/api/portal/forgot-password', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      })
    } catch {
      // Fall back to standard neutral confirmation message
    } finally {
      setSubmitting(false)
      setToast({
        kind: 'info',
        title: 'Reset link sent',
        message: `If an account exists for ${email.trim()}, a password reset link has been sent. You can also reach STCCI support for help.`,
      })
    }
  }

  return (
    <main className="bs-login-page bs-page-enter" data-theme="light">
      {/* Top-Left Return Pill */}
      <button
        type="button"
        onClick={onBack}
        className="bs-tactile fixed top-5 left-5 z-30 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/12 px-4 py-2.5 font-heading text-[14px] font-semibold text-white backdrop-blur-md hover:bg-white hover:text-[#17243a]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{returnLabel}</span>
      </button>

      {/* Dismissible Top-Right Toast */}
      {toast && (
        <div
          role="alert"
          className={`bs-popover-down fixed top-5 right-5 z-40 flex max-w-[min(calc(100vw-2rem),26rem)] items-start gap-3 rounded-2xl border p-4 shadow-[0_18px_44px_-12px_rgba(10,18,36,0.38)] ${
            toast.kind === 'error'
              ? 'border-[#fecaca] border-l-4 border-l-[#cc2222] bg-[#fff8f8] text-[#7f1d1d]'
              : 'border-[#c7d6f5] border-l-4 border-l-[#28458b] bg-white text-[#17243a]'
          }`}
        >
          {toast.kind === 'error' ? (
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#cc2222]" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0e6b40]" />
          )}
          <div className="min-w-0 flex-1 pr-1">
            <strong className="block font-heading text-[14px] font-bold">{toast.title}</strong>
            <span className="mt-0.5 block text-[13.5px] leading-snug text-[#475569]">
              {toast.message}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="bs-tactile inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#17243a]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Split-Screen Architectural Login Card */}
      <section className="bs-login-card" aria-labelledby="bs-login-title">
        {/* Left: Clean Light-Mode Form Panel */}
        <div className="bs-login-content">
          <div className="bs-login-panel-inner">
            <div className="bs-login-header">
              <div className="mb-5 flex items-center gap-3">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f8fafc] ring-1 ring-[#e2e8f0]">
                  <img
                    src="/logo.PNG"
                    alt="BrightStart Logo"
                    className="h-full w-full scale-[2.15] object-contain"
                  />
                </span>
                <div className="leading-none">
                  <span className="block font-heading text-[24px] font-extrabold tracking-tight text-[#17243a]">
                    Bright<span className="text-[#f08a18]">Start</span>
                  </span>
                  <span className="mt-1 block font-editorial text-[13px] font-medium italic text-[#64748b]">
                    LMS Portal
                  </span>
                </div>
              </div>

              {mode === 'login' ? (
                <h1 id="bs-login-title">Welcome back</h1>
              ) : (
                <>
                  <h1 id="bs-login-title">Reset password</h1>
                  <p className="bs-login-subtitle">
                    Enter your email address and we&apos;ll send you a link to reset your password.
                  </p>
                </>
              )}
            </div>

            {mode === 'login' ? (
              <form
                key="login-form"
                onSubmit={handleLoginSubmit}
                className="bs-login-form bs-page-enter"
                aria-busy={submitting}
              >
                <div className="bs-login-field">
                  <label htmlFor="bs-login-email">Email address</label>
                  <div className="bs-login-input-wrap">
                    <Mail className="bs-login-input-icon" aria-hidden="true" />
                    <input
                      id="bs-login-email"
                      type="email"
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="name@gmail.com"
                    />
                  </div>
                </div>

                <div className="bs-login-field">
                  <div className="mb-[0.42rem] flex items-center justify-between gap-2">
                    <label htmlFor="bs-login-password" className="!mb-0">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setToast(null)
                        setMode('forgot')
                      }}
                      className="text-[13px] font-semibold text-[#28458b] transition-colors hover:text-[#f08a18] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="bs-login-input-wrap">
                    <Lock className="bs-login-input-icon" aria-hidden="true" />
                    <input
                      id="bs-login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="Enter your password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="bs-login-password-toggle"
                    >
                      {showPassword ? (
                        <EyeOff className="h-[18px] w-[18px]" />
                      ) : (
                        <Eye className="h-[18px] w-[18px]" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="bs-tactile bs-login-submit"
                >
                  {submitting ? 'Signing in...' : 'Sign in to Portal'}
                </button>
              </form>
            ) : (
              <form
                key="forgot-form"
                onSubmit={handleForgotSubmit}
                className="bs-login-form bs-page-enter"
                aria-busy={submitting}
              >
                <div className="bs-login-field">
                  <label htmlFor="bs-reset-email">Email address</label>
                  <div className="bs-login-input-wrap">
                    <Mail className="bs-login-input-icon" aria-hidden="true" />
                    <input
                      id="bs-reset-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="name@gmail.com"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="bs-tactile bs-login-submit"
                >
                  {submitting ? 'Sending link...' : 'Send reset link'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setToast(null)
                    setMode('login')
                  }}
                  className="bs-tactile mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full py-2 text-[14px] font-semibold text-[#475569] hover:text-[#17243a]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to sign in</span>
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Right: Sculpted Luminous Orbs Art Panel */}
        <div className="bs-login-art" aria-hidden="true">
          <div className="bs-login-orb bs-login-orb-top" />
          <div className="bs-login-orb bs-login-orb-bottom" />
          <div className="bs-login-glow" />
          <div className="bs-login-art-copy">
            <span>Jubilee &amp; TEN Partners • STCCI</span>
            <strong>Bright Start STEM Education Portal</strong>
            <p>7 Coastal Districts · 14 Partner Schools · Western Region</p>
          </div>
        </div>
      </section>
    </main>
  )
}
