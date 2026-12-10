import { useState, type FormEvent } from 'react'
import {
  Archive,
  ArchiveRestore,
  Building2,
  Calendar,
  Check,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  MapPin,
  Settings,
  Tag,
  Trash2,
} from 'lucide-react'
import {
  ConfirmationModal,
  SelectDropdown,
  ShimmerImage,
  SplitTabOverlay,
  type SplitTabItem,
} from '@brightstart/ui'
import {
  getDistrictForSchool,
  PARTNER_SCHOOL_GROUPS,
  type CategoryRecord,
  type LinkedCategoryItem,
  type MediaVisibility,
} from '@/modules/gallery/galleryCategoriesData'

interface MediaDetailOverlayProps {
  item: LinkedCategoryItem | null
  currentCategory: CategoryRecord | null
  assignedCategories?: CategoryRecord[]
  galleryCategories: CategoryRecord[]
  onClose: () => void
  onSave: (
    id: string,
    patch: Partial<LinkedCategoryItem>,
    nextCategoryId: string | null,
    nextCategoryIds?: string[],
  ) => void
  onArchive: (id: string) => void
  onRestore?: (id: string) => void
  onPermanentDelete?: (id: string) => void
}

type MediaDetailTab = 'preview' | 'edit'

export function MediaDetailOverlay({
  item,
  currentCategory,
  assignedCategories,
  galleryCategories,
  onClose,
  onSave,
  onArchive,
  onRestore,
  onPermanentDelete,
}: MediaDetailOverlayProps) {
  if (!item) return null
  return (
    <MediaDetailContent
      key={item.id}
      item={item}
      currentCategory={currentCategory}
      assignedCategories={assignedCategories}
      galleryCategories={galleryCategories}
      onClose={onClose}
      onSave={onSave}
      onArchive={onArchive}
      onRestore={onRestore}
      onPermanentDelete={onPermanentDelete}
    />
  )
}

