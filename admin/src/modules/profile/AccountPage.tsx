import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  Calendar,
  Camera,
  Check,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react'
import { ConfirmationModal, ShimmerImage } from '@brightstart/ui'
import { api, type AdminProfileRecord } from '@/api'
import { PageHeaderBreadcrumb } from '@/components/PageHeaderBreadcrumb'
import { useAuth } from '@/context/useAuth'
import { formatAuditTimestamp } from '@/modules/audit/auditTypes'

const ALLOWED_AVATAR_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_AVATAR_BYTES = 5 * 1024 * 1024

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'AD'
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function AccountPage() {
  const { user, isPreviewMode, logout, updateCurrentUser } = useAuth()
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [profile, setProfile] = useState<AdminProfileRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [fullName, setFullName] = useState(user?.name ?? '')
  const [phone, setPhone] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [saveError, setSaveError] = useState('')

  const [avatarUploading, setAvatarUploading] = useState(false)
  const [avatarRemoving, setAvatarRemoving] = useState(false)
  const [avatarError, setAvatarError] = useState('')

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPasswords, setShowPasswords] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [removeAvatarModalOpen, setRemoveAvatarModalOpen] = useState(false)
  const [signOutModalOpen, setSignOutModalOpen] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)

  useEffect(() => {
    let cancelled = false
    api
      .getProfile()
      .then((res) => {
        if (cancelled) return
        setProfile(res.profile)
        setFullName(res.profile.name)
        setPhone(res.profile.phone ?? '')
        updateCurrentUser({
          name: res.profile.name,
          avatarUrl: res.profile.avatarUrl,
        })
      })
      .catch((err: unknown) => {
        if (cancelled) return
        if (!isPreviewMode) {
          setLoadError(err instanceof Error ? err.message : 'Unable to load account details.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [isPreviewMode, updateCurrentUser])

  const displayName = profile?.name ?? user?.name ?? 'Administrator'
  const displayEmail = profile?.email ?? user?.email ?? ''
  const avatarUrl = profile?.avatarUrl ?? user?.avatarUrl ?? null

  const isDirty =
    fullName.trim() !== (profile?.name ?? user?.name ?? '').trim() ||
    phone.trim() !== (profile?.phone ?? '').trim()

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault()
    if (!fullName.trim() || fullName.trim().length < 2) {
      setSaveError('Please enter your full name (at least 2 characters).')
      return
    }
    setSaveError('')
    setSaveMessage('')
    setSaving(true)
    try {
      const res = await api.updateProfile({
        fullName: fullName.trim(),
        phone: phone.trim() || null,
      })
      setProfile(res.profile)
      setFullName(res.profile.name)
      setPhone(res.profile.phone ?? '')
      updateCurrentUser({ name: res.profile.name, avatarUrl: res.profile.avatarUrl })
      setSaveMessage('Account details saved.')
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to update account details.')
    } finally {
      setSaving(false)
    }
  }

  async function handleAvatarSelect(file: File | null) {
    if (!file) return
    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      setAvatarError('Profile photo must be a JPEG, PNG, or WebP image.')
      return
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setAvatarError('Profile photo must be 5 MB or smaller.')
      return
    }

    setAvatarError('')
    setAvatarUploading(true)
    try {
      const res = await api.uploadAvatar(file)
      setProfile((prev) => (prev ? { ...prev, avatarUrl: res.avatarUrl } : prev))
      updateCurrentUser({ avatarUrl: res.avatarUrl })
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'Unable to upload profile photo.')
    } finally {
      setAvatarUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function handleRemoveAvatar() {
    setAvatarError('')
    setAvatarRemoving(true)
    try {
      await api.deleteAvatar()
      setProfile((prev) => (prev ? { ...prev, avatarUrl: null } : prev))
      updateCurrentUser({ avatarUrl: null })
      setRemoveAvatarModalOpen(false)
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'Unable to remove profile photo.')
    } finally {
      setAvatarRemoving(false)
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault()
    setPasswordError('')
    setPasswordMessage('')

    if (!currentPassword) {
      setPasswordError('Please enter your current password.')
      return
    }
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.')
      return
    }

    setChangingPassword(true)
    try {
      await api.changePassword({ currentPassword, newPassword })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordMessage('Password updated successfully.')
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Unable to update password.')
    } finally {
      setChangingPassword(false)
    }
  }

  async function handleSignOut() {
    setIsSigningOut(true)
    try {
      await logout()
      setSignOutModalOpen(false)
      navigate('/login', { replace: true })
    } finally {
      setIsSigningOut(false)
    }
  }

  return (
    <div className="bs-page-enter space-y-6">
      <PageHeaderBreadcrumb
        moduleLabel="Account"
        pageLabel="Profile & Security"
        infoTitle="Your Account"
        infoSummary="Update your display name, phone number, and profile photo, and check your recent sign-ins."
        capabilities={[
          'Upload or replace your profile photo (kept private to your account)',
          'Update your display name and phone number shown across the Admin Console',
          'Check your sign-in method and recent sign-in history',
        ]}
      />

      {loadError && (
        <div
          role="alert"
          className="rounded-2xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13.5px] font-medium text-[#b91c1c]"
        >
          {loadError}
        </div>
      )}

      {loading && !profile ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-6 space-y-4">
              <div className="relative h-20 w-20 overflow-hidden rounded-full bg-[#e5e7eb]">
                <span aria-hidden="true" className="bs-shimmer-layer" />
              </div>
              <div className="relative h-5 w-48 overflow-hidden rounded-full bg-[#e5e7eb]">
                <span aria-hidden="true" className="bs-shimmer-layer" />
              </div>
            </div>
            <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-6 space-y-4">
              <div className="relative h-11 w-full overflow-hidden rounded-xl bg-[#edece8]">
                <span aria-hidden="true" className="bs-shimmer-layer" />
              </div>
              <div className="relative h-11 w-full overflow-hidden rounded-xl bg-[#edece8]">
                <span aria-hidden="true" className="bs-shimmer-layer" />
              </div>
            </div>
          </div>
          <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-6 space-y-3">
            <div className="relative h-6 w-36 overflow-hidden rounded-full bg-[#e5e7eb]">
              <span aria-hidden="true" className="bs-shimmer-layer" />
            </div>
            <div className="relative h-24 w-full overflow-hidden rounded-xl bg-[#edece8]">
              <span aria-hidden="true" className="bs-shimmer-layer" />
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
          {/* Left Column: Avatar & Profile Form */}
          <div className="space-y-6">
            {/* Profile Photo Card */}
            <section className="rounded-[22px] border border-[#e6eaf0] bg-white p-6">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border border-[#dce3ee] bg-[#eff4fb] shadow-xs">
                  {avatarUrl ? (
                    <ShimmerImage
                      src={avatarUrl}
                      alt={displayName}
                      fallbackVariant="logo"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center font-heading text-[24px] font-extrabold text-[#28458b]">
                      {getInitials(displayName)}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-heading text-[20px] font-bold tracking-[-0.015em] text-[#17243a]">
                      {displayName}
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#d3e1f7] bg-[#eff4fb] px-2.5 py-0.5 text-[11.5px] font-bold text-[#28458b]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Admin
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[14px] text-[#64748b]">{displayEmail}</p>
                  <p className="mt-1.5 text-[12.5px] text-[#94a3b8]">
                    JPG, PNG, or WebP · up to 5 MB · kept private to your account
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={avatarUploading || avatarRemoving || isPreviewMode}
                      onChange={(e) => {
                        void handleAvatarSelect(e.target.files?.[0] ?? null)
                      }}
                      className="hidden"
                    />

                    <button
                      type="button"
                      disabled={avatarUploading || avatarRemoving || isPreviewMode}
                      aria-busy={avatarUploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="bs-tactile inline-flex items-center gap-2 rounded-full bg-[#28458b] px-4 py-2 font-heading text-[13.5px] font-bold text-white shadow-[0_8px_20px_-8px_rgba(40,69,139,0.5)] hover:bg-[#17243a] disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      {avatarUploading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Uploading…</span>
                        </>
                      ) : (
                        <>
                          <Camera className="h-4 w-4" />
                          <span>{avatarUrl ? 'Replace photo' : 'Upload photo'}</span>
                        </>
                      )}
                    </button>

                    {avatarUrl && (
                      <button
                        type="button"
                        disabled={avatarUploading || avatarRemoving || isPreviewMode}
                        aria-busy={avatarRemoving}
                        onClick={() => setRemoveAvatarModalOpen(true)}
                        className="bs-tactile inline-flex items-center gap-1.5 rounded-full border border-[#e2e8f0] bg-white px-3.5 py-2 text-[13.5px] font-semibold text-[#64748b] hover:border-[#fecaca] hover:bg-[#fef2f2] hover:text-[#cc2222] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {avatarRemoving ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                        <span>Remove</span>
                      </button>
                    )}
                  </div>

                  {avatarError && (
                    <p
                      role="alert"
                      className="mt-2.5 text-[13px] font-semibold text-[#cc2222]"
                    >
                      {avatarError}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Personal Details Form */}
            <section className="rounded-[22px] border border-[#e6eaf0] bg-white p-6">
              <div className="border-b border-[#f1f3f6] pb-4">
                <h2 className="font-heading text-[17px] font-bold text-[#17243a]">
                  Personal details
                </h2>
                <p className="mt-1 text-[13.5px] text-[#64748b]">
                  Your name appears on audit logs and authored stories across the Admin Console.
                </p>
              </div>

              <form onSubmit={handleSaveProfile} className="mt-5 space-y-4" noValidate>
                {saveError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13.5px] font-medium text-[#b91c1c]"
                  >
                    {saveError}
                  </div>
                )}

                {saveMessage && (
                  <div
                    role="status"
                    className="inline-flex w-full items-center gap-2 rounded-xl border border-[#ccebd9] bg-[#ecfdf3] px-3.5 py-2.5 text-[13.5px] font-semibold text-[#0e6b40]"
                  >
                    <Check className="h-4 w-4 shrink-0" />
                    <span>{saveMessage}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="account-full-name"
                      className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
                    >
                      Full name
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#94a3b8]" />
                      <input
                        id="account-full-name"
                        type="text"
                        required
                        maxLength={70}
                        disabled={saving || isPreviewMode}
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value)
                          if (saveMessage) setSaveMessage('')
                        }}
                        placeholder="Your full name"
                        className="h-11 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] pr-3.5 pl-10 text-[14px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12 disabled:opacity-60"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="account-phone"
                      className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
                    >
                      Phone number <span className="font-normal text-[#94a3b8]">(optional)</span>
                    </label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#94a3b8]" />
                      <input
                        id="account-phone"
                        type="tel"
                        disabled={saving || isPreviewMode}
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value)
                          if (saveMessage) setSaveMessage('')
                        }}
                        placeholder="+233241234567"
                        className="h-11 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] pr-3.5 pl-10 text-[14px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12 disabled:opacity-60"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="account-email"
                    className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
                  >
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#94a3b8]" />
                    <input
                      id="account-email"
                      type="email"
                      readOnly
                      value={displayEmail}
                      className="h-11 w-full cursor-not-allowed rounded-xl border border-[#e6eaf0] bg-[#f8fafc] pr-3.5 pl-10 text-[14px] text-[#64748b] outline-none"
                    />
                  </div>
                  <p className="mt-1.5 text-[12px] text-[#94a3b8]">
                    Your sign-in email is managed by your administrator and can be updated under
                    Directory &rsaquo; Users &amp; Roles.
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2.5 border-t border-[#f1f3f6] pt-4">
                  <button
                    type="button"
                    disabled={!isDirty || saving}
                    onClick={() => {
                      setFullName(profile?.name ?? user?.name ?? '')
                      setPhone(profile?.phone ?? '')
                      setSaveError('')
                      setSaveMessage('')
                    }}
                    className="bs-tactile rounded-full px-4 py-2.5 text-[14px] font-semibold text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#17243a] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Reset
                  </button>
                  <button
                    type="submit"
                    disabled={!isDirty || saving || isPreviewMode}
                    aria-busy={saving}
                    className="bs-tactile inline-flex min-w-[136px] items-center justify-center gap-2 rounded-full bg-[#28458b] px-5 py-2.5 font-heading text-[14px] font-bold text-white shadow-[0_10px_22px_-8px_rgba(40,69,139,0.5)] hover:bg-[#17243a] disabled:cursor-not-allowed disabled:bg-[#cbd5e1] disabled:text-[#64748b] disabled:shadow-none"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Saving…</span>
                      </>
                    ) : (
                      <span>Save changes</span>
                    )}
                  </button>
                </div>
              </form>
            </section>

            {/* Change Password Card */}
            <section className="rounded-[22px] border border-[#e6eaf0] bg-white p-6">
              <div className="flex items-start justify-between gap-3 border-b border-[#f1f3f6] pb-4">
                <div>
                  <h2 className="font-heading text-[17px] font-bold text-[#17243a]">
                    Change password
                  </h2>
                  <p className="mt-1 text-[13.5px] text-[#64748b]">
                    Use a strong password of at least 8 characters to keep your account secure.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  className="bs-tactile inline-flex items-center gap-1.5 rounded-full border border-[#dce3ee] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#475569] hover:border-[#28458b] hover:text-[#28458b]"
                >
                  {showPasswords ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      <span>Hide</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      <span>Show</span>
                    </>
                  )}
                </button>
              </div>

              <form onSubmit={handleChangePassword} className="mt-5 space-y-4" noValidate>
                {passwordError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13.5px] font-medium text-[#b91c1c]"
                  >
                    {passwordError}
                  </div>
                )}

                {passwordMessage && (
                  <div
                    role="status"
                    className="inline-flex w-full items-center gap-2 rounded-xl border border-[#ccebd9] bg-[#ecfdf3] px-3.5 py-2.5 text-[13.5px] font-semibold text-[#0e6b40]"
                  >
                    <Check className="h-4 w-4 shrink-0" />
                    <span>{passwordMessage}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="account-current-password"
                    className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
                  >
                    Current password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#94a3b8]" />
                    <input
                      id="account-current-password"
                      type={showPasswords ? 'text' : 'password'}
                      autoComplete="current-password"
                      disabled={changingPassword || isPreviewMode}
                      value={currentPassword}
                      onChange={(e) => {
                        setCurrentPassword(e.target.value)
                        if (passwordMessage) setPasswordMessage('')
                      }}
                      placeholder="Enter your current password"
                      className="h-11 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] pr-3.5 pl-10 text-[14px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12 disabled:opacity-60"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="account-new-password"
                      className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
                    >
                      New password
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#94a3b8]" />
                      <input
                        id="account-new-password"
                        type={showPasswords ? 'text' : 'password'}
                        autoComplete="new-password"
                        disabled={changingPassword || isPreviewMode}
                        value={newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value)
                          if (passwordMessage) setPasswordMessage('')
                        }}
                        placeholder="Minimum 8 characters"
                        className="h-11 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] pr-3.5 pl-10 text-[14px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12 disabled:opacity-60"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="account-confirm-password"
                      className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
                    >
                      Confirm new password
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#94a3b8]" />
                      <input
                        id="account-confirm-password"
                        type={showPasswords ? 'text' : 'password'}
                        autoComplete="new-password"
                        disabled={changingPassword || isPreviewMode}
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value)
                          if (passwordMessage) setPasswordMessage('')
                        }}
                        placeholder="Re-enter new password"
                        className="h-11 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] pr-3.5 pl-10 text-[14px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12 disabled:opacity-60"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end border-t border-[#f1f3f6] pt-4">
                  <button
                    type="submit"
                    disabled={
                      changingPassword ||
                      isPreviewMode ||
                      !currentPassword ||
                      !newPassword ||
                      !confirmPassword
                    }
                    aria-busy={changingPassword}
                    className="bs-tactile inline-flex min-w-[152px] items-center justify-center gap-2 rounded-full bg-[#28458b] px-5 py-2.5 font-heading text-[14px] font-bold text-white shadow-[0_10px_22px_-8px_rgba(40,69,139,0.5)] hover:bg-[#17243a] disabled:cursor-not-allowed disabled:bg-[#cbd5e1] disabled:text-[#64748b] disabled:shadow-none"
                  >
                    {changingPassword ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Updating…</span>
                      </>
                    ) : (
                      <span>Update password</span>
                    )}
                  </button>
                </div>
              </form>
            </section>
          </div>

          {/* Right Column: Security & Recent Sign-Ins */}
          <div className="space-y-6">
            {/* Access & Authentication Summary */}
            <section className="rounded-[22px] border border-[#e6eaf0] bg-white p-6">
              <h2 className="font-heading text-[16px] font-bold text-[#17243a]">
                Access &amp; Security
              </h2>

              <dl className="mt-4 space-y-3.5 text-[13.5px]">
                <div className="flex items-center justify-between gap-3 border-b border-[#f1f3f6] pb-3">
                  <dt className="inline-flex items-center gap-2 font-medium text-[#64748b]">
                    <ShieldCheck className="h-4 w-4 text-[#28458b]" />
                    <span>Role &amp; Scope</span>
                  </dt>
                  <dd className="font-semibold text-[#17243a]">Admin · Western Region</dd>
                </div>

                <div className="flex items-center justify-between gap-3 border-b border-[#f1f3f6] pb-3">
                  <dt className="inline-flex items-center gap-2 font-medium text-[#64748b]">
                    <KeyRound className="h-4 w-4 text-[#0e6b40]" />
                    <span>Sign-in Method</span>
                  </dt>
                  <dd className="font-semibold text-[#17243a]">Email &amp; Password</dd>
                </div>

                {profile && (
                  <>
                    <div className="flex items-center justify-between gap-3 border-b border-[#f1f3f6] pb-3">
                      <dt className="inline-flex items-center gap-2 font-medium text-[#64748b]">
                        <Calendar className="h-4 w-4 text-[#94a3b8]" />
                        <span>Member Since</span>
                      </dt>
                      <dd className="font-semibold text-[#17243a]">
                        {formatDate(profile.createdAt)}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <dt className="inline-flex items-center gap-2 font-medium text-[#64748b]">
                        <Activity className="h-4 w-4 text-[#0369a1]" />
                        <span>Recorded Actions</span>
                      </dt>
                      <dd className="font-semibold text-[#17243a]">
                        {profile.stats.actionsRecorded} actions · {profile.stats.totalLogins}{' '}
                        {profile.stats.totalLogins === 1 ? 'login' : 'logins'}
                      </dd>
                    </div>
                  </>
                )}
              </dl>

              <p className="mt-4 rounded-xl bg-[#f8fafc] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#64748b]">
                Passwords and account security verification are handled securely when you sign in.
              </p>

              <button
                type="button"
                onClick={() => setSignOutModalOpen(true)}
                className="bs-tactile mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#fecaca] bg-[#fef2f2] py-2.5 font-heading text-[13.5px] font-bold text-[#cc2222] hover:border-[#cc2222] hover:bg-[#cc2222] hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </section>

            {/* Recent Sign-Ins */}
            <section className="rounded-[22px] border border-[#e6eaf0] bg-white p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-heading text-[16px] font-bold text-[#17243a]">
                  Recent Sign-Ins
                </h2>
                <Link
                  to="/audit"
                  className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#28458b] hover:underline"
                >
                  <span>Audit Logs</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {(profile?.recentLogins.length ?? 0) === 0 ? (
                <p className="mt-4 text-[13.5px] text-[#64748b]">No recent sign-in records yet.</p>
              ) : (
                <ul className="mt-4 divide-y divide-[#f1f3f6]">
                  {profile!.recentLogins.map((ev) => {
                    const ts = formatAuditTimestamp(ev.loggedInAt)
                    return (
                      <li
                        key={ev.id}
                        className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                      >
                        <p className="text-[13.5px] font-semibold text-[#17243a]">{ts.primary}</p>
                        <p className="inline-flex shrink-0 items-center gap-1 text-[12px] text-[#64748b]">
                          <Clock className="h-3 w-3 text-[#94a3b8]" />
                          <span>{ts.secondary}</span>
                        </p>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}

      <ConfirmationModal
        open={removeAvatarModalOpen}
        variant="danger"
        icon={Trash2}
        title="Remove profile photo?"
        description="Your current profile photo will be permanently deleted and replaced with your initials."
        confirmLabel={avatarRemoving ? 'Removing…' : 'Remove photo'}
        cancelLabel="Cancel"
        isConfirming={avatarRemoving}
        onConfirm={handleRemoveAvatar}
        onClose={() => setRemoveAvatarModalOpen(false)}
      >
        {avatarError && (
          <div
            role="alert"
            className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13px] font-medium text-[#b91c1c]"
          >
            {avatarError}
          </div>
        )}
      </ConfirmationModal>

      <ConfirmationModal
        open={signOutModalOpen}
        variant="danger"
        icon={LogOut}
        title="Sign out?"
        description="You'll be returned to the sign-in screen. Any unsaved work will be lost."
        confirmLabel={isSigningOut ? 'Signing out…' : 'Sign out'}
        cancelLabel="Cancel"
        isConfirming={isSigningOut}
        onConfirm={handleSignOut}
        onClose={() => setSignOutModalOpen(false)}
      />
    </div>
  )
}
