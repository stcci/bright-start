import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  Building2,
  GraduationCap,
  Plus,
} from 'lucide-react'
import { SelectDropdown } from '@brightstart/ui'
import { api } from '@/api'
import type { AdminOutletContext } from '@/components/AdminLayout'
import { CollapsibleStatsPanel } from '@/components/CollapsibleStatsPanel'
import { PageHeaderBreadcrumb } from '@/components/PageHeaderBreadcrumb'
import { SchoolCard, SchoolModals } from '@/modules/directory/SchoolComponents'
import type { DirectorySchool } from '@/modules/directory/directoryTypes'

export function DirectorySchoolsPage() {
  const {
    searchQuery,
    statsOpen,
    mediaLibrary,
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
          'Add new partner schools and link them to their district',
          'Choose or replace school cover photos from your Media Library',
          'See how many educators are assigned to each school',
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
            <SchoolCard
              key={school.id}
              school={school}
              onEdit={openEditModal}
              onDelete={(target) => {
                setDeleteError('')
                setDeleteTarget(target)
              }}
            />
          ))}
        </div>
      )}

      <SchoolModals
        modalOpen={modalOpen}
        editingSchool={editingSchool}
        name={name}
        community={community}
        districtId={districtId}
        districtOptions={districtFormOptions}
        coverImageUrl={coverImageUrl}
        mediaLibrary={mediaLibrary}
        submitting={submitting}
        formError={formError}
        onNameChange={setName}
        onCommunityChange={setCommunity}
        onDistrictChange={setDistrictId}
        onCoverSelected={(key, url) => {
          setCoverImageKey(key)
          setCoverImageUrl(url)
        }}
        onCoverCleared={() => {
          setCoverImageKey(null)
          setCoverImageUrl(null)
        }}
        onSubmit={handleSubmit}
        onCloseModal={() => setModalOpen(false)}
        deleteTarget={deleteTarget}
        deleting={deleting}
        deleteError={deleteError}
        onConfirmDelete={handleConfirmDelete}
        onCloseDelete={() => setDeleteTarget(null)}
      />
    </div>
  )
}
