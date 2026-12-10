import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import type { FloatingToastData } from '../feedback/FloatingToast'

export interface OtpVerifyResult {
  resetTicket: string
  email: string
  fullName: string
  expiresAt: string
}

export interface ForgotPasswordOtpFlowProps {
  initialEmail: string
  emailPlaceholder: string
  accountDescription: string
  requestOtp: (email: string) => Promise<unknown>
  verifyOtp: (email: string, code: string) => Promise<OtpVerifyResult>
  completeReset: (resetTicket: string, password: string) => Promise<{ email: string }>
  onBackToLogin: (email?: string) => void
  onToast: (toast: FloatingToastData | null) => void
}

type FlowStage = 'email' | 'otp' | 'password' | 'done'

const OTP_LENGTH = 6
const RESEND_COOLDOWN_SECONDS = 60

const STEP_LABELS = ['Email', 'Verify code', 'New password'] as const

function extractErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim()) {
    return err.message.trim()
  }
  return fallback
}

/**
 * Animated 3-step OTP password reset flow embedded inside the Admin & Portal sign-in cards.
 */
export function ForgotPasswordOtpFlow({
  initialEmail,
  emailPlaceholder,
  accountDescription,
  requestOtp,
  verifyOtp,
  completeReset,
  onBackToLogin,
  onToast,
}: ForgotPasswordOtpFlowProps) {
  const [stage, setStage] = useState<FlowStage>('email')
  const [email, setEmail] = useState(initialEmail)
  const [digits, setDigits] = useState<string[]>(() => Array<string>(OTP_LENGTH).fill(''))
  const [shakeOtp, setShakeOtp] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)
  const [verifiedInfo, setVerifiedInfo] = useState<OtpVerifyResult | null>(null)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)

  const otpRefs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 1 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [resendCooldown])

  useEffect(() => {
    if (!shakeOtp) return
    const timer = window.setTimeout(() => setShakeOtp(false), 380)
    return () => window.clearTimeout(timer)
  }, [shakeOtp])

  useEffect(() => {
    if (stage === 'otp') {
      const timer = window.setTimeout(() => otpRefs.current[0]?.focus(), 40)
      return () => window.clearTimeout(timer)
    }
  }, [stage])

  const otpCode = digits.join('')
  const isOtpComplete = otpCode.length === OTP_LENGTH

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

  const activeStepIndex = stage === 'email' ? 0 : stage === 'otp' ? 1 : 2

  async function handleRequestOtp(e: FormEvent) {
    e.preventDefault()
    onToast(null)
    const trimmed = email.trim().toLowerCase()
    if (!trimmed) {
      onToast({
        kind: 'error',
        title: 'Email required',
        message: 'Enter your email address to receive a 6-digit verification code.',
      })
      return
    }

    setSubmitting(true)
    try {
      await requestOtp(trimmed)
      setEmail(trimmed)
      setDigits(Array<string>(OTP_LENGTH).fill(''))
      setResendCooldown(RESEND_COOLDOWN_SECONDS)
      setStage('otp')
      onToast({
        kind: 'info',
        title: 'Verification code sent',
        message: `If an eligible account exists for ${trimmed}, a 6-digit code is on its way.`,
      })
    } catch (err: unknown) {
      onToast({
        kind: 'error',
        title: 'Could not send code',
        message: extractErrorMessage(err, 'Unable to send a verification code. Please try again.'),
      })
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResendOtp() {
    if (resendCooldown > 0 || resending || submitting) return
    onToast(null)
    setResending(true)
    try {
      await requestOtp(email.trim().toLowerCase())
      setDigits(Array<string>(OTP_LENGTH).fill(''))
      setResendCooldown(RESEND_COOLDOWN_SECONDS)
      otpRefs.current[0]?.focus()
      onToast({
        kind: 'info',
        title: 'New code sent',
        message: `Check ${email} for your latest 6-digit verification code.`,
      })
    } catch (err: unknown) {
      onToast({
        kind: 'error',
        title: 'Resend failed',
        message: extractErrorMessage(err, 'Unable to resend verification code right now.'),
      })
    } finally {
      setResending(false)
    }
  }

  async function submitOtpVerification(codeToVerify: string) {
    if (codeToVerify.length !== OTP_LENGTH || submitting) return
    onToast(null)
    setSubmitting(true)
    try {
      const result = await verifyOtp(email.trim().toLowerCase(), codeToVerify)
      setVerifiedInfo(result)
      setStage('password')
    } catch (err: unknown) {
      setShakeOtp(true)
      onToast({
        kind: 'error',
        title: 'Invalid verification code',
        message: extractErrorMessage(err, 'Check the 6-digit code in your email and try again.'),
      })
    } finally {
      setSubmitting(false)
    }
  }

  function handleOtpSubmit(e: FormEvent) {
    e.preventDefault()
    if (!isOtpComplete) {
      setShakeOtp(true)
      onToast({
        kind: 'error',
        title: 'Enter all 6 digits',
        message: 'Type or paste the 6-digit verification code from your email.',
      })
      return
    }
    void submitOtpVerification(otpCode)
  }

  function handleDigitChange(index: number, rawValue: string) {
    const cleaned = rawValue.replace(/\D/g, '')
    if (!cleaned) {
      setDigits((prev) => {
        const next = [...prev]
        next[index] = ''
        return next
      })
      return
    }

    if (cleaned.length > 1) {
      const slice = cleaned.slice(0, OTP_LENGTH - index).split('')
      const next = [...digits]
      for (let offset = 0; offset < slice.length; offset += 1) {
        next[index + offset] = slice[offset] ?? ''
      }
      setDigits(next)
      const lastFilledIndex = Math.min(index + slice.length - 1, OTP_LENGTH - 1)
      const nextFocusIndex = Math.min(index + slice.length, OTP_LENGTH - 1)
      otpRefs.current[nextFocusIndex]?.focus()
      const joined = next.join('')
      if (lastFilledIndex === OTP_LENGTH - 1 && joined.length === OTP_LENGTH) {
        void submitOtpVerification(joined)
      }
      return
    }

    const next = [...digits]
    next[index] = cleaned
    setDigits(next)
    if (index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus()
      return
    }
    const joined = next.join('')
    if (joined.length === OTP_LENGTH) {
      void submitOtpVerification(joined)
    }
  }

  function handleDigitKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        setDigits((prev) => {
          const next = [...prev]
          next[index] = ''
          return next
        })
      } else if (index > 0) {
        setDigits((prev) => {
          const next = [...prev]
          next[index - 1] = ''
          return next
        })
        otpRefs.current[index - 1]?.focus()
      }
      e.preventDefault()
      return
    }
    if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault()
      otpRefs.current[index - 1]?.focus()
      return
    }
    if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      e.preventDefault()
      otpRefs.current[index + 1]?.focus()
    }
  }

  function handleDigitPaste(e: ClipboardEvent<HTMLInputElement>) {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH)
    if (!pasted) return
    e.preventDefault()
    const next = Array<string>(OTP_LENGTH).fill('')
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i] ?? ''
    }
    setDigits(next)
    const focusIndex = Math.min(pasted.length, OTP_LENGTH - 1)
    otpRefs.current[focusIndex]?.focus()
    if (pasted.length === OTP_LENGTH) {
      void submitOtpVerification(pasted)
    }
  }

  async function handleCompletePasswordReset(e: FormEvent) {
    e.preventDefault()
    if (!verifiedInfo || !passwordValid) {
      onToast({
        kind: 'error',
        title: 'Check password requirements',
        message: 'Ensure your new password meets every security requirement and both fields match.',
      })
      return
    }

    onToast(null)
    setSubmitting(true)
    try {
      await completeReset(verifiedInfo.resetTicket, password)
      setStage('done')
      onToast({
        kind: 'success',
        title: 'Password updated',
        message: 'You can now sign in with your new password.',
      })
    } catch (err: unknown) {
      onToast({
        kind: 'error',
        title: 'Reset failed',
        message: extractErrorMessage(
          err,
          'Unable to update your password. Request a new code if this session expired.',
        ),
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mt-7">
      {stage !== 'done' && (
        <button
          type="button"
          onClick={() => {
            onToast(null)
            if (stage === 'otp') {
              setStage('email')
              return
            }
            onBackToLogin(email)
          }}
          className="inline-flex items-center gap-1.5 rounded text-[13.5px] font-semibold text-[#28458b] transition-colors duration-[var(--bs-duration-fast)] ease-[var(--bs-ease-standard)] hover:text-[#17243a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28458b]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{stage === 'otp' ? 'Change email address' : 'Back to sign in'}</span>
        </button>
      )}

      {/* 3-Step Animated Progress Indicator */}
      {stage !== 'done' && (
        <ol
          aria-label="Password reset progress"
          className="mt-4 grid grid-cols-3 gap-2"
        >
          {STEP_LABELS.map((label, idx) => {
            const completed = idx < activeStepIndex
            const active = idx === activeStepIndex
            return (
              <li key={label} className="space-y-1.5">
                <div
                  className={`h-1.5 rounded-full transition-colors duration-[var(--bs-duration-base)] ease-[var(--bs-ease-standard)] ${
                    completed
                      ? 'bg-[#0e6b40]'
                      : active
                        ? 'bg-[#28458b]'
                        : 'bg-[#e2e8f0]'
                  }`}
                />
                <span
                  className={`flex items-center gap-1 text-[11px] font-bold tracking-[0.02em] transition-colors duration-[var(--bs-duration-fast)] ${
                    completed
                      ? 'text-[#0e6b40]'
                      : active
                        ? 'text-[#28458b]'
                        : 'text-[#94a3b8]'
                  }`}
                >
                  {completed ? <Check className="h-3 w-3 shrink-0" /> : <span>{idx + 1}.</span>}
                  <span className="truncate">{label}</span>
                </span>
              </li>
            )
          })}
        </ol>
      )}

      {/* Stage 1: Request 6-digit OTP */}
      {stage === 'email' && (
        <div key="stage-email" className="bs-step-enter mt-5">
          <h1 className="font-heading text-[26px] leading-tight font-extrabold tracking-[-0.02em] text-[#17243a]">
            Reset password
          </h1>
          <p className="mt-1.5 text-[14px] leading-relaxed text-[#64748b]">
            {accountDescription} We&apos;ll send a 6-digit one-time verification code to your inbox.
          </p>

          <form onSubmit={handleRequestOtp} className="mt-6 space-y-4" noValidate>
            <div>
              <label
                htmlFor="otp-reset-email"
                className="block text-[13.5px] font-semibold text-[#334155]"
              >
                Email address
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-[#94a3b8]" />
                <input
                  id="otp-reset-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={submitting}
                  placeholder={emailPlaceholder}
                  className="w-full rounded-full border border-[#dbe2ec] bg-[#f8fafc] py-3 pr-5 pl-11 text-[14.5px] text-[#17243a] outline-none transition-colors duration-[var(--bs-duration-fast)] ease-[var(--bs-ease-standard)] placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
              className="bs-tactile inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#28458b] py-3.5 font-heading text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(40,69,139,0.65)] hover:bg-[#203a78] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{submitting ? 'Sending code…' : 'Send verification code'}</span>
            </button>
          </form>
        </div>
      )}

      {/* Stage 2: Enter 6-digit OTP */}
      {stage === 'otp' && (
        <div key="stage-otp" className="bs-step-enter mt-5">
          <h1 className="font-heading text-[26px] leading-tight font-extrabold tracking-[-0.02em] text-[#17243a]">
            Enter verification code
          </h1>
          <p className="mt-1.5 text-[14px] leading-relaxed text-[#64748b]">
            Enter the 6-digit code sent to{' '}
            <span className="font-semibold text-[#17243a]">{email}</span>. Valid for 20 minutes.
          </p>

          <form onSubmit={handleOtpSubmit} className="mt-6 space-y-5" noValidate>
            <div
              className={`grid grid-cols-6 gap-2 sm:gap-2.5 ${shakeOtp ? 'bs-otp-shake' : ''}`}
              role="group"
              aria-label="6-digit verification code"
            >
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    otpRefs.current[index] = el
                  }}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete={index === 0 ? 'one-time-code' : 'off'}
                  maxLength={OTP_LENGTH}
                  value={digit}
                  disabled={submitting}
                  aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
                  onChange={(e) => handleDigitChange(index, e.target.value)}
                  onKeyDown={(e) => handleDigitKeyDown(index, e)}
                  onPaste={handleDigitPaste}
                  onFocus={(e) => e.currentTarget.select()}
                  className={`h-13 w-full rounded-2xl border text-center font-heading text-[22px] font-extrabold tracking-tight outline-none transition-[border-color,background-color,box-shadow,transform] duration-[var(--bs-duration-fast)] ease-[var(--bs-ease-standard)] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/14 disabled:opacity-60 ${
                    shakeOtp
                      ? 'border-[#cc2222] bg-[#fef2f2] text-[#cc2222]'
                      : digit
                        ? 'bs-otp-pop border-[#28458b] bg-[#f1f5fb] text-[#17243a]'
                        : 'border-[#dbe2ec] bg-[#f8fafc] text-[#17243a]'
                  }`}
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={submitting || !isOtpComplete}
              aria-busy={submitting}
              className="bs-tactile inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#28458b] py-3.5 font-heading text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(40,69,139,0.65)] hover:bg-[#203a78] disabled:cursor-not-allowed disabled:opacity-55"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{submitting ? 'Verifying…' : 'Verify code'}</span>
            </button>

            <div className="flex items-center justify-between pt-1 text-[13px]">
              <span className="text-[#64748b]">Didn&apos;t receive a code?</span>
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={resendCooldown > 0 || resending || submitting}
                className="inline-flex items-center gap-1.5 rounded font-semibold text-[#28458b] transition-colors duration-[var(--bs-duration-fast)] hover:text-[#e58d0b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28458b] disabled:cursor-not-allowed disabled:text-[#94a3b8]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
                <span>
                  {resending
                    ? 'Sending…'
                    : resendCooldown > 0
                      ? `Resend in ${resendCooldown}s`
                      : 'Resend code'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Stage 3: Set New Password */}
      {stage === 'password' && verifiedInfo && (
        <div key="stage-password" className="bs-step-enter mt-5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#cbead8] bg-[#ecfdf3] px-3 py-1 text-[12px] font-semibold text-[#0e6b40]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Code verified · {verifiedInfo.email}</span>
          </div>

          <h1 className="mt-3 font-heading text-[26px] leading-tight font-extrabold tracking-[-0.02em] text-[#17243a]">
            Set a new password
          </h1>
          <p className="mt-1.5 text-[14px] text-[#64748b]">
            Choose a strong password for{' '}
            <span className="font-semibold text-[#17243a]">{verifiedInfo.fullName}</span>.
          </p>

          <form onSubmit={handleCompletePasswordReset} className="mt-5 space-y-4" noValidate>
            <div>
              <label
                htmlFor="otp-new-password"
                className="block text-[13.5px] font-semibold text-[#334155]"
              >
                New password
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-[#94a3b8]" />
                <input
                  id="otp-new-password"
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
                  className="absolute top-1/2 right-4 -translate-y-1/2 rounded text-[#94a3b8] transition-colors duration-[var(--bs-duration-fast)] hover:text-[#17243a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28458b]"
                >
                  {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="otp-confirm-password"
                className="block text-[13.5px] font-semibold text-[#334155]"
              >
                Confirm new password
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-[#94a3b8]" />
                <input
                  id="otp-confirm-password"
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
                  className="absolute top-1/2 right-4 -translate-y-1/2 rounded text-[#94a3b8] transition-colors duration-[var(--bs-duration-fast)] hover:text-[#17243a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28458b]"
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
                    className={`flex items-center gap-1.5 font-medium transition-colors duration-[var(--bs-duration-fast)] ${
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
              className="bs-tactile inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#28458b] py-3.5 font-heading text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(40,69,139,0.65)] hover:bg-[#203a78] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{submitting ? 'Updating password…' : 'Update password'}</span>
            </button>
          </form>
        </div>
      )}

      {/* Stage 4: Completion confirmation */}
      {stage === 'done' && (
        <div key="stage-done" className="bs-step-enter mt-2 space-y-5" role="status">
          <div className="rounded-2xl border border-[#cbead8] bg-[#ecfdf3] px-5 py-5">
            <div className="flex items-center gap-2 text-[#0e6b40]">
              <Check className="h-5 w-5" />
              <h1 className="font-heading text-[18px] font-extrabold">Password updated</h1>
            </div>
            <p className="mt-2 text-[14px] leading-relaxed text-[#163a2a]">
              Your password for <span className="font-semibold">{email}</span> has been changed.
              Return to sign in with your new password.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onBackToLogin(email)}
            className="bs-tactile w-full rounded-full bg-[#28458b] py-3.5 font-heading text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(40,69,139,0.65)] hover:bg-[#203a78]"
          >
            Continue to sign in
          </button>
        </div>
      )}
    </div>
  )
}
