import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity,
  Building2,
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
  MapPin,
  Phone,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react'
import { ConfirmationModal, ShimmerImage } from '@brightstart/ui'
import { api } from '@/api'
import { PageHeaderBreadcrumb } from '@/components/PageHeaderBreadcrumb'
import { useAuth } from '@/context/useAuth'
import { getPortalRoleMeta, type PortalProfileRecord } from '@/types'

const ALLOWED_AVATAR_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_AVATAR_BYTES = 5 * 1024 * 1024

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'BS'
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

function formatTimestamp(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function AccountPage() {
  const { user, isPreviewMode, logout, updateCurrentUser } = useAuth()
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [profile, setProfile] = useState<PortalProfileRecord | null>(null)
  const [loading, setLoading] = useState(!isPreviewMode)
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
    if (isPreviewMode) {
      return
    }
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
        setLoadError(err instanceof Error ? err.message : 'Unable to load account details.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [isPreviewMode, updateCurrentUser])

  const displayName = profile?.name ?? user?.name ?? 'Educator'
  const displayEmail = profile?.email ?? user?.email ?? ''
  const avatarUrl = profile?.avatarUrl ?? user?.avatarUrl ?? null
  const activeRole = profile?.role ?? user?.role ?? 'teacher'
  const roleMeta = getPortalRoleMeta(activeRole)

  const districtLabel =
    profile?.districtName ?? user?.districtName ?? (activeRole === 'regional_director' ? 'Western Region' : 'Not assigned')
  const schoolLabel = profile?.schoolName ?? user?.schoolName ?? null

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
        infoTitle="Your Portal Account"
        infoSummary="Update your display name, phone number, profile photo, and password, and view your assigned district or school."
        capabilities={[
          'Upload or replace your profile photo (stored privately for your account)',
          'Review your assigned role, district, and partner school',
          'Change your password and inspect recent sign-in activity',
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
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            {/* Identity + Avatar */}
            <section className="rounded-[22px] border border-[#e6eaf0] bg-white p-6 shadow-[0_8px_24px_-14px_rgba(23,36,58,0.12)]">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border border-[#dce3ee] bg-[#eff4fb]">
                    {avatarUrl ? (
                      <ShimmerImage
                        src={avatarUrl}
                        alt={displayName}
                        toneKey={displayEmail || displayName}
                        wrapperClassName="relative block h-full w-full"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center font-heading text-[22px] font-extrabold text-[#28458b]">
                        {getInitials(displayName)}
                      </span>
                    )}
                  </div>

                  <div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-bold ${roleMeta.badgeClass}`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: roleMeta.dotColor }}
                      />
                      {roleMeta.label}
                    </span>
                    <h2 className="mt-1.5 font-heading text-[20px] font-extrabold text-[#17243a]">
                      {displayName}
                    </h2>
                    <p className="text-[13.5px] text-[#64748b]">{displayEmail}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => void handleAvatarSelect(e.target.files?.[0] ?? null)}
                  />
                  <button
                    type="button"
                    disabled={avatarUploading || isPreviewMode}
                    onClick={() => fileInputRef.current?.click()}
                    className="bs-tactile inline-flex items-center gap-2 rounded-full border border-[#dce3ee] bg-white px-4 py-2 text-[13.5px] font-semibold text-[#17243a] hover:border-[#28458b] hover:text-[#28458b] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {avatarUploading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Camera className="h-4 w-4" />
                    )}
                    <span>{avatarUrl ? 'Change photo' : 'Upload photo'}</span>
                  </button>

                  {avatarUrl && (
                    <button
                      type="button"
                      disabled={avatarRemoving || isPreviewMode}
                      onClick={() => setRemoveAvatarModalOpen(true)}
                      className="bs-tactile inline-flex items-center gap-1.5 rounded-full border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2 text-[13.5px] font-semibold text-[#cc2222] hover:bg-[#cc2222] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>

              {avatarError && (
                <p className="mt-3 text-[13px] font-medium text-[#cc2222]">{avatarError}</p>
              )}

              {/* Profile Details Form */}
              <form onSubmit={handleSaveProfile} className="mt-6 space-y-4 border-t border-[#f1f5f9] pt-6">
                {saveError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13.5px] font-medium text-[#b91c1c]"
                  >
                    {saveError}
                  </div>
                )}
                {saveMessage && (
                  <div className="flex items-center gap-2 rounded-xl border border-[#cbead8] bg-[#f2fbf6] px-3.5 py-2.5 text-[13.5px] font-medium text-[#0e6b40]">
                    <Check className="h-4 w-4 shrink-0" />
                    <span>{saveMessage}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="portal-profile-name"
                      className="block text-[13.5px] font-semibold text-[#334155]"
                    >
                      Full name
                    </label>
                    <div className="relative mt-1.5">
                      <User className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#94a3b8]" />
                      <input
                        id="portal-profile-name"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full rounded-full border border-[#dbe2ec] bg-[#f8fafc] py-2.5 pr-4 pl-10 text-[14px] text-[#17243a] outline-none transition-colors focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="portal-profile-phone"
                      className="block text-[13.5px] font-semibold text-[#334155]"
                    >
                      Phone number
                    </label>
                    <div className="relative mt-1.5">
                      <Phone className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#94a3b8]" />
                      <input
                        id="portal-profile-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+233241234567"
                        className="w-full rounded-full border border-[#dbe2ec] bg-[#f8fafc] py-2.5 pr-4 pl-10 text-[14px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="portal-profile-email"
                    className="block text-[13.5px] font-semibold text-[#334155]"
                  >
                    Email address
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#94a3b8]" />
                    <input
                      id="portal-profile-email"
                      type="email"
                      value={displayEmail}
                      disabled
                      className="w-full cursor-not-allowed rounded-full border border-[#e2e8f0] bg-[#f1f5f9] py-2.5 pr-4 pl-10 text-[14px] text-[#64748b]"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={saving || !isDirty || isPreviewMode}
                    className="bs-tactile inline-flex items-center gap-2 rounded-full bg-[#28458b] px-5 py-2.5 font-heading text-[14px] font-bold text-white hover:bg-[#17243a] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>{saving ? 'Saving…' : 'Save changes'}</span>
                  </button>
                </div>
              </form>
            </section>

            {/* Change Password */}
            <section className="rounded-[22px] border border-[#e6eaf0] bg-white p-6 shadow-[0_8px_24px_-14px_rgba(23,36,58,0.12)]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#eff4fb] text-[#28458b]">
                    <KeyRound className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <h2 className="font-heading text-[17px] font-bold text-[#17243a]">
                      Change Password
                    </h2>
                    <p className="text-[13px] text-[#64748b]">
                      Use at least 8 characters for account security.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  className="bs-tactile inline-flex items-center gap-1.5 rounded-full border border-[#dce3ee] px-3 py-1.5 text-[12.5px] font-semibold text-[#475569] hover:border-[#28458b] hover:text-[#28458b]"
                >
                  {showPasswords ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                  <span>{showPasswords ? 'Hide' : 'Show'}</span>
                </button>
              </div>

              <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
                {passwordError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13.5px] font-medium text-[#b91c1c]"
                  >
                    {passwordError}
                  </div>
                )}
                {passwordMessage && (
                  <div className="flex items-center gap-2 rounded-xl border border-[#cbead8] bg-[#f2fbf6] px-3.5 py-2.5 text-[13.5px] font-medium text-[#0e6b40]">
                    <Check className="h-4 w-4 shrink-0" />
                    <span>{passwordMessage}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="portal-current-password"
                    className="block text-[13.5px] font-semibold text-[#334155]"
                  >
                    Current password
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#94a3b8]" />
                    <input
                      id="portal-current-password"
                      type={showPasswords ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full rounded-full border border-[#dbe2ec] bg-[#f8fafc] py-2.5 pr-4 pl-10 text-[14px] text-[#17243a] outline-none focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="portal-new-password"
                      className="block text-[13.5px] font-semibold text-[#334155]"
                    >
                      New password
                    </label>
                    <input
                      id="portal-new-password"
                      type={showPasswords ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="mt-1.5 w-full rounded-full border border-[#dbe2ec] bg-[#f8fafc] px-4 py-2.5 text-[14px] text-[#17243a] outline-none focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="portal-confirm-password"
                      className="block text-[13.5px] font-semibold text-[#334155]"
                    >
                      Confirm new password
                    </label>
                    <input
                      id="portal-confirm-password"
                      type={showPasswords ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="mt-1.5 w-full rounded-full border border-[#dbe2ec] bg-[#f8fafc] px-4 py-2.5 text-[14px] text-[#17243a] outline-none focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={changingPassword || isPreviewMode}
                    className="bs-tactile inline-flex items-center gap-2 rounded-full bg-[#28458b] px-5 py-2.5 font-heading text-[14px] font-bold text-white hover:bg-[#17243a] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {changingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>{changingPassword ? 'Updating…' : 'Update password'}</span>
                  </button>
                </div>
              </form>
            </section>
          </div>

          {/* Right Sidebar Column: Assignment & Telemetry */}
          <div className="space-y-6">
            <section className="rounded-[22px] border border-[#e6eaf0] bg-white p-6 shadow-[0_8px_24px_-14px_rgba(23,36,58,0.12)]">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-[#28458b]" />
                <h2 className="font-heading text-[16.5px] font-bold text-[#17243a]">
                  Role &amp; Assignment
                </h2>
              </div>

              <div className="mt-4 space-y-3 text-[13.5px]">
                <div className="flex items-start gap-2.5 rounded-xl bg-[#f8fafc] p-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0e6b40]" />
                  <div>
                    <p className="text-[11.5px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
                      District / Scope
                    </p>
                    <p className="mt-0.5 font-semibold text-[#17243a]">{districtLabel}</p>
                  </div>
                </div>

                {schoolLabel && (
                  <div className="flex items-start gap-2.5 rounded-xl bg-[#f8fafc] p-3">
                    <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#e58d0b]" />
                    <div>
                      <p className="text-[11.5px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
                        Partner School
                      </p>
                      <p className="mt-0.5 font-semibold text-[#17243a]">{schoolLabel}</p>
                    </div>
                  </div>
                )}

                {profile && (
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <div className="rounded-xl border border-[#edf1f7] p-3">
                      <p className="flex items-center gap-1.5 text-[12px] font-semibold text-[#64748b]">
                        <Activity className="h-3.5 w-3.5 text-[#28458b]" />
                        Sign-ins
                      </p>
                      <p className="mt-1 font-heading text-[18px] font-extrabold text-[#17243a]">
                        {profile.stats.totalLogins}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#edf1f7] p-3">
                      <p className="flex items-center gap-1.5 text-[12px] font-semibold text-[#64748b]">
                        <Calendar className="h-3.5 w-3.5 text-[#0e6b40]" />
                        Member since
                      </p>
                      <p className="mt-1 font-heading text-[13.5px] font-extrabold text-[#17243a]">
                        {formatDate(profile.createdAt)}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {profile && profile.recentLogins.length > 0 && (
              <section className="rounded-[22px] border border-[#e6eaf0] bg-white p-6 shadow-[0_8px_24px_-14px_rgba(23,36,58,0.12)]">
                <div className="flex items-center gap-2.5">
                  <Clock className="h-5 w-5 text-[#0369a1]" />
                  <h2 className="font-heading text-[16.5px] font-bold text-[#17243a]">
                    Recent Sign-ins
                  </h2>
                </div>

                <ul className="mt-4 space-y-2.5">
                  {profile.recentLogins.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex items-center justify-between rounded-xl bg-[#f8fafc] px-3.5 py-2.5 text-[12.5px]"
                    >
                      <span className="font-semibold text-[#334155]">
                        {formatTimestamp(entry.loggedInAt)}
                      </span>
                      <span className="text-[#64748b]">{entry.ipAddress ?? 'Session'}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="rounded-[22px] border border-[#fecaca] bg-[#fff8f8] p-5">
              <h2 className="font-heading text-[15px] font-bold text-[#991b1b]">Session</h2>
              <p className="mt-1 text-[13px] text-[#7f1d1d]">
                Sign out of your BrightStart Portal session on this device.
              </p>
              <button
                type="button"
                onClick={() => setSignOutModalOpen(true)}
                className="bs-tactile mt-4 inline-flex items-center gap-2 rounded-full bg-[#cc2222] px-4 py-2 font-heading text-[13.5px] font-bold text-white hover:bg-[#991b1b]"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign out</span>
              </button>
            </section>
          </div>
        </div>
      )}

      <ConfirmationModal
        open={removeAvatarModalOpen}
        variant="danger"
        icon={Trash2}
        title="Remove profile photo?"
        description="Your account initials will be shown instead."
        confirmLabel={avatarRemoving ? 'Removing…' : 'Remove photo'}
        cancelLabel="Cancel"
        isConfirming={avatarRemoving}
        onConfirm={handleRemoveAvatar}
        onClose={() => setRemoveAvatarModalOpen(false)}
      />

      <ConfirmationModal
        open={signOutModalOpen}
        variant="danger"
        icon={LogOut}
        title="Sign out?"
        description="You'll be returned to the portal sign-in screen."
        confirmLabel={isSigningOut ? 'Signing out…' : 'Sign out'}
        cancelLabel="Cancel"
        isConfirming={isSigningOut}
        onConfirm={handleSignOut}
        onClose={() => setSignOutModalOpen(false)}
      />
    </div>
  )
}
