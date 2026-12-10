import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Check, Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react'
import { FloatingToast, type FloatingToastData } from '../feedback/FloatingToast'

export interface PasswordResetPreview {
  email: string
  fullName: string
  targetPortal: 'admin' | 'portal'
  expiresAt: string
}

export interface ResetPasswordViewProps {
  token: string
  portalLabel: string
  pageClassName: string
  cardClassName: string
  loadReset: (token: string) => Promise<{ reset: PasswordResetPreview }>
  completeReset: (token: string, password: string) => Promise<{ email: string }>
  onGoToLogin: () => void
  formatError?: (err: unknown) => string
}

type PageState =
  | { status: 'loading' }
  | { status: 'ready'; reset: PasswordResetPreview }
  | { status: 'error'; message: string }
  | { status: 'completed'; email: string }

const DEFAULT_ERROR_MESSAGE =
  'This password reset link is invalid or has expired. Request a new link from the sign-in screen.'

/**
 * Shared password reset card used by both the Admin Console and LMS & M&E Portal.
 */
export function ResetPasswordView({
  token,
  portalLabel,
  pageClassName,
  cardClassName,
  loadReset,
  completeReset,
  onGoToLogin,
  formatError,
}: ResetPasswordViewProps) {
  const [state, setState] = useState<PageState>(() =>
    token
      ? { status: 'loading' }
      : { status: 'error', message: 'This password reset link is missing its token.' },
  )
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<FloatingToastData | null>(null)

  useEffect(() => {
    if (!token) return

    let mounted = true

    loadReset(token)
      .then((res) => {
        if (!mounted) return
        setState({ status: 'ready', reset: res.reset })
      })
      .catch((err: unknown) => {
        if (!mounted) return
        const message = formatError
          ? formatError(err)
          : err instanceof Error
            ? err.message
            : DEFAULT_ERROR_MESSAGE
        setState({ status: 'error', message })
      })

    return () => {
      mounted = false
    }
  }, [formatError, loadReset, token])

  const passwordRules = useMemo(
    () => ({
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /\d/.test(password),
      match: confirmPassword.length > 0 && password === confirmPassword,
    }),
    [confirmPassword, password],
  )
  const passwordValid = Object.values(passwordRules).every(Boolean)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (state.status !== 'ready') return
    setToast(null)

    if (!passwordValid) {
      setToast({
        kind: 'error',
        title: 'Check password requirements',
        message: 'Make sure your new password meets all requirements and both fields match.',
      })
      return
    }

    setSubmitting(true)
    try {
      const result = await completeReset(token, password)
      setState({ status: 'completed', email: result.email })
    } catch (err: unknown) {
      const message = formatError
        ? formatError(err)
        : err instanceof Error
          ? err.message
          : 'Unable to update your password. Please try again.'
      setToast({
        kind: 'error',
        title: 'Password reset failed',
        message,
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className={pageClassName}>
      <FloatingToast toast={toast} onDismiss={() => setToast(null)} />
      <div className={`${cardClassName} bs-page-enter`}>
        <div className="flex flex-col justify-center px-7 py-10 sm:px-11 sm:py-12">
          <div className="mx-auto w-full max-w-[23.5rem]">
            {/* Brand Lockup */}
            <div className="flex items-center gap-3">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f8fafc] ring-1 ring-[#e2e8f0]">
                <img
                  src="/logo.PNG"
                  alt="BrightStart"
                  className="h-full w-full scale-[2.15] object-contain"
                />
              </span>
              <div>
                <p className="font-heading text-[18px] leading-tight font-extrabold tracking-[-0.02em] text-[#17243a]">
                  Bright<span className="text-[#e58d0b]">Start</span>
                </p>
                <p className="text-[11.5px] font-bold tracking-[0.1em] text-[#28458b] uppercase">
                  {portalLabel}
                </p>
              </div>
            </div>

            {state.status === 'loading' && (
              <div
                aria-busy="true"
                className="mt-8 flex items-center gap-3 rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-4 text-[14px] text-[#475569]"
              >
                <Loader2 className="h-4.5 w-4.5 animate-spin text-[#28458b]" />
                <span>Verifying your reset link…</span>
              </div>
            )}

            {state.status === 'error' && (
              <div className="mt-8 space-y-5">
                <div
                  role="alert"
                  className="rounded-2xl border border-[#f4d4d4] bg-[#fef2f2] px-4 py-4 text-[14px] leading-relaxed font-medium text-[#cc2222]"
                >
                  {state.message}
                </div>
                <button
                  type="button"
                  onClick={onGoToLogin}
                  className="bs-tactile w-full rounded-full bg-[#28458b] py-3.5 font-heading text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(40,69,139,0.65)] hover:bg-[#203a78]"
                >
                  Back to sign in
                </button>
              </div>
            )}

            {state.status === 'completed' && (
              <div className="mt-8 space-y-5" role="status">
                <div className="rounded-2xl border border-[#cbead8] bg-[#ecfdf3] px-4 py-4">
                  <div className="flex items-center gap-2 text-[#0e6b40]">
                    <Check className="h-4.5 w-4.5" />
                    <h1 className="font-heading text-[17px] font-extrabold">Password updated</h1>
                  </div>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#163a2a]">
                    Your password for <span className="font-semibold">{state.email}</span> has been
                    updated. Sign in with your new password to continue.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onGoToLogin}
                  className="bs-tactile w-full rounded-full bg-[#28458b] py-3.5 font-heading text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(40,69,139,0.65)] hover:bg-[#203a78]"
                >
                  Continue to sign in
                </button>
              </div>
            )}

            {state.status === 'ready' && (
              <>
                <div className="mt-7">
                  <h1 className="font-heading text-[26px] leading-tight font-extrabold tracking-[-0.025em] text-[#17243a]">
                    Set a new password
                  </h1>
                  <p className="mt-1.5 text-[14px] text-[#64748b]">
                    Choose a strong password for{' '}
                    <span className="font-semibold text-[#17243a]">{state.reset.fullName}</span>.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                  <div>
                    <label
                      htmlFor="reset-account-email"
                      className="block text-[13.5px] font-semibold text-[#334155]"
                    >
                      Email address
                    </label>
                    <div className="relative mt-1.5">
                      <Mail className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-[#94a3b8]" />
                      <input
                        id="reset-account-email"
                        type="email"
                        value={state.reset.email}
                        readOnly
                        disabled
                        className="w-full cursor-not-allowed rounded-full border border-[#e2e8f0] bg-[#f1f5f9] py-3 pr-5 pl-11 text-[14.5px] text-[#64748b]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reset-new-password"
                      className="block text-[13.5px] font-semibold text-[#334155]"
                    >
                      New password
                    </label>
                    <div className="relative mt-1.5">
                      <Lock className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-[#94a3b8]" />
                      <input
                        id="reset-new-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={submitting}
                        placeholder="At least 8 characters"
                        className="w-full rounded-full border border-[#dbe2ec] bg-[#f8fafc] py-3 pr-12 pl-11 text-[14.5px] text-[#17243a] outline-none transition-colors duration-[var(--bs-duration-fast)] ease-[var(--bs-ease-standard)] placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute top-1/2 right-4 -translate-y-1/2 rounded text-[#94a3b8] transition-colors duration-[var(--bs-duration-fast)] ease-[var(--bs-ease-standard)] hover:text-[#17243a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28458b]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4.5 w-4.5" />
                        ) : (
                          <Eye className="h-4.5 w-4.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reset-confirm-password"
                      className="block text-[13.5px] font-semibold text-[#334155]"
                    >
                      Confirm new password
                    </label>
                    <div className="relative mt-1.5">
                      <Lock className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-[#94a3b8]" />
                      <input
                        id="reset-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        disabled={submitting}
                        placeholder="Repeat your new password"
                        className="w-full rounded-full border border-[#dbe2ec] bg-[#f8fafc] py-3 pr-12 pl-11 text-[14.5px] text-[#17243a] outline-none transition-colors duration-[var(--bs-duration-fast)] ease-[var(--bs-ease-standard)] placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                        className="absolute top-1/2 right-4 -translate-y-1/2 rounded text-[#94a3b8] transition-colors duration-[var(--bs-duration-fast)] ease-[var(--bs-ease-standard)] hover:text-[#17243a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28458b]"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4.5 w-4.5" />
                        ) : (
                          <Eye className="h-4.5 w-4.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <ul
                    aria-label="Password requirements"
                    className="grid grid-cols-1 gap-1.5 rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-3 text-[12.5px] sm:grid-cols-2"
                  >
                    {(
                      [
                        ['length', 'At least 8 characters'],
                        ['uppercase', 'Uppercase letter'],
                        ['lowercase', 'Lowercase letter'],
                        ['number', 'Contains a number'],
                        ['match', 'Passwords match'],
                      ] as const
                    ).map(([key, label]) => {
                      const met = passwordRules[key]
                      return (
                        <li
                          key={key}
                          className={`flex items-center gap-1.5 font-medium transition-colors duration-[var(--bs-duration-fast)] ease-[var(--bs-ease-standard)] ${
                            met ? 'text-[#0e6b40]' : 'text-[#64748b]'
                          }`}
                        >
                          <Check className={`h-3.5 w-3.5 ${met ? 'opacity-100' : 'opacity-30'}`} />
                          <span>{label}</span>
                        </li>
                      )
                    })}
                  </ul>

                  <button
                    type="submit"
                    disabled={submitting || !passwordValid}
                    aria-busy={submitting}
                    className="bs-tactile mt-1 w-full rounded-full bg-[#28458b] py-3.5 font-heading text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(40,69,139,0.65)] hover:bg-[#203a78] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? 'Updating password…' : 'Update password'}
                  </button>
                </form>
              </>
            )}

            <div className="mt-6 flex items-center justify-center gap-1.5 text-[12px] text-[#64748b]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0e6b40]" aria-hidden="true" />
              <span>BrightStart secure account recovery</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
