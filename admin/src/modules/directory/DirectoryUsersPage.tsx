import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  Archive,
  ArchiveRestore,
  Building2,
  Check,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react'
import { ConfirmationModal, SelectDropdown, type SelectOptionGroup } from '@brightstart/ui'
import { api } from '@/api'
import type { AdminOutletContext } from '@/components/AdminLayout'
import { CollapsibleStatsPanel } from '@/components/CollapsibleStatsPanel'
import { PageHeaderBreadcrumb } from '@/components/PageHeaderBreadcrumb'
import { useAuth } from '@/context/useAuth'
import { DirectoryModal } from '@/modules/directory/DirectoryModal'
import {
  DIRECTORY_ROLE_OPTIONS,
  getRoleMeta,
  type DirectoryUser,
  type DirectoryUserRole,
  type PendingInvitation,
} from '@/modules/directory/directoryTypes'

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'BS'
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
}

export function DirectoryUsersPage() {
  const { user: currentUser } = useAuth()
  const {
    searchQuery,
    statsOpen,
    directory,
    directoryLoading,
    applyDirectorySnapshot,
    registerDirectoryAction,
  } = useOutletContext<AdminOutletContext>()

  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'active' | 'inactive' | 'pending' | 'archived'
  >('all')
  const [invitations, setInvitations] = useState<PendingInvitation[]>([])
  const [invitationsLoading, setInvitationsLoading] = useState(true)
  const [onboardingMode, setOnboardingMode] = useState<'invite' | 'password'>('invite')
  const [inviteBanner, setInviteBanner] = useState<{
    message: string
    inviteUrl?: string
  } | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)
  const [resendingId, setResendingId] = useState<string | null>(null)
  const [revokeTarget, setRevokeTarget] = useState<PendingInvitation | null>(null)
  const [revoking, setRevoking] = useState(false)
  const [revokeError, setRevokeError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<DirectoryUser | null>(null)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [role, setRole] = useState<DirectoryUserRole>('teacher')
  const [districtId, setDistrictId] = useState('')
  const [schoolId, setSchoolId] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [toggleTarget, setToggleTarget] = useState<DirectoryUser | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [toggleError, setToggleError] = useState('')
  const [formError, setFormError] = useState('')
  const [archiveTarget, setArchiveTarget] = useState<DirectoryUser | null>(null)
  const [archiving, setArchiving] = useState(false)
  const [archiveError, setArchiveError] = useState('')
  const [restoreTarget, setRestoreTarget] = useState<DirectoryUser | null>(null)
  const [restoring, setRestoring] = useState(false)
  const [restoreError, setRestoreError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<DirectoryUser | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [actionNotice, setActionNotice] = useState<string | null>(null)

  const openCreateModal = useCallback(() => {
    setEditingUser(null)
    setOnboardingMode('invite')
    setFullName('')
    setEmail('')
    setPhone('')
    setPassword('')
    setShowPassword(false)
    setRole('teacher')
    setDistrictId(directory.districts[0]?.id ?? '')
    setSchoolId(directory.schools[0]?.id ?? '')
    setIsActive(true)
    setFormError('')
    setModalOpen(true)
  }, [directory.districts, directory.schools])

  useEffect(() => {
    let mounted = true
    api
      .getInvitations()
      .then((res) => {
        if (mounted) setInvitations(res.invitations)
      })
      .catch(() => {
        // Ignore initial load error if backend is unavailable in preview mode
      })
      .finally(() => {
        if (mounted) setInvitationsLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  useEffect(() => {
    registerDirectoryAction(openCreateModal)
    return () => registerDirectoryAction(null)
  }, [registerDirectoryAction, openCreateModal])

  function openEditModal(target: DirectoryUser) {
    setEditingUser(target)
    setFullName(target.fullName)
    setEmail(target.email)
    setPhone(target.phone ?? '')
    setPassword('')
    setShowPassword(false)
    setRole(target.role)
    setDistrictId(target.districtId ?? directory.districts[0]?.id ?? '')
    setSchoolId(target.schoolId ?? directory.schools[0]?.id ?? '')
    setIsActive(target.isActive)
    setFormError('')
    setModalOpen(true)
  }

  const selectedRoleMeta = getRoleMeta(role)
  const selectedSchool = useMemo(
    () => directory.schools.find((s) => s.id === schoolId) ?? null,
    [directory.schools, schoolId],
  )

  // Group Partner Schools by District for the SelectDropdown (district is derived automatically)
  const groupedSchoolOptions = useMemo<SelectOptionGroup[]>(() => {
    const byDistrict = new Map<string, typeof directory.schools>()
    for (const s of directory.schools) {
      const list = byDistrict.get(s.districtId) ?? []
      list.push(s)
      byDistrict.set(s.districtId, list)
    }
    return directory.districts
      .map((d) => ({
        label: d.shortName,
        options: (byDistrict.get(d.id) ?? []).map((s) => ({
          value: s.id,
          label: s.name,
          hint: s.community,
          dotColor: d.accentColor,
        })),
      }))
      .filter((g) => g.options.length > 0)
  }, [directory.districts, directory.schools])

  const districtOptions = useMemo(
    () =>
      directory.districts.map((d) => ({
        value: d.id,
        label: d.name,
        hint: d.shortName,
        dotColor: d.accentColor,
      })),
    [directory.districts],
  )

  const groupedRoleOptions = useMemo<SelectOptionGroup[]>(() => {
    const groups: ('Admin Console' | 'Regional & District' | 'School Educators')[] = [
      'Admin Console',
      'Regional & District',
      'School Educators',
    ]
    return groups.map((group) => ({
      label: group,
      options: DIRECTORY_ROLE_OPTIONS.filter((r) => r.group === group).map((r) => ({
        value: r.value,
        label: r.label,
        dotColor: r.dotColor,
      })),
    }))
  }, [])

  const archivedUsers = useMemo(() => directory.archivedUsers ?? [], [directory.archivedUsers])
  const userListForRoleFilter = statusFilter === 'archived' ? archivedUsers : directory.users

  const roleFilterOptions = useMemo(
    () => [
      { value: 'all', label: `All Roles (${userListForRoleFilter.length})` },
      ...DIRECTORY_ROLE_OPTIONS.map((r) => {
        const count = userListForRoleFilter.filter((u) => u.role === r.value).length
        return {
          value: r.value,
          label: r.label,
          hint: String(count),
          dotColor: r.dotColor,
        }
      }),
    ],
    [userListForRoleFilter],
  )

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!fullName.trim() || !email.trim()) {
      setFormError('Full name and email address are required.')
      return
    }
    const isInviteCreate = !editingUser && onboardingMode === 'invite'
    if (!editingUser && !isInviteCreate && password.trim().length < 8) {
      setFormError('Set an initial password of at least 8 characters so this person can sign in.')
      return
    }
    if (editingUser && password.trim().length > 0 && password.trim().length < 8) {
      setFormError('New password must be at least 8 characters.')
      return
    }
    if (selectedRoleMeta.scope === 'district' && !districtId) {
      setFormError('Select a district for this role.')
      return
    }
    if (selectedRoleMeta.scope === 'school' && !schoolId) {
      setFormError('Select a partner school for this role.')
      return
    }

    setFormError('')
    setSubmitting(true)
    try {
      const scopedDistrictId =
        selectedRoleMeta.scope === 'district'
          ? districtId
          : selectedRoleMeta.scope === 'school'
            ? (selectedSchool?.districtId ?? null)
            : null
      const scopedSchoolId = selectedRoleMeta.scope === 'school' ? schoolId : null

      if (isInviteCreate) {
        const res = await api.createInvitation({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim() || null,
          role,
          districtId: scopedDistrictId,
          schoolId: scopedSchoolId,
        })
        setInvitations(res.invitations)
        setCopiedLink(false)
        setInviteBanner({
          message:
            res.delivery === 'resend'
              ? `Invitation email sent to ${email.trim().toLowerCase()}.`
              : `Invitation created for ${email.trim().toLowerCase()} (local dev mode — copy the link below).`,
          inviteUrl: res.inviteUrl,
        })
        setStatusFilter('pending')
        setModalOpen(false)
        return
      }

      const payload = {
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || null,
        ...(password.trim() ? { password } : {}),
        role,
        districtId: scopedDistrictId,
        schoolId: scopedSchoolId,
        isActive,
      }
      const snapshot = editingUser
        ? await api.updateUser(editingUser.id, payload)
        : await api.createUser(payload)
      applyDirectorySnapshot(snapshot)
      setModalOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save user.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResendInvite(inv: PendingInvitation) {
    setResendingId(inv.id)
    try {
      const res = await api.resendInvitation(inv.id)
      setInvitations(res.invitations)
      setCopiedLink(false)
      setInviteBanner({
        message:
          res.delivery === 'resend'
            ? `Invitation email resent to ${inv.email}.`
            : `Invitation link refreshed for ${inv.email} (local dev mode — copy the link below).`,
        inviteUrl: res.inviteUrl,
      })
    } catch (err) {
      setInviteBanner({
        message: err instanceof Error ? err.message : 'Unable to resend invitation.',
      })
    } finally {
      setResendingId(null)
    }
  }

  async function handleConfirmRevoke() {
    if (!revokeTarget) return
    setRevokeError('')
    setRevoking(true)
    try {
      const res = await api.revokeInvitation(revokeTarget.id)
      setInvitations(res.invitations)
      setRevokeTarget(null)
    } catch (err) {
      setRevokeError(err instanceof Error ? err.message : 'Unable to revoke invitation.')
    } finally {
      setRevoking(false)
    }
  }

  async function handleCopyInviteUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url)
      setCopiedLink(true)
      window.setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      // Ignore clipboard permission errors
    }
  }

  async function handleConfirmToggleActive() {
    if (!toggleTarget || toggleTarget.id === currentUser?.id) return
    setToggleError('')
    setTogglingId(toggleTarget.id)
    try {
      const snapshot = await api.updateUser(toggleTarget.id, { isActive: !toggleTarget.isActive })
      applyDirectorySnapshot(snapshot)
      setToggleTarget(null)
    } catch (err) {
      setToggleError(err instanceof Error ? err.message : 'Unable to update account status.')
    } finally {
      setTogglingId(null)
    }
  }

  async function handleConfirmArchive() {
    if (!archiveTarget) return
    setArchiveError('')
    setArchiving(true)
    try {
      const snapshot = await api.archiveUser(archiveTarget.id)
      applyDirectorySnapshot(snapshot)
      setActionNotice(
        `Archived ${archiveTarget.fullName}. Access is suspended until restored or permanently deleted from Archived.`,
      )
      setArchiveTarget(null)
    } catch (err) {
      setArchiveError(err instanceof Error ? err.message : 'Unable to archive user.')
    } finally {
      setArchiving(false)
    }
  }

  async function handleConfirmRestore() {
    if (!restoreTarget) return
    setRestoreError('')
    setRestoring(true)
    try {
      const snapshot = await api.restoreUser(restoreTarget.id)
      applyDirectorySnapshot(snapshot)
      setActionNotice(
        `Restored ${restoreTarget.fullName} and reactivated their sign-in access.`,
      )
      setRestoreTarget(null)
    } catch (err) {
      setRestoreError(err instanceof Error ? err.message : 'Unable to restore user.')
    } finally {
      setRestoring(false)
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return
    setDeleteError('')
    setDeleting(true)
    try {
      const snapshot = await api.deleteUser(deleteTarget.id)
      applyDirectorySnapshot(snapshot)
      setActionNotice(`Permanently deleted ${deleteTarget.fullName} from the database.`)
      setDeleteTarget(null)
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Unable to delete user.')
    } finally {
      setDeleting(false)
    }
  }

  const activeUsersCount = useMemo(
    () => directory.users.filter((u) => u.isActive).length,
    [directory.users],
  )
  const adminUsersCount = useMemo(
    () => directory.users.filter((u) => u.role === 'admin').length,
    [directory.users],
  )

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const sourceList = statusFilter === 'archived' ? archivedUsers : directory.users
    return sourceList.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false
      if (statusFilter === 'active' && !u.isActive) return false
      if (statusFilter === 'inactive' && u.isActive) return false
      if (!q) return true
      const roleLabel = getRoleMeta(u.role).label
      return `${u.fullName} ${u.email} ${u.phone ?? ''} ${roleLabel} ${u.districtName ?? ''} ${u.schoolName ?? ''}`
        .toLowerCase()
        .includes(q)
    })
  }, [archivedUsers, directory.users, roleFilter, statusFilter, searchQuery])

  const filteredInvitations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return invitations.filter((inv) => {
      if (roleFilter !== 'all' && inv.role !== roleFilter) return false
      if (!q) return true
      const roleLabel = getRoleMeta(inv.role).label
      return `${inv.fullName} ${inv.email} ${inv.phone ?? ''} ${roleLabel} ${inv.districtName ?? ''} ${inv.schoolName ?? ''}`
        .toLowerCase()
        .includes(q)
    })
  }, [invitations, roleFilter, searchQuery])

  return (
    <div className="bs-page-enter space-y-5">
      <PageHeaderBreadcrumb
        moduleLabel="Directory module"
        pageLabel="Users & Roles"
        infoTitle="Users & Roles Directory"
        infoSummary="Add and manage BrightStart administrators, regional and district officers, SISOs, STEM coordinators, headteachers, and teachers from one list."
        capabilities={[
          'Assign each person a role for the whole region, a district, or a partner school',
          'Districts are matched automatically whenever you choose a Partner School',
          'Archive accounts first to suspend access; restore mistakes or delete permanently from Archived',
        ]}
      />

      <CollapsibleStatsPanel open={statsOpen}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5">
            <p className="text-[12.5px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
              Total Accounts
            </p>
            <p className="mt-2 font-heading text-[30px] leading-none font-extrabold text-[#17243a]">
              {directory.users.length}
            </p>
            <p className="mt-1.5 text-[13px] text-[#64748b]">Across all BrightStart roles</p>
          </div>

          <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5">
            <p className="text-[12.5px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
              Active Users
            </p>
            <p className="mt-2 font-heading text-[30px] leading-none font-extrabold text-[#0e6b40]">
              {activeUsersCount}
              <span className="ml-1 text-[16px] font-semibold text-[#94a3b8]">
                / {directory.users.length}
              </span>
            </p>
            <p className="mt-1.5 text-[13px] text-[#64748b]">Enabled for portal sign-in</p>
          </div>

          <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5">
            <p className="text-[12.5px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
              Admin Console Staff
            </p>
            <p className="mt-2 font-heading text-[30px] leading-none font-extrabold text-[#28458b]">
              {adminUsersCount}
            </p>
            <p className="mt-1.5 text-[13px] text-[#64748b]">Admin Console access accounts</p>
          </div>
        </div>
      </CollapsibleStatsPanel>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#e6eaf0] bg-[#f8fafc] p-1">
          {[
            { key: 'all' as const, label: 'All', count: directory.users.length },
            { key: 'active' as const, label: 'Active', count: activeUsersCount },
            {
              key: 'inactive' as const,
              label: 'Inactive',
              count: directory.users.length - activeUsersCount,
            },
            {
              key: 'pending' as const,
              label: 'Pending Invites',
              count: invitations.length,
            },
            {
              key: 'archived' as const,
              label: 'Archived',
              count: archivedUsers.length,
            },
          ].map((tab) => {
            const active = statusFilter === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`bs-tactile inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-[13.5px] font-semibold ${
                  active
                    ? 'bg-white text-[#17243a] shadow-xs ring-1 ring-[#e2e8f0]'
                    : 'text-[#64748b] hover:text-[#17243a]'
                }`}
              >
                {tab.key === 'archived' && <Archive className="h-3.5 w-3.5" />}
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11.5px] font-bold ${
                    active
                      ? tab.key === 'archived'
                        ? 'bg-[#fef6e7] text-[#b45309]'
                        : 'bg-[#eff4fb] text-[#28458b]'
                      : tab.key === 'archived' && tab.count > 0
                        ? 'bg-[#fef6e7] text-[#b45309]'
                        : 'bg-[#e9eef5] text-[#64748b]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            )
          })}
        </div>

        <div className="w-[230px]">
          <SelectDropdown
            ariaLabel="Filter users by role"
            value={roleFilter}
            onChange={setRoleFilter}
            options={roleFilterOptions}
            size="md"
            pill
          />
        </div>
      </div>

      {/* Invite Delivery Confirmation Banner */}
      {inviteBanner && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#ccebd9] bg-[#f0fdf4] px-4 py-3 text-[13.5px] text-[#166534]"
        >
          <div className="min-w-0 flex-1 space-y-1">
            <p className="font-semibold text-[#0e6b40]">{inviteBanner.message}</p>
            {inviteBanner.inviteUrl && (
              <p className="truncate font-mono text-[12px] text-[#1e3a8a]">
                {inviteBanner.inviteUrl}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {inviteBanner.inviteUrl && (
              <button
                type="button"
                onClick={() => handleCopyInviteUrl(inviteBanner.inviteUrl!)}
                className="bs-tactile inline-flex items-center gap-1.5 rounded-full bg-[#28458b] px-3.5 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#17243a]"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedLink ? 'Copied' : 'Copy Invite Link'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setInviteBanner(null)}
              aria-label="Dismiss notification"
              className="bs-tactile inline-flex h-7 w-7 items-center justify-center rounded-full text-[#166534] hover:bg-[#dcfce7]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Action Feedback Banner */}
      {actionNotice && (
        <div
          role="status"
          className="bs-surface-enter flex items-center justify-between gap-3 rounded-[20px] border border-[#ccebd9] bg-[#f0fdf4] px-4 py-3 text-[13.5px] font-semibold text-[#0e6b40]"
        >
          <span className="inline-flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0" />
            <span>{actionNotice}</span>
          </span>
          <button
            type="button"
            onClick={() => setActionNotice(null)}
            aria-label="Dismiss notification"
            className="bs-tactile inline-flex h-7 w-7 items-center justify-center rounded-full text-[#166534] hover:bg-[#dcfce7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Archived Users Safety Banner */}
      {statusFilter === 'archived' && archivedUsers.length > 0 && (
        <div className="bs-surface-enter flex items-start gap-3 rounded-[20px] border border-[#fde2b8] bg-[#fefaf3] px-4 py-3.5">
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#fef3c7] text-[#b45309]">
            <Archive className="h-4 w-4" />
          </span>
          <div>
            <p className="font-heading text-[13.5px] font-bold text-[#17243a]">
              {archivedUsers.length} archived {archivedUsers.length === 1 ? 'account' : 'accounts'}
            </p>
            <p className="mt-0.5 text-[12.5px] text-[#64748b]">
              Archived accounts are suspended and cannot sign in or appear in portal directories.
              Restore an account to reactivate access, or delete permanently to remove its database
              and authentication records.
            </p>
          </div>
        </div>
      )}

      {/* Pending Invitations Table OR Users Directory Table */}
      {statusFilter === 'pending' ? (
        invitationsLoading ? (
          <div className="overflow-hidden rounded-[22px] border border-[#e6eaf0] bg-white p-5 space-y-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="relative h-12 w-full overflow-hidden rounded-xl bg-[#edece8]"
              >
                <span aria-hidden="true" className="bs-shimmer-layer" />
              </div>
            ))}
          </div>
        ) : filteredInvitations.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[22px] border border-dashed border-[#d8e0ec] bg-[#fafbfd] px-6 py-14 text-center">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eff4fb] text-[#28458b]">
              <Send className="h-6 w-6" />
            </span>
            <h3 className="mt-4 font-heading text-[17px] font-bold text-[#17243a]">
              No pending invitations
            </h3>
            <p className="mt-1 max-w-sm text-[14px] text-[#64748b]">
              Invite an administrator, coordinator, headteacher, or teacher by email so they can
              set their own password.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="bs-tactile mt-5 inline-flex items-center gap-2 rounded-full bg-[#28458b] px-5 py-2.5 font-heading text-[14px] font-bold text-white hover:bg-[#17243a]"
            >
              <Send className="h-4 w-4" />
              <span>Send Invitation</span>
            </button>
          </div>
        ) : (
          <div className="overflow-hidden rounded-[22px] border border-[#e6eaf0] bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#f1f3f6] bg-[#fafbfd] text-[11.5px] font-extrabold tracking-[0.08em] text-[#64748b] uppercase">
                    <th className="px-5 py-3.5">Invitee</th>
                    <th className="px-4 py-3.5">Role</th>
                    <th className="px-4 py-3.5">Assignment</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f1f3f6] text-[14px]">
                  {filteredInvitations.map((inv) => {
                    const meta = getRoleMeta(inv.role)
                    const isResending = resendingId === inv.id
                    return (
                      <tr
                        key={inv.id}
                        className="transition-colors duration-150 hover:bg-[#fafbfd]"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fef7ec] font-heading text-[13px] font-extrabold text-[#b45309] ring-1 ring-[#fde6c4]">
                              {getInitials(inv.fullName)}
                            </span>
                            <div className="min-w-0">
                              <span className="block truncate font-heading font-bold text-[#17243a]">
                                {inv.fullName}
                              </span>
                              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12.5px] text-[#64748b]">
                                <span className="inline-flex items-center gap-1">
                                  <Mail className="h-3 w-3 text-[#94a3b8]" />
                                  {inv.email}
                                </span>
                                {inv.phone && (
                                  <span className="inline-flex items-center gap-1">
                                    <Phone className="h-3 w-3 text-[#94a3b8]" />
                                    {inv.phone}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-bold ${meta.badgeClass}`}
                          >
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: meta.dotColor }}
                            />
                            {meta.label}
                          </span>
                        </td>

                        <td className="px-4 py-3.5">
                          {inv.schoolName ? (
                            <div className="space-y-0.5">
                              <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#17243a]">
                                <Building2 className="h-3.5 w-3.5 text-[#28458b]" />
                                <span>{inv.schoolName}</span>
                              </p>
                              {inv.districtName && (
                                <p className="inline-flex items-center gap-1 text-[12px] text-[#64748b]">
                                  <MapPin className="h-3 w-3 text-[#94a3b8]" />
                                  <span>{inv.districtName}</span>
                                </p>
                              )}
                            </div>
                          ) : inv.districtName ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f8fafc] px-2.5 py-1 text-[12.5px] font-semibold text-[#334155] ring-1 ring-[#e2e8f0]">
                              <MapPin className="h-3.5 w-3.5 text-[#28458b]" />
                              {inv.districtName}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#64748b]">
                              <ShieldCheck className="h-3.5 w-3.5 text-[#0e6b40]" />
                              Western Region
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="space-y-0.5">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-bold ${
                                inv.isExpired
                                  ? 'border-[#fecaca] bg-[#fef2f2] text-[#cc2222]'
                                  : 'border-[#fde6c4] bg-[#fef7ec] text-[#b45309]'
                              }`}
                            >
                              <Clock className="h-3.5 w-3.5" />
                              <span>{inv.isExpired ? 'Expired' : 'Pending'}</span>
                            </span>
                            <p className="text-[11.5px] text-[#64748b]">
                              {inv.isExpired ? 'Expired ' : 'Expires '}
                              {new Date(inv.expiresAt).toLocaleDateString()}
                            </p>
                          </div>
                        </td>

                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={isResending}
                              onClick={() => handleResendInvite(inv)}
                              aria-label={`Resend invitation to ${inv.fullName}`}
                              title="Resend invitation"
                              className="bs-tactile inline-flex items-center gap-1.5 rounded-full border border-[#dce3ee] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#28458b] hover:border-[#28458b] hover:bg-[#eff4fb] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <RefreshCw
                                className={`h-3.5 w-3.5 ${isResending ? 'animate-spin' : ''}`}
                              />
                              <span>{isResending ? 'Sending…' : 'Resend'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRevokeError('')
                                setRevokeTarget(inv)
                              }}
                              aria-label={`Revoke invitation for ${inv.fullName}`}
                              title="Revoke invitation"
                              className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-full text-[#64748b] hover:bg-[#fef2f2] hover:text-[#cc2222]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : directoryLoading && directory.users.length === 0 ? (
        <div className="overflow-hidden rounded-[22px] border border-[#e6eaf0] bg-white p-5 space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="relative h-12 w-full overflow-hidden rounded-xl bg-[#edece8]"
            >
              <span aria-hidden="true" className="bs-shimmer-layer" />
            </div>
          ))}
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[22px] border border-dashed border-[#d8e0ec] bg-[#fafbfd] px-6 py-14 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eff4fb] text-[#28458b]">
            {statusFilter === 'archived' ? (
              <Archive className="h-6 w-6" />
            ) : (
              <Users className="h-6 w-6" />
            )}
          </span>
          <h3 className="mt-4 font-heading text-[17px] font-bold text-[#17243a]">
            {statusFilter === 'archived'
              ? archivedUsers.length === 0
                ? 'No archived accounts'
                : 'No matching archived accounts'
              : 'No matching users'}
          </h3>
          <p className="mt-1 max-w-sm text-[14px] text-[#64748b]">
            {statusFilter === 'archived'
              ? archivedUsers.length === 0
                ? 'Accounts moved to Archive appear here suspended until you restore or permanently delete them.'
                : 'Try adjusting your search or role filter.'
              : 'Adjust your search or role filter, or provision a new user account.'}
          </p>
          {statusFilter !== 'archived' && (
            <button
              type="button"
              onClick={openCreateModal}
              className="bs-tactile mt-5 inline-flex items-center gap-2 rounded-full bg-[#28458b] px-5 py-2.5 font-heading text-[14px] font-bold text-white hover:bg-[#17243a]"
            >
              <Plus className="h-4 w-4" />
              <span>Add User</span>
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-[22px] border border-[#e6eaf0] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#f1f3f6] bg-[#fafbfd] text-[11.5px] font-extrabold tracking-[0.08em] text-[#64748b] uppercase">
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Assignment</th>
                  <th className="px-4 py-3.5">
                    {statusFilter === 'archived' ? 'Archived' : 'Status'}
                  </th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f3f6] text-[14px]">
                {filteredUsers.map((entry) => {
                  const meta = getRoleMeta(entry.role)
                  const isSelf = entry.id === currentUser?.id
                  return (
                    <tr
                      key={entry.id}
                      className="transition-colors duration-150 hover:bg-[#fafbfd]"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#eff4fb] font-heading text-[13px] font-extrabold text-[#28458b] ring-1 ring-[#dbe6f7]">
                            {getInitials(entry.fullName)}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate font-heading font-bold text-[#17243a]">
                                {entry.fullName}
                              </span>
                              {isSelf && (
                                <span className="rounded-full bg-[#eff4fb] px-2 py-0.5 text-[10.5px] font-bold text-[#28458b]">
                                  You
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12.5px] text-[#64748b]">
                              <span className="inline-flex items-center gap-1">
                                <Mail className="h-3 w-3 text-[#94a3b8]" />
                                {entry.email}
                              </span>
                              {entry.phone && (
                                <span className="inline-flex items-center gap-1">
                                  <Phone className="h-3 w-3 text-[#94a3b8]" />
                                  {entry.phone}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-bold ${meta.badgeClass}`}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: meta.dotColor }}
                          />
                          {meta.label}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        {entry.schoolName ? (
                          <div className="space-y-0.5">
                            <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#17243a]">
                              <Building2 className="h-3.5 w-3.5 text-[#28458b]" />
                              <span>{entry.schoolName}</span>
                            </p>
                            {entry.districtName && (
                              <p className="inline-flex items-center gap-1 text-[12px] text-[#64748b]">
                                <MapPin className="h-3 w-3 text-[#94a3b8]" />
                                <span>{entry.districtName}</span>
                              </p>
                            )}
                          </div>
                        ) : entry.districtName ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f8fafc] px-2.5 py-1 text-[12.5px] font-semibold text-[#334155] ring-1 ring-[#e2e8f0]">
                            <MapPin className="h-3.5 w-3.5 text-[#28458b]" />
                            {entry.districtName}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#64748b]">
                            <ShieldCheck className="h-3.5 w-3.5 text-[#0e6b40]" />
                            Western Region
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        {statusFilter === 'archived' ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#fde2b8] bg-[#fef6e7] px-2.5 py-1 text-[12px] font-bold text-[#b45309]">
                              <Archive className="h-3.5 w-3.5" />
                              <span>Archived · Suspended</span>
                            </span>
                            {entry.archivedAt && (
                              <p className="pl-1 text-[11.5px] text-[#94a3b8]">
                                {entry.archivedAt.slice(0, 10)}
                              </p>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isSelf || togglingId === entry.id}
                            onClick={() => {
                              setToggleError('')
                              setToggleTarget(entry)
                            }}
                            title={
                              isSelf
                                ? 'You cannot deactivate your own account'
                                : entry.isActive
                                  ? 'Deactivate account'
                                  : 'Activate account'
                            }
                            className={`bs-tactile inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-bold disabled:cursor-not-allowed disabled:opacity-65 ${
                              entry.isActive
                                ? 'border-[#ccebd9] bg-[#ecfdf3] text-[#0e6b40] hover:bg-[#daf7e7]'
                                : 'border-[#e2e8f0] bg-[#f8fafc] text-[#64748b] hover:bg-[#f1f5f9]'
                            }`}
                          >
                            {entry.isActive ? (
                              <>
                                <UserCheck className="h-3.5 w-3.5" />
                                <span>Active</span>
                              </>
                            ) : (
                              <>
                                <UserX className="h-3.5 w-3.5" />
                                <span>Inactive</span>
                              </>
                            )}
                          </button>
                        )}
                      </td>

                      <td className="px-5 py-3.5">
                        {statusFilter === 'archived' ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setRestoreError('')
                                setRestoreTarget(entry)
                              }}
                              aria-label={`Restore ${entry.fullName}`}
                              title="Restore user account"
                              className="bs-tactile inline-flex items-center gap-1.5 rounded-full border border-[#ccebd9] bg-[#ecfdf3] px-3 py-1.5 text-[12px] font-bold text-[#0e6b40] hover:bg-[#0e6b40] hover:text-white"
                            >
                              <ArchiveRestore className="h-3.5 w-3.5" />
                              <span>Restore</span>
                            </button>
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => {
                                setDeleteError('')
                                setDeleteTarget(entry)
                              }}
                              aria-label={`Permanently delete ${entry.fullName}`}
                              title="Permanently delete user"
                              className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#fecaca] bg-white text-[#cc2222] hover:bg-[#cc2222] hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(entry)}
                              aria-label={`Edit ${entry.fullName}`}
                              className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-full text-[#475569] hover:bg-[#eff4fb] hover:text-[#28458b]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => {
                                setArchiveError('')
                                setArchiveTarget(entry)
                              }}
                              aria-label={`Archive ${entry.fullName}`}
                              title={
                                isSelf
                                  ? 'You cannot archive your own account'
                                  : 'Move user to Archive'
                              }
                              className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-full text-[#64748b] hover:bg-[#fef6e7] hover:text-[#b45309] disabled:cursor-not-allowed disabled:opacity-35"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit User Modal */}
      <DirectoryModal
        open={modalOpen}
        kicker="Directory · Users & Roles"
        title={editingUser ? 'Edit User Account' : 'Add New User'}
        subtitle="Choose a role to assign this person to the whole region, a district, or a partner school."
        busy={submitting}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13.5px] font-medium text-[#b91c1c]"
            >
              {formError}
            </div>
          )}

          <div>
            <label
              htmlFor="user-full-name"
              className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
            >
              Full name
            </label>
            <input
              id="user-full-name"
              type="text"
              required
              maxLength={70}
              disabled={submitting}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Ama Mensah"
              className="h-11 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3.5 text-[14px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="user-email"
                className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
              >
                Email address
              </label>
              <input
                id="user-email"
                type="email"
                required
                disabled={submitting}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@school.edu.gh"
                className="h-11 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3.5 text-[14px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
              />
            </div>

            <div>
              <label
                htmlFor="user-phone"
                className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
              >
                Phone <span className="font-normal text-[#94a3b8]">(optional)</span>
              </label>
              <input
                id="user-phone"
                type="tel"
                disabled={submitting}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+233241234567"
                className="h-11 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3.5 text-[14px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
              />
            </div>
          </div>

          {/* Onboarding Method Toggle (create mode only) */}
          {!editingUser && (
            <div>
              <span className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]">
                Onboarding method
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#f3f5f9] p-1">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setOnboardingMode('invite')
                    setFormError('')
                  }}
                  className={`bs-tactile inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-[13px] font-semibold ${
                    onboardingMode === 'invite'
                      ? 'bg-[#28458b] text-white shadow-xs'
                      : 'text-[#475569] hover:text-[#17243a]'
                  }`}
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Email Invite</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setOnboardingMode('password')
                    setFormError('')
                  }}
                  className={`bs-tactile inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-[13px] font-semibold ${
                    onboardingMode === 'password'
                      ? 'bg-[#17243a] text-white shadow-xs'
                      : 'text-[#475569] hover:text-[#17243a]'
                  }`}
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Set Password</span>
                </button>
              </div>
            </div>
          )}

          {!editingUser && onboardingMode === 'invite' ? (
            <div className="rounded-xl border border-[#d3e1f7] bg-[#eff4fb] px-3.5 py-2.5 text-[13px] text-[#28458b]">
              We&apos;ll email a branded BrightStart invitation link (valid for 72 hours) so this
              person can create their own password and activate their account.
            </div>
          ) : (
            <div>
              <label
                htmlFor="user-password"
                className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
              >
                {editingUser ? (
                  <>
                    New password <span className="font-normal text-[#94a3b8]">(optional)</span>
                  </>
                ) : (
                  'Initial password'
                )}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#94a3b8]" />
                <input
                  id="user-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required={!editingUser}
                  minLength={8}
                  maxLength={128}
                  disabled={submitting}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    editingUser
                      ? 'Leave blank to keep current password'
                      : 'Minimum 8 characters'
                  }
                  className="h-11 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] pr-11 pl-10 text-[14px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-3.5 -translate-y-1/2 text-[#94a3b8] hover:text-[#17243a]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1 text-[12px] text-[#64748b]">
                {editingUser
                  ? 'Enter a new password only if you want to reset sign-in access for this account.'
                  : 'Share this password securely with the user so they can sign in with their email.'}
              </p>
            </div>
          )}

          <div>
            <label
              htmlFor="user-role"
              className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
            >
              Role
            </label>
            <SelectDropdown
              id="user-role"
              ariaLabel="Select user role"
              value={role}
              onChange={(val) => setRole(val as DirectoryUserRole)}
              groups={groupedRoleOptions}
              disabled={submitting}
              size="lg"
            />
          </div>

          {/* Role-derived scope selector */}
          {selectedRoleMeta.scope === 'regional' && (
            <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-2.5 text-[13px] text-[#475569]">
              <strong className="text-[#17243a]">{selectedRoleMeta.label}</strong> operates at the{' '}
              <strong>Western Region</strong> level — no district or school restriction applies.
            </div>
          )}

          {selectedRoleMeta.scope === 'district' && (
            <div>
              <label
                htmlFor="user-district"
                className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
              >
                Assigned District
              </label>
              <SelectDropdown
                id="user-district"
                ariaLabel="Select assigned district"
                value={districtId}
                onChange={setDistrictId}
                options={districtOptions}
                placeholder="Select district"
                disabled={submitting}
                size="lg"
              />
            </div>
          )}

          {selectedRoleMeta.scope === 'school' && (
            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="user-school"
                  className="text-[13.5px] font-semibold text-[#17243a]"
                >
                  Partner School
                </label>
                {selectedSchool && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#eff4fb] px-2.5 py-0.5 text-[12px] font-semibold text-[#28458b]">
                    <MapPin className="h-3 w-3" />
                    <span>{selectedSchool.districtShortName}</span>
                  </span>
                )}
              </div>
              <SelectDropdown
                id="user-school"
                ariaLabel="Select partner school"
                value={schoolId}
                onChange={setSchoolId}
                groups={groupedSchoolOptions}
                placeholder="Select partner school"
                disabled={submitting}
                size="lg"
              />
            </div>
          )}

          {/* Account status toggle (hidden for own account and email invites) */}
          {editingUser?.id !== currentUser?.id &&
            (Boolean(editingUser) || onboardingMode === 'password') && (
            <div>
              <span className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]">
                Account status
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#f3f5f9] p-1">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setIsActive(true)}
                  className={`bs-tactile inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-[13.5px] font-semibold ${
                    isActive
                      ? 'bg-[#0e6b40] text-white shadow-xs'
                      : 'text-[#475569] hover:text-[#17243a]'
                  }`}
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Active</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setIsActive(false)}
                  className={`bs-tactile inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-[13.5px] font-semibold ${
                    !isActive
                      ? 'bg-[#17243a] text-white shadow-xs'
                      : 'text-[#475569] hover:text-[#17243a]'
                  }`}
                >
                  <UserX className="h-3.5 w-3.5" />
                  <span>Inactive</span>
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-[#f1f3f6] pt-4">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setModalOpen(false)}
              className="bs-tactile rounded-full px-4 py-2.5 text-[14px] font-semibold text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#17243a]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
              className="bs-tactile inline-flex min-w-[132px] items-center justify-center gap-2 rounded-full bg-[#28458b] px-5 py-2.5 font-heading text-[14px] font-bold text-white shadow-[0_10px_22px_-8px_rgba(40,69,139,0.5)] hover:bg-[#17243a] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>
                    {!editingUser && onboardingMode === 'invite' ? 'Sending…' : 'Saving…'}
                  </span>
                </>
              ) : (
                <span>
                  {editingUser
                    ? 'Save changes'
                    : onboardingMode === 'invite'
                      ? 'Send invitation'
                      : 'Add user'}
                </span>
              )}
            </button>
          </div>
        </form>
      </DirectoryModal>

      {/* Deactivate / Reactivate Account Confirmation Modal */}
      <ConfirmationModal
        open={Boolean(toggleTarget)}
        variant={toggleTarget?.isActive ? 'danger' : 'save'}
        icon={toggleTarget?.isActive ? UserX : UserCheck}
        title={
          toggleTarget
            ? toggleTarget.isActive
              ? `Deactivate ${toggleTarget.fullName}?`
              : `Reactivate ${toggleTarget.fullName}?`
            : undefined
        }
        description={
          toggleTarget
            ? toggleTarget.isActive
              ? `Deactivating ${toggleTarget.fullName} (${toggleTarget.email}) will block them from signing in until reactivated.`
              : `Reactivating ${toggleTarget.fullName} (${toggleTarget.email}) will restore their sign-in access.`
            : undefined
        }
        confirmLabel={
          togglingId !== null
            ? toggleTarget?.isActive
              ? 'Deactivating…'
              : 'Reactivating…'
            : toggleTarget?.isActive
              ? 'Deactivate account'
              : 'Reactivate account'
        }
        cancelLabel="Cancel"
        isConfirming={togglingId !== null}
        onConfirm={handleConfirmToggleActive}
        onClose={() => setToggleTarget(null)}
      >
        {toggleError && (
          <div
            role="alert"
            className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13.5px] font-medium text-[#b91c1c]"
          >
            {toggleError}
          </div>
        )}
      </ConfirmationModal>

      {/* Revoke Invitation Confirmation Modal */}
      <ConfirmationModal
        open={Boolean(revokeTarget)}
        variant="danger"
        icon={Trash2}
        title="Revoke invitation?"
        description={
          revokeTarget
            ? `Revoke the pending invitation for ${revokeTarget.fullName} (${revokeTarget.email})? Their invite link will stop working immediately.`
            : undefined
        }
        confirmLabel={revoking ? 'Revoking…' : 'Revoke invitation'}
        cancelLabel="Cancel"
        isConfirming={revoking}
        onConfirm={handleConfirmRevoke}
        onClose={() => setRevokeTarget(null)}
      >
        {revokeError && (
          <div
            role="alert"
            className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13.5px] font-medium text-[#b91c1c]"
          >
            {revokeError}
          </div>
        )}
      </ConfirmationModal>

      {/* Archive (Soft Delete) Confirmation Modal */}
      <ConfirmationModal
        open={Boolean(archiveTarget)}
        variant="discard"
        icon={Archive}
        title="Move user account to Archive?"
        description={
          archiveTarget
            ? `Archiving ${archiveTarget.fullName} (${archiveTarget.email}) will immediately suspend their sign-in access and move their record to the Archived tab. You can restore them later or permanently delete them from Archived.`
            : undefined
        }
        confirmLabel={archiving ? 'Archiving…' : 'Archive user'}
        cancelLabel="Cancel"
        isConfirming={archiving}
        onConfirm={handleConfirmArchive}
        onClose={() => setArchiveTarget(null)}
      >
        {archiveError && (
          <div
            role="alert"
            className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13.5px] font-medium text-[#b91c1c]"
          >
            {archiveError}
          </div>
        )}
      </ConfirmationModal>

      {/* Restore User Confirmation Modal */}
      <ConfirmationModal
        open={Boolean(restoreTarget)}
        variant="save"
        icon={ArchiveRestore}
        title="Restore user account?"
        description={
          restoreTarget
            ? `Restoring ${restoreTarget.fullName} (${restoreTarget.email}) will return their account to Users & Roles and reactivate their sign-in access.`
            : undefined
        }
        confirmLabel={restoring ? 'Restoring…' : 'Restore user'}
        cancelLabel="Cancel"
        isConfirming={restoring}
        onConfirm={handleConfirmRestore}
        onClose={() => setRestoreTarget(null)}
      >
        {restoreError && (
          <div
            role="alert"
            className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13.5px] font-medium text-[#b91c1c]"
          >
            {restoreError}
          </div>
        )}
      </ConfirmationModal>

      {/* Permanent Delete Confirmation Modal */}
      <ConfirmationModal
        open={Boolean(deleteTarget)}
        variant="danger"
        icon={Trash2}
        title="Permanently delete user account?"
        description={
          deleteTarget
            ? `This permanently deletes ${deleteTarget.fullName} (${deleteTarget.email}) from the database and removes their WorkOS authentication account. This cannot be undone.`
            : undefined
        }
        confirmLabel={deleting ? 'Deleting…' : 'Delete permanently'}
        cancelLabel="Cancel"
        isConfirming={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      >
        {deleteError && (
          <div
            role="alert"
            className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13.5px] font-medium text-[#b91c1c]"
          >
            {deleteError}
          </div>
        )}
      </ConfirmationModal>
    </div>
  )
}
