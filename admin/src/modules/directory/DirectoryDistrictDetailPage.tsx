import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Building2,
  GraduationCap,
  MapPin,
  Plus,
  Users,
} from 'lucide-react'
import { ShimmerImage } from '@brightstart/ui'
import { api } from '@/api'
import type { AdminOutletContext } from '@/components/AdminLayout'
import { CollapsibleStatsPanel } from '@/components/CollapsibleStatsPanel'
import { PageHeaderBreadcrumb } from '@/components/PageHeaderBreadcrumb'
import { SchoolCard, SchoolModals } from '@/modules/directory/SchoolComponents'
import type { DirectorySchool } from '@/modules/directory/directoryTypes'

export function DirectoryDistrictDetailPage() {
  const { districtId } = useParams<{ districtId: string }>()
  const {
    searchQuery,
    statsOpen,
    mediaLibrary,
    directory,
    directoryLoading,
    applyDirectorySnapshot,
    registerDirectoryAction,
  } = useOutletContext<AdminOutletContext>()

  const district = useMemo(
    () =>
      directory.districts.find(
        (d) => d.id === districtId || d.slug === districtId,
      ) ?? null,
    [directory.districts, districtId],
  )

  const [modalOpen, setModalOpen] = useState(false)
  const [editingSchool, setEditingSchool] = useState<DirectorySchool | null>(null)
  const [name, setName] = useState('')
  const [community, setCommunity] = useState('')
  const [selectedDistrictId, setSelectedDistrictId] = useState('')
  const [coverImageKey, setCoverImageKey] = useState<string | null>(null)
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<DirectorySchool | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const openCreateModal = useCallback(() => {
    if (!district) return
    setEditingSchool(null)
    setName('')
    setCommunity('')
    setSelectedDistrictId(district.id)
    setCoverImageKey(null)
    setCoverImageUrl(null)
    setFormError('')
    setModalOpen(true)
  }, [district])

  useEffect(() => {
    registerDirectoryAction(openCreateModal)
    return () => registerDirectoryAction(null)
  }, [registerDirectoryAction, openCreateModal])

  function openEditModal(school: DirectorySchool) {
    setEditingSchool(school)
    setName(school.name)
    setCommunity(school.community)
    setSelectedDistrictId(school.districtId)
    setCoverImageKey(school.coverImageKey)
    setCoverImageUrl(school.coverImageUrl)
    setFormError('')
    setModalOpen(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim() || !community.trim() || !selectedDistrictId) {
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
            districtId: selectedDistrictId,
            coverImageKey,
          })
        : await api.createSchool({
            name: name.trim(),
            community: community.trim(),
            districtId: selectedDistrictId,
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

  const districtSchools = useMemo(() => {
    if (!district) return []
    return directory.schools.filter((s) => s.districtId === district.id)
  }, [directory.schools, district])

  const filteredSchools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return districtSchools
    return districtSchools.filter((s) =>
      `${s.name} ${s.community}`.toLowerCase().includes(q),
    )
  }, [districtSchools, searchQuery])

  const schoolUsersCount = useMemo(
    () => districtSchools.reduce((sum, s) => sum + s.userCount, 0),
    [districtSchools],
  )
  const schoolsWithPhotos = useMemo(
    () => districtSchools.filter((s) => Boolean(s.coverImageUrl)).length,
    [districtSchools],
  )

  if (directoryLoading && directory.districts.length === 0) {
    return (
      <div className="bs-page-enter space-y-5">
        <div className="h-6 w-48 rounded-full bg-[#e5e7eb]" />
        <div className="h-32 rounded-[22px] border border-[#e6eaf0] bg-white p-6" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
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
      </div>
    )
  }

  if (!district) {
    return (
      <div className="bs-page-enter flex flex-col items-center justify-center rounded-[22px] border border-dashed border-[#d8e0ec] bg-[#fafbfd] px-6 py-16 text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eff4fb] text-[#28458b]">
          <MapPin className="h-6 w-6" />
        </span>
        <h1 className="mt-4 font-heading text-[18px] font-bold text-[#17243a]">
          District not found
        </h1>
        <p className="mt-1 max-w-sm text-[14px] text-[#64748b]">
          This district may have been removed or the link is no longer valid.
        </p>
        <Link
          to="/directory/districts"
          className="bs-tactile mt-5 inline-flex items-center gap-2 rounded-full bg-[#28458b] px-5 py-2.5 font-heading text-[14px] font-bold text-white hover:bg-[#17243a]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Districts</span>
        </Link>
      </div>
    )
  }

  return (
    <div className="bs-page-enter space-y-5">
      <PageHeaderBreadcrumb
        moduleLabel="Districts"
        pageLabel={district.shortName}
        infoTitle={district.name}
        infoSummary="Inspect and manage all beneficiary partner schools assigned to this Western Region district."
        capabilities={[
          'View every partner school and community inside this district',
          'Add new partner schools directly into this district',
          'Edit school names, communities, and cover photos',
        ]}
        trailing={
          <Link
            to="/directory/districts"
            className="bs-tactile inline-flex items-center gap-1.5 rounded-full border border-[#dce3ee] bg-white px-3.5 py-1.5 text-[13px] font-semibold text-[#334155] hover:border-[#28458b] hover:text-[#28458b]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All Districts</span>
          </Link>
        }
      />

      {/* District Overview Card */}
      <section className="bs-card-3d rounded-[22px] p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div className="bs-card-3d-well flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white p-2">
              <ShimmerImage
                src={district.logoUrl ?? ''}
                alt={`${district.shortName} emblem`}
                fallbackVariant="logo"
                className="h-full w-full object-contain"
              />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold tracking-[0.04em] text-[#475569] uppercase ring-1 ring-[#e2e8f0]">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: district.accentColor }}
                  />
                  <span>{district.shortName}</span>
                </span>
                <span className="text-[12px] font-semibold text-[#64748b]">
                  Western Region
                </span>
              </div>

              <h1 className="mt-1.5 font-heading text-[20px] leading-snug font-extrabold text-[#17243a] sm:text-[22px]">
                {district.name}
              </h1>

              <div className="mt-2 flex flex-wrap items-center gap-4 text-[13px] font-semibold text-[#475569]">
                <span className="inline-flex items-center gap-1.5">
                  <GraduationCap className="h-4 w-4 text-[#28458b]" />
                  <span>
                    {districtSchools.length}{' '}
                    {districtSchools.length === 1 ? 'partner school' : 'partner schools'}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-[#0e6b40]" />
                  <span>
                    {district.userCount}{' '}
                    {district.userCount === 1 ? 'district-linked user' : 'district-linked users'}
                  </span>
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="bs-tactile inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-[#28458b] px-4 py-2.5 font-heading text-[13.5px] font-bold text-white shadow-[0_10px_22px_-8px_rgba(40,69,139,0.5)] hover:bg-[#17243a] sm:self-center"
          >
            <Plus className="h-4 w-4" />
            <span>Add School to {district.shortName}</span>
          </button>
        </div>
      </section>

      <CollapsibleStatsPanel open={statsOpen}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5">
            <p className="text-[12.5px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
              Schools in {district.shortName}
            </p>
            <p className="mt-2 font-heading text-[30px] leading-none font-extrabold text-[#17243a]">
              {districtSchools.length}
            </p>
            <p className="mt-1.5 text-[13px] text-[#64748b]">Partner basic &amp; JHS schools</p>
          </div>

          <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5">
            <p className="text-[12.5px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
              Cover Photography
            </p>
            <p className="mt-2 font-heading text-[30px] leading-none font-extrabold text-[#0e6b40]">
              {schoolsWithPhotos}
              <span className="ml-1 text-[16px] font-semibold text-[#94a3b8]">
                / {districtSchools.length}
              </span>
            </p>
            <p className="mt-1.5 text-[13px] text-[#64748b]">Schools with active cover photos</p>
          </div>

          <div className="rounded-[22px] border border-[#e6eaf0] bg-white p-5">
            <p className="text-[12.5px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
              School-Assigned Staff
            </p>
            <p className="mt-2 font-heading text-[30px] leading-none font-extrabold text-[#28458b]">
              {schoolUsersCount}
            </p>
            <p className="mt-1.5 text-[13px] text-[#64748b]">Headteachers &amp; teachers linked</p>
          </div>
        </div>
      </CollapsibleStatsPanel>

      {/* Section Count Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#e6eaf0] bg-[#f8fafc] px-3.5 py-1.5 text-[13.5px] font-semibold text-[#475569]">
          <Building2 className="h-4 w-4 text-[#28458b]" />
          <span>
            Showing <strong className="text-[#17243a]">{filteredSchools.length}</strong> of{' '}
            {districtSchools.length}{' '}
            {districtSchools.length === 1 ? 'school' : 'schools'} in {district.shortName}
          </span>
        </div>
      </div>

      {/* Schools Grid */}
      {filteredSchools.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[22px] border border-dashed border-[#d8e0ec] bg-[#fafbfd] px-6 py-14 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eff4fb] text-[#28458b]">
            <Building2 className="h-6 w-6" />
          </span>
          <h2 className="mt-4 font-heading text-[17px] font-bold text-[#17243a]">
            {searchQuery.trim()
              ? 'No matching schools in this district'
              : `No schools assigned to ${district.shortName} yet`}
          </h2>
          <p className="mt-1 max-w-sm text-[14px] text-[#64748b]">
            {searchQuery.trim()
              ? 'Try clearing your search query or add a new partner school.'
              : 'Add a beneficiary partner school to link it to this district.'}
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
        districtId={selectedDistrictId}
        districtOptions={districtFormOptions}
        lockDistrict={!editingSchool}
        coverImageUrl={coverImageUrl}
        mediaLibrary={mediaLibrary}
        submitting={submitting}
        formError={formError}
        onNameChange={setName}
        onCommunityChange={setCommunity}
        onDistrictChange={setSelectedDistrictId}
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
