import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff, GraduationCap, Lock, Mail } from 'lucide-react'
import { api } from '@/api'
import { useAuth } from '@/context/useAuth'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()

  const [mode, setMode] = useState<'login' | 'forgot'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [resetSent, setResetSent] = useState(false)

  const publicSiteUrl = import.meta.env.VITE_PUBLIC_SITE_URL || 'http://localhost:5174'
  const adminAppUrl = import.meta.env.VITE_ADMIN_APP_URL || 'http://localhost:5175'

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')

    if (mode === 'forgot') {
      if (!email.trim()) {
        setError('Enter your portal email address to receive a reset link.')
        return
      }
      setSubmitting(true)
      try {
        await api.forgotPassword(email.trim())
        setResetSent(true)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to send reset link. Please try again.')
      } finally {
        setSubmitting(false)
      }
      return
    }

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.')
      return
    }

    setSubmitting(true)
    try {
      await login(email.trim(), password)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="bs-portal-login-page">
      <div className="bs-portal-login-shell bs-page-enter">
        <div className="flex flex-col justify-center px-7 py-10 sm:px-11 sm:py-12">
          <div className="mx-auto w-full max-w-[23.5rem]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 ring-1 ring-[#e2e8f0]">
                  <img src="/logo.PNG" alt="BrightStart" className="h-full w-full object-contain" />
                </span>
                <div>
                  <p className="font-heading text-[18px] leading-tight font-extrabold tracking-[-0.02em] text-[#17243a]">
                    Bright<span className="text-[#e58d0b]">Start</span>
                  </p>
                  <p className="text-[11.5px] font-bold tracking-[0.1em] text-[#28458b] uppercase">
                    LMS &amp; M&amp;E Portal
                  </p>
                </div>
              </div>

              <a
                href={publicSiteUrl}
                className="bs-tactile inline-flex items-center gap-1.5 rounded-full border border-[#dce3ee] px-3 py-1.5 text-[12.5px] font-semibold text-[#475569] hover:border-[#28458b] hover:text-[#28458b]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Site</span>
              </a>
            </div>

            {mode === 'login' ? (
              <>
                <div className="mt-7">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f1f5fb] px-3 py-1 text-[11.5px] font-bold tracking-[0.08em] text-[#28458b] uppercase">
                    <GraduationCap className="h-3.5 w-3.5" />
                    Educators, Coordinators &amp; Directors
                  </span>
                  <h1 className="mt-3 font-heading text-[28px] leading-tight font-extrabold tracking-[-0.025em] text-[#17243a]">
                    Sign in to Portal
                  </h1>
                </div>

                <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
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
                      htmlFor="portal-email"
                      className="block text-[13.5px] font-semibold text-[#334155]"
                    >
                      Email address
                    </label>
                    <div className="relative mt-1.5">
                      <Mail className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-[#94a3b8]" />
                      <input
                        id="portal-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@school.edu.gh"
                        className="w-full rounded-full border border-[#dbe2ec] bg-[#f8fafc] py-3 pr-5 pl-11 text-[14.5px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="portal-password"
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
                        id="portal-password"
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
                    disabled={submitting}
                    aria-busy={submitting}
                    className="bs-tactile mt-2 w-full rounded-full bg-[#28458b] py-3.5 font-heading text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(40,69,139,0.65)] hover:bg-[#1f3770] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? 'Signing in…' : 'Sign in to BrightStart Portal'}
                  </button>
                </form>

                <p className="mt-6 text-center text-[12.5px] text-[#64748b]">
                  System administrator?{' '}
                  <a
                    href={adminAppUrl}
                    className="font-semibold text-[#28458b] hover:text-[#e58d0b] hover:underline"
                  >
                    Open Admin Console
                  </a>
                </p>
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
                  Enter your portal email address and we&apos;ll send password recovery instructions.
                </p>

                {resetSent ? (
                  <div className="mt-6 rounded-2xl border border-[#cbead8] bg-[#f2fbf6] p-4 text-[14px] text-[#163a2a]">
                    If an account exists for <strong>{email}</strong>, password reset instructions
                    have been sent.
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
                        htmlFor="portal-reset-email"
                        className="block text-[13.5px] font-semibold text-[#334155]"
                      >
                        Email address
                      </label>
                      <div className="relative mt-1.5">
                        <Mail className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-[#94a3b8]" />
                        <input
                          id="portal-reset-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@school.edu.gh"
                          className="w-full rounded-full border border-[#dbe2ec] bg-[#f8fafc] py-3 pr-5 pl-11 text-[14.5px] text-[#17243a] outline-none placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      aria-busy={submitting}
                      className="bs-tactile w-full rounded-full bg-[#28458b] py-3.5 font-heading text-[15px] font-bold text-white hover:bg-[#1f3770] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submitting ? 'Sending…' : 'Send reset link'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="bs-portal-login-art">
          <div className="relative z-10 text-white">
            <p className="text-[11.5px] font-extrabold tracking-[0.14em] text-[#f9a21a] uppercase">
              Jubilee &amp; TEN Partners · STCCI
            </p>
            <h2 className="mt-2 font-editorial text-[30px] leading-[1.2] font-semibold">
              Western Region STEM Portal
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-white/80">
              One workspace for Regional &amp; District Directors, SISOs, STEM Coordinators,
              Headteachers, and Classroom Teachers across 7 coastal districts.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
