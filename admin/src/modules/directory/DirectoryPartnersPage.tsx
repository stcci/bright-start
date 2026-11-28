import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  Handshake,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { ShimmerImage } from '@brightstart/ui'
import { api } from '@/api'
import type { AdminOutletContext } from '@/components/AdminLayout'
import { CollapsibleStatsPanel } from '@/components/CollapsibleStatsPanel'
import { PageHeaderBreadcrumb } from '@/components/PageHeaderBreadcrumb'
import { DirectoryImageField, DirectoryModal } from '@/modules/directory/DirectoryModal'
import {
  DIRECTORY_ACCENT_PALETTE,
  PARTNER_ROLE_LABELS,
  type DirectoryPartner,
  type DirectoryPartnerRoleType,
} from '@/modules/directory/directoryTypes'

export function DirectoryPartnersPage() {
  const {
    searchQuery,
    filters,
    statsOpen,
    directory,
    directoryLoading,
    applyDirectorySnapshot,
    registerDirectoryAction,
  } = useOutletContext<AdminOutletContext>()

  const [roleFilter, setRoleFilter] = useState<'all' | DirectoryPartnerRoleType>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingPartner, setEditingPartner] = useState<DirectoryPartner | null>(null)
  const [name, setName] = useState('')
  const [shortName, setShortName] = useState('')
  const [roleType, setRoleType] = useState<DirectoryPartnerRoleType>('sponsor')
  const [tagline, setTagline] = useState('')
  const [websiteUrl, setWebsiteUrl] = useState('')
  const [accentColor, setAccentColor] = useState('#28458b')
  const [logoKey, setLogoKey] = useState<string | null>(null)
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [photoKey, setPhotoKey] = useState<string | null>(null)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [isActive, setIsActive] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [formError, setFormError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<DirectoryPartner | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const openCreateModal = useCallback(() => {
    setEditingPartner(null)
    setName('')
    setShortName('')
    setRoleType('sponsor')
    setTagline('')
    setWebsiteUrl('')
    setAccentColor('#28458b')
    setLogoKey(null)
    setLogoUrl(null)
    setPhotoKey(null)
    setPhotoUrl(null)
    setIsActive(true)
    setFormError('')
    setModalOpen(true)
  }, [])

  useEffect(() => {
    registerDirectoryAction(openCreateModal)
    return () => registerDirectoryAction(null)
  }, [registerDirectoryAction, openCreateModal])

  function openEditModal(partner: DirectoryPartner) {
    setEditingPartner(partner)
    setName(partner.name)
    setShortName(partner.shortName)
    setRoleType(partner.roleType)
    setTagline(partner.tagline ?? '')
    setWebsiteUrl(partner.websiteUrl ?? '')
    setAccentColor(partner.accentColor)
    setLogoKey(partner.logoKey)
    setLogoUrl(partner.logoUrl)
    setPhotoKey(partner.photoKey)
    setPhotoUrl(partner.photoUrl)
    setIsActive(partner.isActive)
    setFormError('')
    setModalOpen(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim() || !shortName.trim()) {
      setFormError('Partner name and short name are required.')
      return
    }
    setFormError('')
    setSubmitting(true)
    try {
      const payload = {
        name: name.trim(),
        shortName: shortName.trim(),
        roleType,
        tagline: tagline.trim() || null,
        websiteUrl: websiteUrl.trim() || null,
        accentColor,
        logoKey,
        photoKey,
        isActive,
      }
      const snapshot = editingPartner
        ? await api.updatePartner(editingPartner.id, payload)
        : await api.createPartner(payload)
      applyDirectorySnapshot(snapshot)
      setModalOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save partner.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleToggleVisibility(partner: DirectoryPartner) {
    setTogglingId(partner.id)
    try {
      const snapshot = await api.updatePartner(partner.id, { isActive: !partner.isActive })
      applyDirectorySnapshot(snapshot)
    } finally {
      setTogglingId(null)
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return
    setDeleteError('')
    setDeleting(true)
    try {
      const snapshot = await api.deletePartner(deleteTarget.id)
      applyDirectorySnapshot(snapshot)
      setDeleteTarget(null)
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Unable to remove partner.')
    } finally {
      setDeleting(false)
    }
  }

  const sponsorCount = useMemo(
    () => directory.partners.filter((p) => p.roleType === 'sponsor').length,
    [directory.partners],
  )
  const implementingCount = useMemo(
    () => directory.partners.filter((p) => p.roleType === 'implementing_partner').length,
    [directory.partners],
  )
  const publicCount = useMemo(
    () => directory.partners.filter((p) => p.isActive).length,
    [directory.partners],
  )

  const filteredPartners = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return directory.partners.filter((p) => {
      if (roleFilter !== 'all' && p.roleType !== roleFilter) return false
      if (filters.status === 'public' && !p.isActive) return false
      if (filters.status === 'private' && p.isActive) return false
      if (!q) return true
      return `${p.name} ${p.shortName} ${p.tagline ?? ''} ${PARTNER_ROLE_LABELS[p.roleType]}`
        .toLowerCase()
        .includes(q)
    })
  }, [directory.partners, roleFilter, filters.status, searchQuery])

  return (
    <div className="bs-page-enter space-y-5">
      <PageHeaderBreadcrumb
        moduleLabel="Directory module"
        pageLabel="Partners"
        infoTitle="Sponsors & Implementing Partners"
        infoSummary="Manage Jubilee & TEN Partners, STCCI, and institutional partners featured on the public BrightStart website, including logos, photography, and Public/Private visibility."
        capabilities={[
          'Upload or replace partner logos and feature photos for the public website',
          'Switch between Public and Private to control who appears on the public site',
          'Organize partners into Sponsors and Implementing Partners',
        ]}
      />

      <CollapsibleStatsPanel open={statsOpen}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5">
            <p className="text-[12.5px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
              Total Partners
            </p>
            <p className="mt-2 font-heading text-[30px] leading-none font-extrabold text-[#17243a]">
              {directory.partners.length}
            </p>
            <p className="mt-1.5 text-[13px] text-[#64748b]">
              {sponsorCount} sponsors · {implementingCount} implementing
            </p>
          </div>

          <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5">
            <p className="text-[12.5px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
              Public on Website
            </p>
            <p className="mt-2 font-heading text-[30px] leading-none font-extrabold text-[#0e6b40]">
              {publicCount}
              <span className="ml-1 text-[16px] font-semibold text-[#94a3b8]">
                / {directory.partners.length}
              </span>
            </p>
            <p className="mt-1.5 text-[13px] text-[#64748b]">Visible in public partner strip</p>
          </div>

          <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5">
            <p className="text-[12.5px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
              Private Partners
            </p>
            <p className="mt-2 font-heading text-[30px] leading-none font-extrabold text-[#28458b]">
              {directory.partners.length - publicCount}
            </p>
            <p className="mt-1.5 text-[13px] text-[#64748b]">Hidden from public site</p>
          </div>
        </div>
      </CollapsibleStatsPanel>

      {/* Role Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#e6eaf0] bg-[#f8fafc] p-1">
          {[
            { key: 'all' as const, label: 'All', count: directory.partners.length },
            { key: 'sponsor' as const, label: 'Sponsors', count: sponsorCount },
            {
              key: 'implementing_partner' as const,
              label: 'Implementing Partners',
              count: implementingCount,
            },
          ].map((tab) => {
            const active = roleFilter === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setRoleFilter(tab.key)}
                className={`bs-tactile inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-[13.5px] font-semibold ${
                  active
                    ? 'bg-white text-[#17243a] shadow-xs ring-1 ring-[#e2e8f0]'
                    : 'text-[#64748b] hover:text-[#17243a]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11.5px] font-bold ${
                    active ? 'bg-[#eff4fb] text-[#28458b]' : 'bg-[#e9eef5] text-[#64748b]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Partners Grid */}
      {directoryLoading && directory.partners.length === 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-[22px] border border-[#e6eaf0] bg-white p-5 space-y-3"
            >
              <div className="relative h-12 w-24 overflow-hidden rounded-xl bg-[#e5e7eb]">
                <span aria-hidden="true" className="bs-shimmer-layer" />
              </div>
              <div className="relative h-4 w-3/4 overflow-hidden rounded-full bg-[#e5e7eb]">
                <span aria-hidden="true" className="bs-shimmer-layer" />
              </div>
              <div className="relative h-3.5 w-1/2 overflow-hidden rounded-full bg-[#edece8]">
                <span aria-hidden="true" className="bs-shimmer-layer" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredPartners.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[22px] border border-dashed border-[#d8e0ec] bg-[#fafbfd] px-6 py-14 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eff4fb] text-[#28458b]">
            <Handshake className="h-6 w-6" />
          </span>
          <h3 className="mt-4 font-heading text-[17px] font-bold text-[#17243a]">
            No matching partners
          </h3>
          <p className="mt-1 max-w-sm text-[14px] text-[#64748b]">
            Adjust your filter or add a sponsor or implementing partner to the directory.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="bs-tactile mt-5 inline-flex items-center gap-2 rounded-full bg-[#28458b] px-5 py-2.5 font-heading text-[14px] font-bold text-white hover:bg-[#17243a]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Partner</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredPartners.map((partner) => (
            <article
              key={partner.id}
              className="flex flex-col overflow-hidden rounded-[22px] border border-[#e6eaf0] bg-white transition-[border-color,box-shadow] duration-200 hover:border-[#cfd8e6] hover:shadow-[0_14px_34px_-16px_rgba(23,36,58,0.16)]"
            >
              <div className="h-1.5 w-full" style={{ backgroundColor: partner.accentColor }} />

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-14 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#e6eaf0] bg-[#fafbfd] p-2">
                    <ShimmerImage
                      src={partner.logoUrl ?? ''}
                      alt={`${partner.name} logo`}
                      fallbackVariant="logo"
                      className="h-full w-full object-contain"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={togglingId === partner.id}
                    onClick={() => {
                      void handleToggleVisibility(partner)
                    }}
                    title={partner.isActive ? 'Set to Private' : 'Set to Public'}
                    className={`bs-tactile inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-bold disabled:opacity-60 ${
                      partner.isActive
                        ? 'border-[#ccebd9] bg-[#ecfdf3] text-[#0e6b40] hover:bg-[#daf7e7]'
                        : 'border-[#e2e8f0] bg-[#f8fafc] text-[#64748b] hover:bg-[#f1f5f9]'
                    }`}
                  >
                    {partner.isActive ? (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>Public</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Private</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-4">
                  <span className="inline-flex items-center rounded-full bg-[#eff4fb] px-2.5 py-0.5 text-[11px] font-bold tracking-[0.04em] text-[#28458b] uppercase">
                    {PARTNER_ROLE_LABELS[partner.roleType]}
                  </span>
                  <h3 className="mt-2 font-heading text-[16.5px] leading-snug font-bold text-[#17243a]">
                    {partner.name}
                  </h3>
                  {partner.tagline && (
                    <p className="mt-1 line-clamp-2 text-[13.5px] leading-relaxed text-[#64748b]">
                      {partner.tagline}
                    </p>
                  )}
                </div>

                <div className="mt-auto flex items-center justify-between border-t border-[#f1f3f6] pt-3.5">
                  {partner.websiteUrl ? (
                    <a
                      href={partner.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#28458b] hover:underline"
                    >
                      <span>Website</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="text-[12.5px] font-medium text-[#94a3b8]">
                      {partner.shortName}
                    </span>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(partner)}
                      aria-label={`Edit ${partner.name}`}
                      className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-full text-[#475569] hover:bg-[#eff4fb] hover:text-[#28458b]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError('')
                        setDeleteTarget(partner)
                      }}
                      aria-label={`Delete ${partner.name}`}
                      className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-full text-[#64748b] hover:bg-[#fef2f2] hover:text-[#cc2222]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Create / Edit Partner Modal */}
      <DirectoryModal
        open={modalOpen}
        kicker="Directory · Partners"
        title={editingPartner ? 'Edit Partner' : 'Add Partner'}
        subtitle="Partner logos, photos, and visibility sync immediately to the public website."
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

          {/* Visibility segmented control */}
          <div>
            <span className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]">
              Visibility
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
                <Eye className="h-3.5 w-3.5" />
                <span>Public</span>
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
                <EyeOff className="h-3.5 w-3.5" />
                <span>Private</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="partner-name"
                className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
              >
                Partner name
              </label>
              <input
                id="partner-name"
                type="text"
                required
                disabled={submitting}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Tullow Ghana Limited"
                className="h-11 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3.5 text-[14px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
              />
            </div>

            <div>
              <label
                htmlFor="partner-short"
                className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
              >
                Short label
              </label>
              <input
                id="partner-short"
                type="text"
                required
                disabled={submitting}
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                placeholder="e.g. Tullow"
                className="h-11 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3.5 text-[14px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
              />
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]">
              Partner role
            </span>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#f3f5f9] p-1">
              {(['sponsor', 'implementing_partner'] as const).map((rt) => (
                <button
                  key={rt}
                  type="button"
                  disabled={submitting}
                  onClick={() => setRoleType(rt)}
                  className={`bs-tactile rounded-lg py-2 text-[13.5px] font-semibold ${
                    roleType === rt
                      ? 'bg-[#28458b] text-white shadow-xs'
                      : 'text-[#475569] hover:text-[#17243a]'
                  }`}
                >
                  {PARTNER_ROLE_LABELS[rt]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="partner-tagline"
                className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
              >
                Tagline <span className="font-normal text-[#94a3b8]">(optional)</span>
              </label>
              <input
                id="partner-tagline"
                type="text"
                maxLength={100}
                disabled={submitting}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="e.g. Lead Jubilee & TEN Operator"
                className="h-11 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3.5 text-[14px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
              />
            </div>

            <div>
              <label
                htmlFor="partner-website"
                className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
              >
                Website URL <span className="font-normal text-[#94a3b8]">(optional)</span>
              </label>
              <input
                id="partner-website"
                type="url"
                disabled={submitting}
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://example.org"
                className="h-11 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3.5 text-[14px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
              />
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[13.5px] font-semibold text-[#17243a]">Brand accent</span>
              <span className="text-[12px] font-medium text-[#64748b]">
                {DIRECTORY_ACCENT_PALETTE.find((c) => c.hex === accentColor)?.label ?? accentColor}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              {DIRECTORY_ACCENT_PALETTE.map((swatch) => {
                const selected = accentColor.toLowerCase() === swatch.hex
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    disabled={submitting}
                    onClick={() => setAccentColor(swatch.hex)}
                    aria-label={`Select ${swatch.label}`}
                    aria-pressed={selected}
                    className={`bs-tactile inline-flex h-9 w-9 items-center justify-center rounded-full text-white ${
                      selected
                        ? 'scale-110 ring-2 ring-[#17243a] ring-offset-2'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  >
                    {selected && <Check className="h-4 w-4 stroke-[2.75]" />}
                  </button>
                )
              })}
            </div>
          </div>

          <DirectoryImageField
            label="Partner logo"
            hint="Shown on public partner strip"
            folder="partners"
            imageUrl={logoUrl}
            variant="logo"
            disabled={submitting}
            onUploaded={(key, url) => {
              setLogoKey(key)
              setLogoUrl(url)
            }}
            onCleared={() => {
              setLogoKey(null)
              setLogoUrl(null)
            }}
          />

          <DirectoryImageField
            label="Partner feature photo"
            hint="Optional card image"
            folder="partners"
            imageUrl={photoUrl}
            variant="cover"
            disabled={submitting}
            onUploaded={(key, url) => {
              setPhotoKey(key)
              setPhotoUrl(url)
            }}
            onCleared={() => {
              setPhotoKey(null)
              setPhotoUrl(null)
            }}
          />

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
                  <span>Saving…</span>
                </>
              ) : (
                <span>{editingPartner ? 'Save changes' : 'Add partner'}</span>
              )}
            </button>
          </div>
        </form>
      </DirectoryModal>

      {/* Delete Confirmation Modal */}
      <DirectoryModal
        open={Boolean(deleteTarget)}
        kicker="Directory · Confirm Removal"
        title="Remove partner?"
        subtitle={
          deleteTarget
            ? `This permanently deletes ${deleteTarget.name} from the partner directory.`
            : undefined
        }
        busy={deleting}
        onClose={() => setDeleteTarget(null)}
      >
        <div className="space-y-4">
          {deleteError && (
            <div
              role="alert"
              className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[13.5px] font-medium text-[#b91c1c]"
            >
              {deleteError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
              className="bs-tactile rounded-full px-4 py-2.5 text-[14px] font-semibold text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#17243a]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              aria-busy={deleting}
              onClick={handleConfirmDelete}
              className="bs-tactile inline-flex items-center gap-2 rounded-full bg-[#cc2222] px-5 py-2.5 font-heading text-[14px] font-bold text-white hover:bg-[#991b1b] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {deleting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Removing…</span>
                </>
              ) : (
                <span>Remove partner</span>
              )}
            </button>
          </div>
        </div>
      </DirectoryModal>
    </div>
  )
}
