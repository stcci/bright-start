import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  GraduationCap,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react'
import { ConfirmationModal, ShimmerImage } from '@brightstart/ui'
import { api } from '@/api'
import type { AdminOutletContext } from '@/components/AdminLayout'
import { CollapsibleStatsPanel } from '@/components/CollapsibleStatsPanel'
import { PageHeaderBreadcrumb } from '@/components/PageHeaderBreadcrumb'
import { DirectoryImageField, DirectoryModal } from '@/modules/directory/DirectoryModal'
import {
  DIRECTORY_ACCENT_PALETTE,
  type DirectoryDistrict,
} from '@/modules/directory/directoryTypes'

export function DirectoryDistrictsPage() {
  const {
    searchQuery,
    statsOpen,
    mediaLibrary,
    directory,
    directoryLoading,
    applyDirectorySnapshot,
    registerDirectoryAction,
  } = useOutletContext<AdminOutletContext>()

  const [modalOpen, setModalOpen] = useState(false)
  const [editingDistrict, setEditingDistrict] = useState<DirectoryDistrict | null>(null)
  const [name, setName] = useState('')
  const [shortName, setShortName] = useState('')
  const [accentColor, setAccentColor] = useState('#28458b')
  const [logoKey, setLogoKey] = useState<string | null>(null)
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<DirectoryDistrict | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const openCreateModal = useCallback(() => {
    setEditingDistrict(null)
    setName('')
    setShortName('')
    setAccentColor('#28458b')
    setLogoKey(null)
    setLogoUrl(null)
    setFormError('')
    setModalOpen(true)
  }, [])

  useEffect(() => {
    registerDirectoryAction(openCreateModal)
    return () => registerDirectoryAction(null)
  }, [registerDirectoryAction, openCreateModal])

  function openEditModal(district: DirectoryDistrict) {
    setEditingDistrict(district)
    setName(district.name)
    setShortName(district.shortName)
    setAccentColor(district.accentColor)
    setLogoKey(district.logoKey)
    setLogoUrl(district.logoUrl)
    setFormError('')
    setModalOpen(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim() || !shortName.trim()) {
      setFormError('District name and short name are required.')
      return
    }
    setFormError('')
    setSubmitting(true)
    try {
      const snapshot = editingDistrict
        ? await api.updateDistrict(editingDistrict.id, {
            name: name.trim(),
            shortName: shortName.trim(),
            accentColor,
            logoKey,
          })
        : await api.createDistrict({
            name: name.trim(),
            shortName: shortName.trim(),
            accentColor,
            logoKey,
          })
      applyDirectorySnapshot(snapshot)
      setModalOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save district.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return
    setDeleteError('')
    setDeleting(true)
    try {
      const snapshot = await api.deleteDistrict(deleteTarget.id)
      applyDirectorySnapshot(snapshot)
      setDeleteTarget(null)
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Unable to remove district.')
    } finally {
      setDeleting(false)
    }
  }

  const schoolsByDistrict = useMemo(() => {
    const map = new Map<string, string[]>()
    for (const s of directory.schools) {
      const list = map.get(s.districtId) ?? []
      list.push(s.name)
      map.set(s.districtId, list)
    }
    return map
  }, [directory.schools])

  const filteredDistricts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return directory.districts
    return directory.districts.filter((d) =>
      `${d.name} ${d.shortName} ${d.slug}`.toLowerCase().includes(q),
    )
  }, [directory.districts, searchQuery])

  const districtsWithEmblems = useMemo(
    () => directory.districts.filter((d) => Boolean(d.logoUrl)).length,
    [directory.districts],
  )
  const totalDistrictUsers = useMemo(
    () => directory.districts.reduce((sum, d) => sum + d.userCount, 0),
    [directory.districts],
  )

  return (
    <div className="bs-page-enter space-y-5">
      <PageHeaderBreadcrumb
        moduleLabel="Directory module"
        pageLabel="Districts"
        infoTitle="Coastal Western Region Districts"
        infoSummary="Manage the district assemblies participating in BrightStart, their emblems, accent colors, and linked beneficiary schools."
        capabilities={[
          'Keep district names, short labels, and colors up to date',
          'Choose or upload district emblems shown on the public website',
          'See how many schools and staff belong to each district',
        ]}
      />

      <CollapsibleStatsPanel open={statsOpen}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5">
            <p className="text-[12.5px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
              Active Districts
            </p>
            <p className="mt-2 font-heading text-[30px] leading-none font-extrabold text-[#17243a]">
              {directory.districts.length}
            </p>
            <p className="mt-1.5 text-[13px] text-[#64748b]">Western Region coastal assemblies</p>
          </div>

          <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5">
            <p className="text-[12.5px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
              Assembly Emblems
            </p>
            <p className="mt-2 font-heading text-[30px] leading-none font-extrabold text-[#0e6b40]">
              {districtsWithEmblems}
              <span className="ml-1 text-[16px] font-semibold text-[#94a3b8]">
                / {directory.districts.length}
              </span>
            </p>
            <p className="mt-1.5 text-[13px] text-[#64748b]">Districts with uploaded emblems</p>
          </div>

          <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5">
            <p className="text-[12.5px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
              District-Linked Users
            </p>
            <p className="mt-2 font-heading text-[30px] leading-none font-extrabold text-[#28458b]">
              {totalDistrictUsers}
            </p>
            <p className="mt-1.5 text-[13px] text-[#64748b]">
              Directors, SISOs, coordinators &amp; school staff
            </p>
          </div>
        </div>
      </CollapsibleStatsPanel>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#e6eaf0] bg-[#f8fafc] px-3.5 py-1.5 text-[13.5px] font-semibold text-[#475569]">
          <MapPin className="h-4 w-4 text-[#28458b]" />
          <span>
            Showing <strong className="text-[#17243a]">{filteredDistricts.length}</strong> of{' '}
            {directory.districts.length} districts
          </span>
        </div>
      </div>

      {directoryLoading && directory.districts.length === 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-[22px] border border-[#e6eaf0] bg-white p-5 space-y-3"
            >
              <div className="relative h-12 w-12 overflow-hidden rounded-xl bg-[#e5e7eb]">
                <span aria-hidden="true" className="bs-shimmer-layer" />
              </div>
              <div className="relative h-4 w-2/3 overflow-hidden rounded-full bg-[#e5e7eb]">
                <span aria-hidden="true" className="bs-shimmer-layer" />
              </div>
              <div className="relative h-3.5 w-1/2 overflow-hidden rounded-full bg-[#edece8]">
                <span aria-hidden="true" className="bs-shimmer-layer" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredDistricts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[22px] border border-dashed border-[#d8e0ec] bg-[#fafbfd] px-6 py-14 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eff4fb] text-[#28458b]">
            <MapPin className="h-6 w-6" />
          </span>
          <h3 className="mt-4 font-heading text-[17px] font-bold text-[#17243a]">
            No matching districts
          </h3>
          <p className="mt-1 max-w-sm text-[14px] text-[#64748b]">
            Try clearing your search query or add a new coastal district assembly.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="bs-tactile mt-5 inline-flex items-center gap-2 rounded-full bg-[#28458b] px-5 py-2.5 font-heading text-[14px] font-bold text-white hover:bg-[#17243a]"
          >
            <Plus className="h-4 w-4" />
            <span>Add District</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredDistricts.map((district) => {
            const linkedSchools = schoolsByDistrict.get(district.id) ?? []
            return (
              <article
                key={district.id}
                className="group relative flex flex-col overflow-hidden rounded-[22px] border border-[#e6eaf0] bg-white transition-[transform,border-color,box-shadow] duration-[var(--bs-duration-fast)] ease-[var(--bs-ease-out)] hover:-translate-y-0.5 hover:border-[#b9c8df] hover:shadow-[0_14px_34px_-16px_rgba(23,36,58,0.2)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <Link
                  to={`/directory/districts/${district.id}`}
                  aria-label={`Open ${district.name} details and schools`}
                  className="absolute inset-0 z-0 rounded-[22px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#28458b]"
                />
                <div className="h-1.5 w-full" style={{ backgroundColor: district.accentColor }} />

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-[#e6eaf0] bg-[#fafbfd] p-1.5">
                        <ShimmerImage
                          src={district.logoUrl ?? ''}
                          alt={`${district.shortName} emblem`}
                          fallbackVariant="logo"
                          className="h-full w-full object-contain"
                        />
                      </div>

                      <div className="min-w-0">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f8fafc] px-2.5 py-0.5 text-[11px] font-bold tracking-[0.04em] text-[#475569] uppercase ring-1 ring-[#e2e8f0]">
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: district.accentColor }}
                          />
                          {district.shortName}
                        </span>
                        <h3 className="mt-1.5 font-heading text-[16px] leading-snug font-bold text-[#17243a] transition-colors group-hover:text-[#28458b]">
                          {district.name}
                        </h3>
                      </div>
                    </div>

                    <div className="relative z-10 flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(district)}
                        aria-label={`Edit ${district.name}`}
                        className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-full text-[#475569] hover:bg-[#eff4fb] hover:text-[#28458b]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError('')
                          setDeleteTarget(district)
                        }}
                        aria-label={`Delete ${district.name}`}
                        className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-full text-[#64748b] hover:bg-[#fef2f2] hover:text-[#cc2222]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {linkedSchools.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {linkedSchools.slice(0, 3).map((schoolName) => (
                        <span
                          key={schoolName}
                          className="rounded-lg bg-[#f8fafc] px-2.5 py-1 text-[12px] font-medium text-[#475569] ring-1 ring-[#e6eaf0]"
                        >
                          {schoolName}
                        </span>
                      ))}
                      {linkedSchools.length > 3 && (
                        <span className="rounded-lg bg-[#eff4fb] px-2.5 py-1 text-[12px] font-semibold text-[#28458b]">
                          +{linkedSchools.length - 3} more
                        </span>
                      )}
                    </div>
                  )}

                  <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#f1f3f6] pt-3.5 text-[12.5px] font-semibold text-[#64748b]">
                    <div className="flex items-center gap-4">
                      <span className="inline-flex items-center gap-1.5">
                        <GraduationCap className="h-3.5 w-3.5 text-[#28458b]" />
                        {district.schoolCount} {district.schoolCount === 1 ? 'school' : 'schools'}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-[#0e6b40]" />
                        {district.userCount} {district.userCount === 1 ? 'user' : 'users'}
                      </span>
                    </div>

                    <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#28458b]">
                      <span>Details</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-[var(--bs-duration-fast)] group-hover:translate-x-0.5 motion-reduce:transition-none" />
                    </span>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Create / Edit District Modal */}
      <DirectoryModal
        open={modalOpen}
        kicker="Directory · Districts"
        title={editingDistrict ? 'Edit District' : 'Add District'}
        subtitle="Districts organize partner schools, staff accounts, and the map on the public website."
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
              htmlFor="district-name"
              className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
            >
              Official assembly name
            </label>
            <input
              id="district-name"
              type="text"
              required
              disabled={submitting}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ahanta West Municipal Assembly"
              className="h-11 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3.5 text-[14px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
            />
          </div>

          <div>
            <label
              htmlFor="district-short-name"
              className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
            >
              Short label
            </label>
            <input
              id="district-short-name"
              type="text"
              required
              disabled={submitting}
              value={shortName}
              onChange={(e) => setShortName(e.target.value)}
              placeholder="e.g. Ahanta West"
              className="h-11 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3.5 text-[14px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[13.5px] font-semibold text-[#17243a]">Accent color</span>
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
            label="District assembly emblem"
            hint="Library or PNG/WebP seal"
            mediaLibrary={mediaLibrary}
            allowDirectUpload
            folder="districts"
            imageUrl={logoUrl}
            variant="logo"
            disabled={submitting}
            onSelected={(key, url) => {
              setLogoKey(key)
              setLogoUrl(url)
            }}
            onCleared={() => {
              setLogoKey(null)
              setLogoUrl(null)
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
                <span>{editingDistrict ? 'Save changes' : 'Add district'}</span>
              )}
            </button>
          </div>
        </form>
      </DirectoryModal>

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        open={Boolean(deleteTarget)}
        variant="danger"
        icon={Trash2}
        title="Remove district?"
        description={
          deleteTarget
            ? `Remove ${deleteTarget.name}? Districts with linked schools or users cannot be removed until reassigned.`
            : undefined
        }
        confirmLabel={deleting ? 'Removing…' : 'Remove district'}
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