function MediaDetailContent({
  item,
  currentCategory,
  assignedCategories = [],
  galleryCategories,
  onClose,
  onSave,
  onArchive,
  onRestore,
  onPermanentDelete,
}: {
  item: LinkedCategoryItem
  currentCategory: CategoryRecord | null
  assignedCategories?: CategoryRecord[]
  galleryCategories: CategoryRecord[]
  onClose: () => void
  onSave: (
    id: string,
    patch: Partial<LinkedCategoryItem>,
    nextCategoryId: string | null,
    nextCategoryIds?: string[],
  ) => void
  onArchive: (id: string) => void
  onRestore?: (id: string) => void
  onPermanentDelete?: (id: string) => void
}) {
  const [activeTab, setActiveTab] = useState<MediaDetailTab>('preview')
  const [titleInput, setTitleInput] = useState(item.hasTitle !== false ? item.title : '')
  const [schoolInput, setSchoolInput] = useState(item.schoolName ?? '')

  // Multi-category selection
  const initialCategoryIds = () => {
    if (item.categoryIds && item.categoryIds.length > 0) return item.categoryIds
    if (assignedCategories && assignedCategories.length > 0) return assignedCategories.map((c) => c.id)
    return currentCategory ? [currentCategory.id] : []
  }
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(initialCategoryIds)
  const [primaryCatId, setPrimaryCatId] = useState<string | null>(() => {
    if (item.primaryCategoryId) return item.primaryCategoryId
    if (currentCategory) return currentCategory.id
    const ids = initialCategoryIds()
    return ids[0] ?? null
  })

  const [dateInput, setDateInput] = useState(item.date)
  const [summaryInput, setSummaryInput] = useState(item.summary)
  const [visibilityInput, setVisibilityInput] = useState<MediaVisibility>(
    item.visibility === 'private' ? 'private' : 'public',
  )
  const [savedNotice, setSavedNotice] = useState(false)
  const [confirmArchive, setConfirmArchive] = useState(false)
  const [confirmPermanentDelete, setConfirmPermanentDelete] = useState(false)

  const isVideo = item.mediaType === 'video'
  const isPublic = item.visibility !== 'private'
  const isArchived = Boolean(item.archivedAt)

  const derivedDistrict =
    getDistrictForSchool(schoolInput) ||
    (schoolInput && schoolInput === (item.schoolName ?? '') ? item.districtShort : '')

  const tabs: SplitTabItem<MediaDetailTab>[] = isArchived
    ? [
        {
          key: 'preview',
          label: 'Preview & Info',
          icon: isVideo ? Film : ImageIcon,
          activeIconClass: 'text-[#28458b]',
        },
      ]
    : [
        {
          key: 'preview',
          label: 'Preview & Info',
          icon: isVideo ? Film : ImageIcon,
          activeIconClass: 'text-[#28458b]',
        },
        {
          key: 'edit',
          label: 'Edit Details',
          icon: Settings,
          activeIconClass: 'text-[#e58d0b]',
        },
      ]

  const trimmedTitle = titleInput.trim()

  const initialCatIdsStr = initialCategoryIds().slice().sort().join(',')
  const currentCatIdsStr = selectedCategoryIds.slice().sort().join(',')
  const initialPrimaryId = item.primaryCategoryId ?? currentCategory?.id ?? initialCategoryIds()[0] ?? null

  const hasChanges =
    trimmedTitle !== (item.hasTitle !== false ? item.title : '') ||
    derivedDistrict !== item.districtShort ||
    schoolInput !== (item.schoolName ?? '') ||
    currentCatIdsStr !== initialCatIdsStr ||
    primaryCatId !== initialPrimaryId ||
    dateInput !== item.date ||
    summaryInput.trim() !== item.summary ||
    visibilityInput !== (item.visibility === 'private' ? 'private' : 'public')

  function handleToggleCategory(catId: string) {
    setSelectedCategoryIds((prev) => {
      if (prev.includes(catId)) {
        const next = prev.filter((id) => id !== catId)
        if (primaryCatId === catId) {
          setPrimaryCatId(next[0] ?? null)
        }
        return next
      } else {
        const next = [...prev, catId]
        if (!primaryCatId) {
          setPrimaryCatId(catId)
        }
        return next
      }
    })
  }

  function handleSetPrimaryCategory(catId: string) {
    if (!selectedCategoryIds.includes(catId)) {
      setSelectedCategoryIds((prev) => [...prev, catId])
    }
    setPrimaryCatId(catId)
  }

  function handleSubmitEdit(e: FormEvent) {
    e.preventDefault()
    const hasTitle = trimmedTitle.length > 0
    const primaryCatObj = galleryCategories.find((c) => c.id === primaryCatId) ?? null
    onSave(
      item.id,
      {
        title: hasTitle ? trimmedTitle : schoolInput || item.title,
        hasTitle,
        districtShort: derivedDistrict,
        schoolName: schoolInput || undefined,
        subtitle: [
          derivedDistrict,
          primaryCatObj ? primaryCatObj.name : schoolInput ? 'Partner School' : 'Media Library',
        ]
          .filter(Boolean)
          .join(' • '),
        date: dateInput,
        summary: summaryInput.trim() || item.summary,
        visibility: visibilityInput,
        categoryIds: selectedCategoryIds,
        primaryCategoryId: primaryCatId,
      },
      primaryCatId,
      selectedCategoryIds,
    )
    setSavedNotice(true)
    window.setTimeout(() => setSavedNotice(false), 1800)
  }

  function handleConfirmArchive() {
    onArchive(item.id)
    onClose()
  }

  function handleConfirmRestore() {
    onRestore?.(item.id)
    onClose()
  }

  function handleConfirmPermanentDelete() {
    onPermanentDelete?.(item.id)
    onClose()
  }

  const activeAssignedCategories = galleryCategories.filter((c) =>
    selectedCategoryIds.includes(c.id),
  )

  const specRows: { label: string; value: string }[] = [
    { label: 'Title', value: item.hasTitle !== false ? item.title : 'Untitled upload' },
    { label: 'Media type', value: isVideo ? `Video (${item.duration ?? 'Clip'})` : 'Photograph' },
    { label: 'Partner school', value: item.schoolName ?? 'Not assigned to a school' },
    { label: 'District', value: item.districtShort || 'Not assigned' },
    {
      label: 'Categories',
      value:
        activeAssignedCategories.length > 0
          ? activeAssignedCategories
              .map((c) => `${c.name}${c.id === primaryCatId ? ' (Primary)' : ''}`)
              .join(', ')
          : 'Uncategorized',
    },
    {
      label: 'Visibility',
      value: isPublic ? 'Public (Visible in public gallery)' : 'Private (Admin only)',
    },
    { label: 'Date', value: item.date || 'Not set' },
    ...(item.archivedAt ? [{ label: 'Archived on', value: item.archivedAt.slice(0, 10) }] : []),
    ...(item.fileSizeLabel ? [{ label: 'File size', value: item.fileSizeLabel }] : []),
  ]

  return (
    <SplitTabOverlay
      kicker={
        <span className="inline-flex flex-wrap items-center gap-2">
          <span>{isVideo ? 'Uploaded Video' : 'Uploaded Photo'}</span>
          {item.districtShort && (
            <>
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#f08a18]" />
              <span>{item.districtShort}</span>
            </>
          )}
        </span>
      }
      title={item.hasTitle !== false ? item.title : item.schoolName || 'Untitled Media'}
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onClose={onClose}
      closeAriaLabel="Close media details"
      tabListAriaLabel="Media detail sections"
      headerActions={
        isArchived ? (
          <span className="hidden items-center gap-1.5 rounded-full border border-[#fde2b8] bg-[#fef6e7] px-3.5 py-1.5 text-[13px] font-semibold text-[#b45309] sm:inline-flex">
            <Archive className="h-3.5 w-3.5" />
            <span>Archived</span>
          </span>
        ) : (
          <span
            className={`hidden items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold sm:inline-flex ${
              isPublic
                ? 'border-[#cbead8] bg-[#f2fbf6] text-[#0e6b40]'
                : 'border-[#e2e8f0] bg-[#f8fafc] text-[#475569]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${isPublic ? 'bg-[#0e6b40]' : 'bg-[#94a3b8]'}`}
            />
            <span>{isPublic ? 'Public' : 'Private'}</span>
          </span>
        )
      }
    >
      {activeTab === 'preview' && (
        <div key="media-preview" className="bs-page-enter space-y-6">
          {/* Large High-Resolution Visual Stage */}
          <div className="relative overflow-hidden rounded-2xl bg-[#0f172a] shadow-[0_18px_40px_-24px_rgba(15,23,42,0.5)]">
            {isVideo && item.videoUrl ? (
              <video
                src={item.videoUrl}
                controls
                className="max-h-[58dvh] w-full object-contain"
              />
            ) : (
              <ShimmerImage
                src={item.thumbnail}
                alt={item.title}
                toneKey={`media-detail-${item.id}`}
                wrapperClassName="relative flex min-h-[260px] w-full items-center justify-center overflow-hidden"
                className="max-h-[58dvh] w-full object-contain"
              />
            )}

            <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#0f172a]/80 px-3 py-1 text-[12px] font-bold text-white backdrop-blur-xs">
              {isVideo ? (
                <>
                  <Film className="h-3.5 w-3.5" />
                  <span>Video · {item.duration ?? 'Clip'}</span>
                </>
              ) : (
                <>
                  <ImageIcon className="h-3.5 w-3.5" />
                  <span>Photo</span>
                </>
              )}
            </span>
          </div>

          {/* Caption & Quick Edit CTA */}
          <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#eff1f5] bg-[#fafbfd] p-4 sm:p-5">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                {activeAssignedCategories.length > 0 ? (
                  activeAssignedCategories.map((cat) => {
                    const isPrimary = cat.id === primaryCatId
                    return (
                      <span
                        key={cat.id}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-semibold ${
                          isPrimary ? 'ring-1' : ''
                        }`}
                        style={{
                          borderColor: `${cat.color}45`,
                          backgroundColor: `${cat.color}15`,
                          color: cat.color,
                          ...(isPrimary ? { ringColor: `${cat.color}60` } : {}),
                        }}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span>{cat.name}</span>
                        {isPrimary && (
                          <span className="rounded-full bg-white/70 px-1 py-0.2 text-[9.5px] font-bold uppercase tracking-wider text-[#17243a]">
                            Primary
                          </span>
                        )}
                      </span>
                    )
                  })
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#f1f5f9] px-2.5 py-0.5 text-[12px] font-semibold text-[#64748b]">
                    <Tag className="h-3 w-3" />
                    <span>Uncategorized</span>
                  </span>
                )}
              </div>
              <p className="text-[14.5px] leading-relaxed text-[#475569]">{item.summary}</p>
            </div>

            {isArchived ? (
              <div className="flex flex-wrap items-center gap-2">
                {onRestore && (
                  <button
                    type="button"
                    onClick={handleConfirmRestore}
                    className="bs-tactile inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#ccebd9] bg-[#ecfdf3] px-4 py-2 text-[13.5px] font-semibold text-[#0e6b40] hover:bg-[#0e6b40] hover:text-white"
                  >
                    <ArchiveRestore className="h-4 w-4" />
                    <span>Restore</span>
                  </button>
                )}
                {onPermanentDelete && (
                  <button
                    type="button"
                    onClick={() => setConfirmPermanentDelete(true)}
                    className="bs-tactile inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#fecaca] bg-white px-4 py-2 text-[13.5px] font-bold text-[#cc2222] hover:border-[#cc2222] hover:bg-[#cc2222] hover:text-white"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Delete Permanently</span>
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('edit')}
                className="bs-tactile shrink-0 rounded-full border border-[#dbe3f4] bg-white px-4 py-2 text-[13.5px] font-semibold text-[#28458b] hover:bg-[#28458b] hover:text-white"
              >
                Edit Details
              </button>
            )}
          </div>

          {/* Structured Specification Rows */}
          <dl className="divide-y divide-[#f1f3f6] border-t border-[#f1f3f6]">
            {specRows.map((row) => (
              <div
                key={row.label}
                className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-10"
              >
                <dt className="shrink-0 text-[14.5px] font-medium text-[#64748b]">{row.label}</dt>
                <dd className="text-[15px] font-semibold text-[#17243a] sm:max-w-[68%] sm:text-right">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {activeTab === 'edit' && (
        <div key="media-edit" className="bs-page-enter max-w-[680px] space-y-8">
          <form onSubmit={handleSubmitEdit} className="space-y-5">
            <div>
              <label
                htmlFor="edit-media-title"
                className="mb-1.5 block text-[14px] font-semibold text-[#17243a]"
              >
                Title <span className="font-normal text-[#94a3b8]">(Optional)</span>
              </label>
              <input
                id="edit-media-title"
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder="Leave blank to display as untitled in the public gallery"
                className="h-11 w-full rounded-full border border-[#dce3ee] bg-[#fafbfd] px-4.5 text-[14.5px] font-medium text-[#17243a] outline-none focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="edit-media-school"
                  className="flex items-center gap-1.5 text-[14px] font-semibold text-[#17243a]"
                >
                  <Building2 className="h-4 w-4 text-[#0e6b40]" />
                  <span>Partner School</span>
                </label>
                {derivedDistrict && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#f1f5fb] px-2.5 py-0.5 text-[11.5px] font-bold text-[#28458b]">
                    <MapPin className="h-3 w-3" />
                    <span>{derivedDistrict}</span>
                  </span>
                )}
              </div>
              <SelectDropdown
                id="edit-media-school"
                ariaLabel="Partner School"
                size="lg"
                value={schoolInput}
                onChange={setSchoolInput}
                searchPlaceholder="Search partner schools..."
                options={[{ value: '', label: 'Not assigned' }]}
                groups={PARTNER_SCHOOL_GROUPS}
              />
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="edit-media-date"
                  className="mb-1.5 flex items-center gap-1.5 text-[14px] font-semibold text-[#17243a]"
                >
                  <Calendar className="h-4 w-4 text-[#94a3b8]" />
                  <span>Capture Date</span>
                </label>
                <input
                  id="edit-media-date"
                  type="date"
                  value={dateInput}
                  onChange={(e) => setDateInput(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3.5 text-[14px] font-semibold text-[#17243a] outline-none focus:border-[#28458b] focus:bg-white"
                />
              </div>

              {/* Multi-Category Assignment Section */}
              <div className="rounded-2xl border border-[#e5e9f0] bg-[#fafbfd] p-4">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Tag className="h-4 w-4 text-[#28458b]" />
                    <span className="text-[14px] font-semibold text-[#17243a]">
                      Gallery Categories
                    </span>
                    {selectedCategoryIds.length > 0 && (
                      <span className="rounded-full bg-[#eff4fb] px-2 py-0.5 text-[11px] font-bold text-[#28458b]">
                        {selectedCategoryIds.length} selected
                      </span>
                    )}
                  </div>
                  {selectedCategoryIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategoryIds([])
                        setPrimaryCatId(null)
                      }}
                      className="text-[12px] font-medium text-[#64748b] hover:text-[#cc2222]"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                <p className="mb-3 text-[12px] leading-relaxed text-[#64748b]">
                  Assign this media item to one or more categories. When assigned to multiple, select which one serves as the <strong className="font-semibold text-[#17243a]">Primary</strong> display badge.
                </p>

                <div className="space-y-2">
                  {galleryCategories.map((cat) => {
                    const isSelected = selectedCategoryIds.includes(cat.id)
                    const isPrimary = cat.id === primaryCatId

                    return (
                      <div
                        key={cat.id}
                        onClick={() => handleToggleCategory(cat.id)}
                        className={`bs-tactile flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-2.5 transition-colors ${
                          isSelected
                            ? 'border-[#28458b]/30 bg-white shadow-xs'
                            : 'border-[#e2e8f0] bg-white/70 hover:border-[#cbd5e1] hover:bg-white'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleCategory(cat.id)}
                            onClick={(e) => e.stopPropagation()}
                            className="h-4 w-4 rounded border-[#cbd5e1] text-[#28458b] focus:ring-[#28458b]"
                          />
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: cat.color }}
                          />
                          <span className="truncate text-[13.5px] font-medium text-[#17243a]">
                            {cat.name}
                          </span>
                        </div>

                        {isSelected && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex shrink-0 items-center gap-1.5"
                          >
                            {isPrimary ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#0e6b40]/10 px-2 py-0.5 text-[11px] font-bold text-[#0e6b40]">
                                <Check className="h-3 w-3" />
                                <span>Primary Badge</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSetPrimaryCategory(cat.id)}
                                className="bs-tactile rounded-full border border-[#cbd5e1] bg-white px-2 py-0.5 text-[11px] font-medium text-[#64748b] hover:border-[#28458b] hover:text-[#28458b]"
                              >
                                Set as primary
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="edit-media-summary"
                className="mb-1.5 block text-[14px] font-semibold text-[#17243a]"
              >
                Caption / Description
              </label>
              <textarea
                id="edit-media-summary"
                rows={3}
                value={summaryInput}
                onChange={(e) => setSummaryInput(e.target.value)}
                className="w-full rounded-2xl border border-[#dce3ee] bg-[#fafbfd] px-4 py-3 text-[14px] leading-relaxed text-[#17243a] outline-none focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
              />
            </div>

            <div>
              <p className="mb-2 text-[14px] font-semibold text-[#17243a]">Visibility</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setVisibilityInput('public')}
                  className={`bs-tactile flex items-start gap-3 rounded-2xl border p-3.5 text-left ${
                    visibilityInput === 'public'
                      ? 'border-[#0e6b40] bg-[#f2fbf6] ring-2 ring-[#0e6b40]/15'
                      : 'border-[#e2e8f0] bg-white hover:border-[#cbd5e1]'
                  }`}
                >
                  <Eye
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      visibilityInput === 'public' ? 'text-[#0e6b40]' : 'text-[#94a3b8]'
                    }`}
                  />
                  <div>
                    <p className="font-heading text-[14px] font-bold text-[#17243a]">Public</p>
                    <p className="mt-0.5 text-[12.5px] text-[#64748b]">
                      Visible to visitors in the public BrightStart Gallery.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setVisibilityInput('private')}
                  className={`bs-tactile flex items-start gap-3 rounded-2xl border p-3.5 text-left ${
                    visibilityInput === 'private'
                      ? 'border-[#28458b] bg-[#f4f7fd] ring-2 ring-[#28458b]/15'
                      : 'border-[#e2e8f0] bg-white hover:border-[#cbd5e1]'
                  }`}
                >
                  <EyeOff
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      visibilityInput === 'private' ? 'text-[#28458b]' : 'text-[#94a3b8]'
                    }`}
                  />
                  <div>
                    <p className="font-heading text-[14px] font-bold text-[#17243a]">Private</p>
                    <p className="mt-0.5 text-[12.5px] text-[#64748b]">
                      Hidden from the public site while organized internally.
                    </p>
                  </div>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={!hasChanges}
                className="bs-tactile inline-flex items-center gap-2 rounded-full bg-[#28458b] px-6 py-2.5 font-heading text-[14px] font-bold text-white shadow-[0_10px_22px_-8px_rgba(40,69,139,0.5)] hover:bg-[#17243a] disabled:cursor-not-allowed disabled:bg-[#cbd5e1] disabled:text-[#64748b] disabled:shadow-none"
              >
                <Check className="h-4 w-4" />
                <span>Save changes</span>
              </button>

              {savedNotice && (
                <span className="text-[13.5px] font-semibold text-[#0e6b40]">Changes saved!</span>
              )}
            </div>
          </form>

          {/* Danger Zone: Move Media to Archive */}
          <div className="rounded-2xl border border-[#fde2b8] bg-[#fefaf3] p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-heading text-[15px] font-bold text-[#9a3412]">Move to Archive</p>
                <p className="mt-0.5 text-[13px] text-[#7c2d12]/80">
                  Hide this {isVideo ? 'video' : 'photo'} from the public gallery and categories.
                  You can restore it or delete it permanently from the Archived tab.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setConfirmArchive(true)}
                className="bs-tactile inline-flex items-center gap-1.5 rounded-full border border-[#fdba74] bg-white px-4 py-2 text-[13px] font-bold text-[#b45309] hover:border-[#b45309] hover:bg-[#b45309] hover:text-white"
              >
                <Archive className="h-4 w-4" />
                <span>Archive media</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmationModal
        open={confirmArchive}
        variant="discard"
        icon={Archive}
        title={`Move ${isVideo ? 'video' : 'photo'} to Archive?`}
        description={`"${item.title}" will be hidden from the Public Gallery and Categories while remaining in storage until you delete it permanently from the Archived tab.`}
        confirmLabel="Move to Archive"
        cancelLabel="Cancel"
        onConfirm={handleConfirmArchive}
        onClose={() => setConfirmArchive(false)}
      />

      <ConfirmationModal
        open={confirmPermanentDelete}
        variant="danger"
        icon={Trash2}
        title={`Permanently delete ${isVideo ? 'video' : 'photo'}?`}
        description={`This permanently removes "${item.title}"${item.fileSizeLabel ? ` (${item.fileSizeLabel})` : ''} from the database and Cloudflare R2 storage. This cannot be undone.`}
        confirmLabel="Delete permanently"
        cancelLabel="Cancel"
        onConfirm={handleConfirmPermanentDelete}
        onClose={() => setConfirmPermanentDelete(false)}
      />
    </SplitTabOverlay>
  )
}
