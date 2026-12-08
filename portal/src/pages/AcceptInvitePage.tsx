import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Building2,
  Check,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  User,
} from 'lucide-react'
import { ApiError, api } from '@/api'

interface InvitationPreview {
  email: string
  fullName: string
  role: string
  roleLabel: string
  targetPortal: 'admin' | 'portal'
  districtName: string | null
  districtShortName: string | null
  schoolName: string | null
  expiresAt: string
}

type PageState =
  | { status: 'loading' }
  | { status: 'ready'; invitation: InvitationPreview }
  | { status: 'error'; message: string }
  | { status: 'accepted'; email: string }

function formatInviteError(err: unknown): string {
  if (err instanceof ApiError) {
    return err.message
  }
  return 'This invitation link is invalid or could not be loaded. Ask your STCCI administrator for a new invite.'
}

export function AcceptInvitePage() {
  const navigate = useNavigate()
  const { token = '' } = useParams<{ token: string }>()

  const [state, setState] = useState<PageState>(() =>
    token
      ? { status: 'loading' }
      : { status: 'error', message: 'This invitation link is missing its token.' },
  )
  const [fullName, setFullName] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    if (!token) return
    let mounted = true

    api
      .getInvitation(token)
      .then((res) => {
        if (!mounted) return
        setFullName(res.invitation.fullName)
        setState({ status: 'ready', invitation: res.invitation })
      })
      .catch((err: unknown) => {
        if (!mounted) return
        setState({ status: 'error', message: formatInviteError(err) })
      })

    return () => {
      mounted = false
    }
  }, [token])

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
    if (state.status !== 'ready' || !passwordValid || fullName.trim().length < 2) return
    setSubmitError('')
    setSubmitting(true)
    try {
      const result = await api.acceptInvitation(token, {
        fullName: fullName.trim(),
        password,
      })
      setState({ status: 'accepted', email: result.email })
    } catch (err) {
      setSubmitError(formatInviteError(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="bs-portal-login-page">
      <div className="bs-portal-login-shell bs-page-enter">
        <div className="flex flex-col justify-center px-7 py-10 sm:px-11 sm:py-12">
          <div className="mx-auto w-full max-w-[24.5rem]">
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

            {state.status === 'loading' && (
              <div className="mt-10 flex items-center gap-3 rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-4 text-[14px] text-[#475569]">
                <Loader2 className="h-4.5 w-4.5 animate-spin text-[#28458b]" />
                <span>Verifying your invitation…</span>
              </div>
            )}

            {state.status === 'error' && (
              <div className="mt-8 space-y-5">
                <div
                  role="alert"
                  className="rounded-2xl border border-[#fecaca] bg-[#fef2f2] px-4 py-4 text-[14px] leading-relaxed font-medium text-[#b91c1c]"
                >
                  {state.message}
                </div>
                <Link
                  to="/login"
                  className="bs-tactile inline-flex w-full items-center justify-center rounded-full bg-[#28458b] py-3 font-heading text-[14.5px] font-bold text-white hover:bg-[#1f3770]"
                >
                  Go to sign in
                </Link>
              </div>
            )}

            {state.status === 'accepted' && (
              <div className="mt-8 space-y-5" role="status">
                <div className="rounded-2xl border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-4">
                  <div className="flex items-center gap-2 text-[#0e6b40]">
                    <Check className="h-4.5 w-4.5" />
                    <h1 className="font-heading text-[17px] font-extrabold">Account ready</h1>
                  </div>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#166534]">
                    <span className="font-semibold">{state.email}</span> is now active. Sign in
                    with the password you just created.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/login', { replace: true })}
                  className="bs-tactile w-full rounded-full bg-[#28458b] py-3.5 font-heading text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(40,69,139,0.65)] hover:bg-[#1f3770]"
                >
                  Continue to sign in
                </button>
              </div>
            )}

            {state.status === 'ready' && (
              <>
                <div className="mt-7">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f1f5fb] px-3 py-1 text-[11.5px] font-bold tracking-[0.08em] text-[#28458b] uppercase">
                    <GraduationCap className="h-3.5 w-3.5" />
                    {state.invitation.roleLabel}
                  </span>
                  <h1 className="mt-3 font-heading text-[26px] leading-tight font-extrabold tracking-[-0.025em] text-[#17243a]">
                    Complete your account setup
                  </h1>
                  <p className="mt-1.5 text-[13.5px] text-[#64748b]">
                    Set a password to activate your BrightStart Portal access. Expires{' '}
                    {new Date(state.invitation.expiresAt).toLocaleString()}.
                  </p>
                </div>

                {(state.invitation.schoolName || state.invitation.districtName) && (
                  <div className="mt-4 flex flex-wrap items-center gap-2 text-[12.5px] text-[#475569]">
                    {state.invitation.schoolName && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-3 py-1 font-medium text-[#17243a]">
                        <Building2 className="h-3.5 w-3.5 text-[#28458b]" />
                        {state.invitation.schoolName}
                      </span>
                    )}
                    {state.invitation.districtName && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-3 py-1 font-medium text-[#475569]">
                        <MapPin className="h-3.5 w-3.5 text-[#0e6b40]" />
                        {state.invitation.districtShortName ?? state.invitation.districtName}
                      </span>
                    )}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                  {submitError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13.5px] font-medium text-[#b91c1c]"
                    >
                      {submitError}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="invite-full-name"
                      className="block text-[13px] font-semibold text-[#334155]"
                    >
                      Full name
                    </label>
                    <div className="relative mt-1.5">
                      <User className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-[#94a3b8]" />
                      <input
                        id="invite-full-name"
                        type="text"
                        autoComplete="name"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        disabled={submitting}
                        placeholder="e.g. Ama Mensah"
                        className="w-full rounded-full border border-[#dbe2ec] bg-[#f8fafc] py-2.5 pr-4 pl-11 text-[14px] text-[#17243a] outline-none transition-colors focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="invite-email"
                      className="block text-[13px] font-semibold text-[#334155]"
                    >
                      Email address
                    </label>
                    <div className="relative mt-1.5">
                      <Mail className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-[#94a3b8]" />
                      <input
                        id="invite-email"
                        type="email"
                        value={state.invitation.email}
                        readOnly
                        disabled
                        className="w-full cursor-not-allowed rounded-full border border-[#e2e8f0] bg-[#f1f5f9] py-2.5 pr-4 pl-11 text-[14px] text-[#64748b]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="invite-password"
                      className="block text-[13px] font-semibold text-[#334155]"
                    >
                      Create password
                    </label>
                    <div className="relative mt-1.5">
                      <Lock className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-[#94a3b8]" />
                      <input
                        id="invite-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={submitting}
                        placeholder="At least 8 characters"
                        className="w-full rounded-full border border-[#dbe2ec] bg-[#f8fafc] py-2.5 pr-11 pl-11 text-[14px] text-[#17243a] outline-none transition-colors focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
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

                  <div>
                    <label
                      htmlFor="invite-confirm-password"
                      className="block text-[13px] font-semibold text-[#334155]"
                    >
                      Confirm password
                    </label>
                    <div className="relative mt-1.5">
                      <Lock className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-[#94a3b8]" />
                      <input
                        id="invite-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        disabled={submitting}
                        placeholder="Repeat your password"
                        className="w-full rounded-full border border-[#dbe2ec] bg-[#f8fafc] py-2.5 pr-11 pl-11 text-[14px] text-[#17243a] outline-none transition-colors focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                        className="absolute top-1/2 right-4 -translate-y-1/2 text-[#94a3b8] hover:text-[#17243a]"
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
                          className={`flex items-center gap-1.5 font-medium transition-colors ${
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
                    disabled={submitting || !passwordValid || fullName.trim().length < 2}
                    aria-busy={submitting}
                    className="bs-tactile mt-1 w-full rounded-full bg-[#28458b] py-3.5 font-heading text-[15px] font-bold text-white shadow-[0_12px_28px_-10px_rgba(40,69,139,0.65)] hover:bg-[#1f3770] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? 'Creating account…' : 'Activate BrightStart account'}
                  </button>
                </form>
              </>
            )}

            <div className="mt-6 flex items-center justify-center gap-1.5 text-[12px] text-[#64748b]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0e6b40]" aria-hidden="true" />
              <span>Secure BrightStart educator onboarding</span>
            </div>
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
