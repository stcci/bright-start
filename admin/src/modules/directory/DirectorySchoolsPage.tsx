import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  Building2,
  GraduationCap,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react'
import { SelectDropdown, ShimmerImage } from '@brightstart/ui'
import { api } from '@/api'
import type { AdminOutletContext } from '@/components/AdminLayout'
import { CollapsibleStatsPanel } from '@/components/CollapsibleStatsPanel'
import { PageHeaderBreadcrumb } from '@/components/PageHeaderBreadcrumb'
import { DirectoryImageField, DirectoryModal } from '@/modules/directory/DirectoryModal'
import type { DirectorySchool } from '@/modules/directory/directoryTypes'

export function DirectorySchoolsPage() {
  const {
    searchQuery,
    statsOpen,
    directory,
    directoryLoading,
    applyDirectorySnapshot,
    registerDirectoryAction,
  } = useOutletContext<AdminOutletContext>()

  const [districtFilter, setDistrictFilter] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingSchool, setEditingSchool] = useState<DirectorySchool | null>(null)
  const [name, setName] = useState('')
  const [community, setCommunity] = useState('')
  const [districtId, setDistrictId] = useState('')
  const [coverImageKey, setCoverImageKey] = useState<string | null>(null)
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<DirectorySchool | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const openCreateModal = useCallback(() => {
    setEditingSchool(null)
    setName('')
    setCommunity('')
    setDistrictId(
      districtFilter !== 'all' ? districtFilter : (directory.districts[0]?.id ?? ''),
    )
    setCoverImageKey(null)
    setCoverImageUrl(null)
    setFormError('')
    setModalOpen(true)
  }, [districtFilter, directory.districts])

  useEffect(() => {
    registerDirectoryAction(openCreateModal)
    return () => registerDirectoryAction(null)
  }, [registerDirectoryAction, openCreateModal])

  function openEditModal(school: DirectorySchool) {
    setEditingSchool(school)
    setName(school.name)
    setCommunity(school.community)
    setDistrictId(school.districtId)
    setCoverImageKey(school.coverImageKey)
    setCoverImageUrl(school.coverImageUrl)
    setFormError('')
    setModalOpen(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim() || !community.trim() || !districtId) {
      setFormError('School name, community, and district are required.')
      return
    }
    setFormError('')
    setSubmitting(true)
    try {
      const snapshot = editingSchool
        ? await api.updateSchool(editingSchool.id, {
            name: name.trim(),
            community: community.trim(),
            districtId,
            coverImageKey,
          })
        : await api.createSchool({
            name: name.trim(),
            community: community.trim(),
            districtId,
            coverImageKey,
          })
      applyDirectorySnapshot(snapshot)
      setModalOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save school.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return
    setDeleteError('')
    setDeleting(true)
    try {
      const snapshot = await api.deleteSchool(deleteTarget.id)
      applyDirectorySnapshot(snapshot)
      setDeleteTarget(null)
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Unable to delete school.')
    } finally {
      setDeleting(false)
    }
  }

  const districtFilterOptions = useMemo(
    () => [
      { value: 'all', label: `All Districts (${directory.districts.length})` },
      ...directory.districts.map((d) => ({
        value: d.id,
        label: d.shortName,
        hint: `${d.schoolCount} ${d.schoolCount === 1 ? 'school' : 'schools'}`,
        dotColor: d.accentColor,
      })),
    ],
    [directory.districts],
  )

  const districtFormOptions = useMemo(
    () =>
      directory.districts.map((d) => ({
        value: d.id,
        label: d.name,
        hint: d.shortName,
        dotColor: d.accentColor,
      })),
    [directory.districts],
  )

  const filteredSchools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return directory.schools.filter((school) => {
      if (districtFilter !== 'all' && school.districtId !== districtFilter) return false
      if (!q) return true
      return `${school.name} ${school.community} ${school.districtName} ${school.districtShortName}`
        .toLowerCase()
        .includes(q)
    })
  }, [directory.schools, districtFilter, searchQuery])

  const totalEducators = useMemo(
    () => directory.schools.reduce((sum, s) => sum + s.userCount, 0),
    [directory.schools],
  )
  const schoolsWithPhotos = useMemo(
    () => directory.schools.filter((s) => Boolean(s.coverImageUrl)).length,
    [directory.schools],
  )

  return (
    <div className="bs-page-enter space-y-5">
      <PageHeaderBreadcrumb
        moduleLabel="Directory module"
        pageLabel="Schools"
        infoTitle="Partner Schools Directory"
        infoSummary="Manage beneficiary public basic schools across Ghana's Western Region, their coastal district assignments, and cover photos shown on the public website."
        capabilities={[
          'Add new partner schools and link them to their district assembly',
          'Upload or replace school cover photos directly in object storage',
          'View assigned educators per school across the BrightStart program',
        ]}
      />

      <CollapsibleStatsPanel open={statsOpen}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5">
            <p className="text-[12.5px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
              Partner Schools
            </p>
            <p className="mt-2 font-heading text-[30px] leading-none font-extrabold text-[#17243a]">
              {directory.schools.length}
            </p>
            <p className="mt-1.5 text-[13px] text-[#64748b]">
              Across {directory.districts.length} Western Region districts
            </p>
          </div>

          <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5">
            <p className="text-[12.5px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
              Cover Photography
            </p>
            <p className="mt-2 font-heading text-[30px] leading-none font-extrabold text-[#0e6b40]">
              {schoolsWithPhotos}
              <span className="ml-1 text-[16px] font-semibold text-[#94a3b8]">
                / {directory.schools.length}
              </span>
            </p>
            <p className="mt-1.5 text-[13px] text-[#64748b]">Schools with active cover images</p>
          </div>

          <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5">
            <p className="text-[12.5px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
              School-Assigned Staff
            </p>
            <p className="mt-2 font-heading text-[30px] leading-none font-extrabold text-[#28458b]">
              {totalEducators}
            </p>
            <p className="mt-1.5 text-[13px] text-[#64748b]">Headteachers &amp; teachers linked</p>
          </div>
        </div>
      </CollapsibleStatsPanel>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#e6eaf0] bg-[#f8fafc] px-3.5 py-1.5 text-[13.5px] font-semibold text-[#475569]">
          <GraduationCap className="h-4 w-4 text-[#28458b]" />
          <span>
            Showing <strong className="text-[#17243a]">{filteredSchools.length}</strong> of{' '}
            {directory.schools.length} schools
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="w-[230px]">
            <SelectDropdown
              ariaLabel="Filter schools by district"
              value={districtFilter}
              onChange={setDistrictFilter}
              options={districtFilterOptions}
              size="md"
              pill
            />
          </div>
        </div>
      </div>

      {/* Schools Grid */}
      {directoryLoading && directory.schools.length === 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-[22px] border border-[#e6eaf0] bg-white"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#e5e7eb]">
                <span aria-hidden="true" className="bs-shimmer-layer" />
              </div>
              <div className="space-y-2.5 p-4">
                <div className="relative h-4 w-3/4 overflow-hidden rounded-full bg-[#e5e7eb]">
                  <span aria-hidden="true" className="bs-shimmer-layer" />
                </div>
                <div className="relative h-3.5 w-1/2 overflow-hidden rounded-full bg-[#edece8]">
                  <span aria-hidden="true" className="bs-shimmer-layer" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredSchools.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[22px] border border-dashed border-[#d8e0ec] bg-[#fafbfd] px-6 py-14 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eff4fb] text-[#28458b]">
            <Building2 className="h-6 w-6" />
          </span>
          <h3 className="mt-4 font-heading text-[17px] font-bold text-[#17243a]">
            No matching schools
          </h3>
          <p className="mt-1 max-w-sm text-[14px] text-[#64748b]">
            Adjust your search or district filter, or add a new partner school to the directory.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="bs-tactile mt-5 inline-flex items-center gap-2 rounded-full bg-[#28458b] px-5 py-2.5 font-heading text-[14px] font-bold text-white hover:bg-[#17243a]"
          >
            <Plus className="h-4 w-4" />
            <span>Add School</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredSchools.map((school) => (
            <article
              key={school.id}
              className="group flex flex-col overflow-hidden rounded-[22px] border border-[#e6eaf0] bg-white transition-[border-color,box-shadow] duration-200 hover:border-[#cfd8e6] hover:shadow-[0_14px_34px_-16px_rgba(23,36,58,0.16)]"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#f1f5f9]">
                <ShimmerImage
                  src={school.coverImageUrl ?? ''}
                  alt={school.name}
                  fallbackVariant="cover"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11.5px] font-bold text-[#17243a] shadow-xs backdrop-blur-xs">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: school.districtAccentColor }}
                  />
                  <span>{school.districtShortName}</span>
                </span>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <h3 className="font-heading text-[15.5px] leading-snug font-bold text-[#17243a]">
                  {school.name}
                </h3>

                <div className="mt-1.5 flex items-center gap-1.5 text-[13px] font-medium text-[#64748b]">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#94a3b8]" />
                  <span className="truncate">{school.community}</span>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#f1f3f6] pt-3">
                  <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#64748b]">
                    <Users className="h-3.5 w-3.5 text-[#94a3b8]" />
                    <span>
                      {school.userCount} {school.userCount === 1 ? 'educator' : 'educators'}
                    </span>
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(school)}
                      aria-label={`Edit ${school.name}`}
                      className="bs-tactile inline-flex h-8 w-8 items-center justify-center rounded-full text-[#475569] hover:bg-[#eff4fb] hover:text-[#28458b]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError('')
                        setDeleteTarget(school)
                      }}
                      aria-label={`Delete ${school.name}`}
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

      {/* Create / Edit School Modal */}
      <DirectoryModal
        open={modalOpen}
        kicker="Directory · Schools"
        title={editingSchool ? 'Edit Partner School' : 'Add Partner School'}
        subtitle="Changes sync directly to the public website school map and gallery selectors."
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
              htmlFor="school-name"
              className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
            >
              School name
            </label>
            <input
              id="school-name"
              type="text"
              required
              disabled={submitting}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Axim Methodist Basic School"
              className="h-11 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3.5 text-[14px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="school-community"
                className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
              >
                Community / town
              </label>
              <input
                id="school-community"
                type="text"
                required
                disabled={submitting}
                value={community}
                onChange={(e) => setCommunity(e.target.value)}
                placeholder="e.g. Axim"
                className="h-11 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3.5 text-[14px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
              />
            </div>

            <div>
              <label
                htmlFor="school-district"
                className="mb-1.5 block text-[13.5px] font-semibold text-[#17243a]"
              >
                District
              </label>
              <SelectDropdown
                id="school-district"
                ariaLabel="Select district"
                value={districtId}
                onChange={setDistrictId}
                options={districtFormOptions}
                placeholder="Select district"
                disabled={submitting}
                size="lg"
              />
            </div>
          </div>

          <DirectoryImageField
            label="School cover photo"
            hint="Displayed on public map & cards"
            folder="schools"
            imageUrl={coverImageUrl}
            variant="cover"
            disabled={submitting}
            onUploaded={(key, url) => {
              setCoverImageKey(key)
              setCoverImageUrl(url)
            }}
            onCleared={() => {
              setCoverImageKey(null)
              setCoverImageUrl(null)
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
                <span>{editingSchool ? 'Save changes' : 'Add school'}</span>
              )}
            </button>
          </div>
        </form>
      </DirectoryModal>

      {/* Delete Confirmation Modal */}
      <DirectoryModal
        open={Boolean(deleteTarget)}
        kicker="Directory · Confirm Removal"
        title="Remove partner school?"
        subtitle={
          deleteTarget
            ? `This removes ${deleteTarget.name} (${deleteTarget.districtShortName}) from the directory.`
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
                <span>Remove school</span>
              )}
            </button>
          </div>
        </div>
      </DirectoryModal>
    </div>
  )
}
