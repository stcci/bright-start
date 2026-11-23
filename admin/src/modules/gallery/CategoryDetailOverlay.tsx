import { useState, type FormEvent } from 'react'
import {
  BookOpen,
  Building2,
  Calendar,
  Check,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Film,
  Image as ImageIcon,
  MapPin,
  Plus,
  Settings,
  Trash2,
  Unlink,
} from 'lucide-react'
import { ShimmerImage, SplitTabOverlay, type SplitTabItem } from '@brightstart/ui'
import { CategoryMediaAssignOverlay } from '@/modules/gallery/CategoryMediaAssignOverlay'
import {
  CATEGORY_ACCENT_PALETTE,
  resolveCategoryLinkedItems,
  toCategorySlug,
  type CategoryRecord,
  type CategoryScope,
  type CategoryVisibility,
  type LinkedCategoryItem,
} from '@/modules/gallery/galleryCategoriesData'

interface CategoryDetailOverlayProps {
  category: CategoryRecord | null
  scope: CategoryScope
  allScopeCategories: CategoryRecord[]
  liveMediaLibrary?: LinkedCategoryItem[]
  liveStoryCatalog?: LinkedCategoryItem[]
  onClose: () => void
  onUpdate: (
    scope: CategoryScope,
    id: string,
    patch: Partial<Pick<CategoryRecord, 'name' | 'color' | 'visibility'>>,
  ) => void
  onLinkItems: (scope: CategoryScope, categoryId: string, itemIds: string[]) => void
  onUnlinkItem: (scope: CategoryScope, categoryId: string, itemId: string) => void
  onDelete: (scope: CategoryScope, id: string) => void
}

type CategoryTabKey = 'overview' | 'linked' | 'settings'

export function CategoryDetailOverlay({
  category,
  scope,
  allScopeCategories,
  liveMediaLibrary,
  liveStoryCatalog,
  onClose,
  onUpdate,
  onLinkItems,
  onUnlinkItem,
  onDelete,
}: CategoryDetailOverlayProps) {
  if (!category) return null
  return (
    <CategoryDetailContent
      key={category.id}
      category={category}
      scope={scope}
      allScopeCategories={allScopeCategories}
      liveMediaLibrary={liveMediaLibrary}
      liveStoryCatalog={liveStoryCatalog}
      onClose={onClose}
      onUpdate={onUpdate}
      onLinkItems={onLinkItems}
      onUnlinkItem={onUnlinkItem}
      onDelete={onDelete}
    />
  )
}

function CategoryDetailContent({
  category,
  scope,
  allScopeCategories,
  liveMediaLibrary,
  liveStoryCatalog,
  onClose,
  onUpdate,
  onLinkItems,
  onUnlinkItem,
  onDelete,
}: {
  category: CategoryRecord
  scope: CategoryScope
  allScopeCategories: CategoryRecord[]
  liveMediaLibrary?: LinkedCategoryItem[]
  liveStoryCatalog?: LinkedCategoryItem[]
  onClose: () => void
  onUpdate: (
    scope: CategoryScope,
    id: string,
    patch: Partial<Pick<CategoryRecord, 'name' | 'color' | 'visibility'>>,
  ) => void
  onLinkItems: (scope: CategoryScope, categoryId: string, itemIds: string[]) => void
  onUnlinkItem: (scope: CategoryScope, categoryId: string, itemId: string) => void
  onDelete: (scope: CategoryScope, id: string) => void
}) {
  const [activeTab, setActiveTab] = useState<CategoryTabKey>('overview')
  const [nameInput, setNameInput] = useState(category.name)
  const [colorInput, setColorInput] = useState(category.color)
  const [visibilityInput, setVisibilityInput] = useState<CategoryVisibility>(
    category.visibility === 'private' ? 'private' : 'public',
  )
  const [copiedSlug, setCopiedSlug] = useState(false)
  const [savedFeedback, setSavedFeedback] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  // Secondary full-size gallery assignment overlay
  const [assignOverlayOpen, setAssignOverlayOpen] = useState(false)
  const [linkToast, setLinkToast] = useState<string | null>(null)

  const linkedItems = resolveCategoryLinkedItems(
    category,
    scope,
    scope === 'gallery' ? liveMediaLibrary : liveStoryCatalog,
  )
  const isPublic = category.visibility !== 'private'
  const isGallery = scope === 'gallery'

  const tabs: SplitTabItem<CategoryTabKey>[] = [
    { key: 'overview', label: 'Overview', icon: FileText, activeIconClass: 'text-[#28458b]' },
    {
      key: 'linked',
      label: isGallery ? 'Linked Media' : 'Linked Stories',
      icon: isGallery ? ImageIcon : BookOpen,
      badge: String(linkedItems.length),
      activeIconClass: isGallery ? 'text-[#0e6b40]' : 'text-[#7e22ce]',
    },
    { key: 'settings', label: 'Settings', icon: Settings, activeIconClass: 'text-[#e58d0b]' },
  ]

  const trimmedName = nameInput.trim()
  const previewSlug = trimmedName ? toCategorySlug(trimmedName) : category.slug
  const hasSettingsChanges =
    trimmedName !== category.name ||
    colorInput !== category.color ||
    visibilityInput !== (category.visibility === 'private' ? 'private' : 'public')

  function showLinkToast(message: string) {
    setLinkToast(message)
    window.setTimeout(() => {
      setLinkToast((prev) => (prev === message ? null : prev))
    }, 2800)
  }

  function handleConfirmAssign(itemIds: string[]) {
    if (itemIds.length === 0) return
    onLinkItems(scope, category.id, itemIds)
    const count = itemIds.length
    showLinkToast(
      `Assigned ${count} ${
        isGallery
          ? count === 1
            ? 'media item'
            : 'media items'
          : count === 1
            ? 'story'
            : 'stories'
      } to ${category.name}.`,
    )
  }

  function handleUnlink(itemId: string, itemLabel: string) {
    onUnlinkItem(scope, category.id, itemId)
    showLinkToast(`Removed "${itemLabel}" from ${category.name}.`)
  }

  function handleCopySlug() {
    const slugValue = `/${category.slug}`
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(slugValue).catch(() => undefined)
    }
    setCopiedSlug(true)
    window.setTimeout(() => setCopiedSlug(false), 1500)
  }

  function handleSaveSettings(e: FormEvent) {
    e.preventDefault()
    if (!trimmedName) return
    onUpdate(scope, category.id, {
      name: trimmedName,
      color: colorInput,
      visibility: visibilityInput,
    })
    setSavedFeedback(true)
    window.setTimeout(() => setSavedFeedback(false), 1800)
  }

  function handleConfirmDelete() {
    onDelete(scope, category.id)
    onClose()
  }

  const colorLabel =
    CATEGORY_ACCENT_PALETTE.find((c) => c.hex === category.color)?.label ?? category.color

  const overviewRows: { label: string; value: string }[] = [
    { label: 'Category name', value: category.name },
    { label: 'URL slug', value: `/${category.slug}` },
    { label: 'Module scope', value: isGallery ? 'Public Gallery Sidebar' : 'Before & After Stories' },
    { label: 'Visibility', value: isPublic ? 'Public (Visible on site)' : 'Private (Hidden)' },
    { label: 'Accent color', value: `${colorLabel} (${category.color})` },
    {
      label: isGallery ? 'Categorized media' : 'Categorized stories',
      value: `${linkedItems.length} ${
        isGallery
          ? linkedItems.length === 1
            ? 'media item'
            : 'media items'
          : linkedItems.length === 1
            ? 'story'
            : 'stories'
      }`,
    },
    { label: 'Created date', value: category.createdAt },
    { label: 'Last updated', value: category.updatedLabel },
  ]

  return (
    <>
      <SplitTabOverlay
        kicker={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span>{isGallery ? 'Gallery Category' : 'Story Category'}</span>
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#f08a18]" />
            <span className="font-mono text-[#28458b]/80 lowercase">/{category.slug}</span>
          </span>
        }
        title={category.name}
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onClose={onClose}
        closeAriaLabel="Close category details"
        tabListAriaLabel="Category sections"
        headerActions={
          <>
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

            <button
              type="button"
              onClick={handleCopySlug}
              className={`bs-tactile hidden items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold md:inline-flex ${
                copiedSlug
                  ? 'border-[#0e6b40] bg-[#eaf7f0] text-[#0e6b40]'
                  : 'border-[#e2e8f0] bg-white text-[#475569] hover:border-[#28458b] hover:text-[#28458b]'
              }`}
            >
              {copiedSlug ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedSlug ? 'Slug copied' : 'Copy slug'}</span>
            </button>
          </>
        }
      >
        {activeTab === 'overview' && (
          <div key="cat-overview" className="bs-page-enter space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#eff1f5] bg-[#fafbfd] p-5">
              <div className="flex items-center gap-3.5">
                <span
                  className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: `${category.color}18`, color: category.color }}
                >
                  {isGallery ? (
                    <ImageIcon className="h-6 w-6" />
                  ) : (
                    <BookOpen className="h-6 w-6" />
                  )}
                </span>
                <div>
                  <p className="font-heading text-[16px] font-bold text-[#17243a]">
                    {isGallery
                      ? 'Shown under Categories in the Public Gallery sidebar'
                      : 'Shown in the category filter bar on Before & After Stories'}
                  </p>
                  <p className="mt-0.5 text-[14px] text-[#64748b]">
                    {linkedItems.length}{' '}
                    {isGallery
                      ? linkedItems.length === 1
                        ? 'media item currently linked'
                        : 'media items currently linked'
                      : linkedItems.length === 1
                        ? 'impact story currently linked'
                        : 'impact stories currently linked'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('linked')
                    setAssignOverlayOpen(true)
                  }}
                  className="bs-tactile inline-flex items-center gap-1.5 rounded-full bg-[#28458b] px-4 py-2 text-[13.5px] font-semibold text-white hover:bg-[#17243a]"
                >
                  <Plus className="h-4 w-4" />
                  <span>{isGallery ? 'Add Media' : 'Add Story'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="bs-tactile rounded-full border border-[#dbe3f4] bg-white px-4 py-2 text-[13.5px] font-semibold text-[#28458b] hover:bg-[#28458b] hover:text-white"
                >
                  Manage Settings
                </button>
              </div>
            </div>

            <dl className="divide-y divide-[#f1f3f6] border-t border-[#f1f3f6]">
              {overviewRows.map((row) => (
                <div
                  key={row.label}
                  className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-10"
                >
                  <dt className="shrink-0 text-[15px] font-medium text-[#64748b]">{row.label}</dt>
                  <dd className="text-[15.5px] font-semibold text-[#17243a] sm:max-w-[68%] sm:text-right">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {activeTab === 'linked' && (
          <div key="cat-linked" className="bs-page-enter space-y-5">
            {/* Header Row with Full-Screen Library Overlay Trigger */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[15px] font-medium text-[#64748b]">
                {isGallery
                  ? 'Uploaded photos and videos currently categorized under this category.'
                  : 'Existing Before & After impact stories linked under this category.'}
              </p>

              <div className="flex items-center gap-2.5">
                <span className="rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-3 py-1.5 text-[13px] font-semibold text-[#475569]">
                  {linkedItems.length} Linked
                </span>

                <button
                  type="button"
                  onClick={() => setAssignOverlayOpen(true)}
                  className="bs-tactile inline-flex items-center gap-1.5 rounded-full bg-[#28458b] px-4 py-2 font-heading text-[13.5px] font-bold text-white shadow-[0_10px_22px_-10px_rgba(40,69,139,0.55)] hover:bg-[#17243a]"
                >
                  <Plus className="h-4 w-4" />
                  <span>{isGallery ? 'Add from Library' : 'Add Existing Story'}</span>
                </button>
              </div>
            </div>

            {linkToast && (
              <div className="bs-surface-enter flex items-center gap-2 rounded-xl border border-[#cbead8] bg-[#f2fbf6] px-4 py-2.5 text-[13.5px] font-semibold text-[#0e6b40]">
                <Check className="h-4 w-4 shrink-0" />
                <span>{linkToast}</span>
              </div>
            )}

            {/* Currently Linked Items List / Empty State */}
            {linkedItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#cbd5e1] bg-[#fafbfd] px-6 py-14 text-center">
                <span
                  className="inline-flex h-12 w-12 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: `${category.color}18`, color: category.color }}
                >
                  {isGallery ? (
                    <ImageIcon className="h-6 w-6" />
                  ) : (
                    <BookOpen className="h-6 w-6" />
                  )}
                </span>
                <p className="mt-4 font-heading text-[17px] font-bold text-[#17243a]">
                  No {isGallery ? 'media items' : 'stories'} linked yet
                </p>
                <p className="mt-1.5 max-w-md text-[14.5px] text-[#64748b]">
                  {isGallery ? (
                    <>
                      Browse already-uploaded photos and videos in the full Media Library picker to
                      assign them to <strong>{category.name}</strong>.
                    </>
                  ) : (
                    <>
                      Browse existing Before &amp; After stories to assign them directly to{' '}
                      <strong>{category.name}</strong>.
                    </>
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setAssignOverlayOpen(true)}
                  className="bs-tactile mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#28458b] px-5 py-2.5 font-heading text-[14px] font-bold text-white shadow-[0_10px_22px_-10px_rgba(40,69,139,0.55)] hover:bg-[#17243a]"
                >
                  <Plus className="h-4 w-4" />
                  <span>{isGallery ? 'Browse Uploaded Media' : 'Browse Existing Stories'}</span>
                </button>
              </div>
            ) : (
              <div className="columns-1 gap-4 sm:columns-2">
                {linkedItems.map((item) => (
                  <article
                    key={item.id}
                    className="group mb-4 break-inside-avoid overflow-hidden rounded-2xl border border-[#e5e7eb] bg-white shadow-[0_10px_28px_-20px_rgba(15,23,42,0.2)]"
                  >
                    <div
                      className={`relative w-full overflow-hidden bg-[#eef2f6] ${
                        item.aspectClass ?? 'aspect-[16/10]'
                      }`}
                    >
                      <ShimmerImage
                        src={item.thumbnail}
                        alt={item.title}
                        toneKey={`cat-detail-${item.id}`}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[12px] font-bold shadow-xs backdrop-blur-xs"
                          style={{ color: category.color }}
                        >
                          {item.mediaType === 'video' ? (
                            <Film className="h-3.5 w-3.5" />
                          ) : isGallery ? (
                            <ImageIcon className="h-3.5 w-3.5" />
                          ) : (
                            <BookOpen className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {item.mediaType === 'video'
                              ? `Video · ${item.duration ?? 'Clip'}`
                              : isGallery
                                ? 'Photo'
                                : 'Impact Story'}
                          </span>
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            handleUnlink(
                              item.id,
                              item.hasTitle !== false
                                ? item.title
                                : (item.schoolName ?? 'Untitled upload'),
                            )
                          }
                          title={`Remove from ${category.name}`}
                          aria-label={`Remove ${item.title} from ${category.name}`}
                          className="bs-tactile inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[12px] font-semibold text-[#475569] shadow-xs backdrop-blur-xs hover:bg-[#cc2222] hover:text-white"
                        >
                          <Unlink className="h-3.5 w-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2 p-4">
                      {item.hasTitle !== false ? (
                        <h3 className="font-heading text-[16px] leading-snug font-bold text-[#17243a]">
                          {item.title}
                        </h3>
                      ) : (
                        <p className="text-[12.5px] font-medium italic text-[#94a3b8]">
                          Untitled upload
                        </p>
                      )}

                      {item.schoolName && (
                        <p className="flex items-start gap-1.5 text-[13px] font-semibold text-[#334155]">
                          <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0e6b40]" />
                          <span>{item.schoolName}</span>
                        </p>
                      )}

                      {(item.districtShort || item.date) && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#f1f3f6] pt-2.5 text-[12.5px] font-medium text-[#64748b]">
                          {item.districtShort ? (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-[#94a3b8]" />
                              <span>{item.districtShort}</span>
                            </span>
                          ) : (
                            <span />
                          )}
                          {item.date && (
                            <span className="inline-flex items-center gap-1 text-[#94a3b8]">
                              <Calendar className="h-3.5 w-3.5" />
                              <span>{item.date}</span>
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'settings' && (
          <div key="cat-settings" className="bs-page-enter max-w-[660px] space-y-8">
            <form onSubmit={handleSaveSettings} className="space-y-6">
              <div>
                <label
                  htmlFor="overlay-cat-name"
                  className="mb-2 block text-[14.5px] font-semibold text-[#17243a]"
                >
                  Category name
                </label>
                <input
                  id="overlay-cat-name"
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="h-12 w-full rounded-full border border-[#dce3ee] bg-[#fafbfd] px-5 text-[15px] font-medium text-[#17243a] outline-none transition-colors focus:border-[#28458b] focus:bg-white focus:ring-3 focus:ring-[#28458b]/12"
                />
                <p className="mt-2 px-2 text-[13px] text-[#64748b]">
                  Public slug preview:{' '}
                  <span className="font-mono font-semibold text-[#28458b]">/{previewSlug}</span>
                </p>
              </div>

              <div>
                <p className="mb-2.5 text-[14.5px] font-semibold text-[#17243a]">Accent color</p>
                <div className="flex flex-wrap items-center gap-3">
                  {CATEGORY_ACCENT_PALETTE.map((swatch) => {
                    const selected = colorInput === swatch.hex
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        onClick={() => setColorInput(swatch.hex)}
                        aria-label={`Select ${swatch.label}`}
                        aria-pressed={selected}
                        className={`bs-tactile inline-flex items-center gap-2 rounded-full border py-1.5 pr-3.5 pl-2 text-[13.5px] font-semibold ${
                          selected
                            ? 'border-[#17243a] bg-[#f8fafc] text-[#17243a] ring-2 ring-[#17243a]/10'
                            : 'border-[#e2e8f0] bg-white text-[#64748b] hover:border-[#cbd5e1] hover:text-[#17243a]'
                        }`}
                      >
                        <span
                          className="inline-flex h-5 w-5 items-center justify-center rounded-full text-white"
                          style={{ backgroundColor: swatch.hex }}
                        >
                          {selected && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                        <span>{swatch.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2.5 text-[14.5px] font-semibold text-[#17243a]">Visibility</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setVisibilityInput('public')}
                    className={`bs-tactile flex items-start gap-3 rounded-2xl border p-4 text-left ${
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
                      <p className="font-heading text-[14.5px] font-bold text-[#17243a]">Public</p>
                      <p className="mt-0.5 text-[13px] text-[#64748b]">
                        Visible to visitors on the public BrightStart website.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setVisibilityInput('private')}
                    className={`bs-tactile flex items-start gap-3 rounded-2xl border p-4 text-left ${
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
                      <p className="font-heading text-[14.5px] font-bold text-[#17243a]">Private</p>
                      <p className="mt-0.5 text-[13px] text-[#64748b]">
                        Hidden from the public site while organizing media internally.
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={!trimmedName || !hasSettingsChanges}
                  className="bs-tactile inline-flex items-center gap-2 rounded-full bg-[#28458b] px-6 py-2.5 font-heading text-[14.5px] font-bold text-white shadow-[0_10px_22px_-8px_rgba(40,69,139,0.5)] hover:bg-[#17243a] disabled:cursor-not-allowed disabled:bg-[#cbd5e1] disabled:text-[#64748b] disabled:shadow-none"
                >
                  <Check className="h-4 w-4" />
                  <span>Save changes</span>
                </button>

                {savedFeedback && (
                  <span className="text-[14px] font-semibold text-[#0e6b40]">
                    Changes saved!
                  </span>
                )}
              </div>
            </form>

            {/* Danger Zone: Delete Category */}
            <div className="rounded-2xl border border-[#fecaca] bg-[#fef2f2]/60 p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-heading text-[15px] font-bold text-[#991b1b]">
                    Delete category
                  </p>
                  <p className="mt-0.5 text-[13.5px] text-[#7f1d1d]/80">
                    Remove <strong>{category.name}</strong> from{' '}
                    {isGallery ? 'Gallery Categories' : 'Story Categories'}.
                  </p>
                </div>

                {confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="bs-tactile rounded-full border border-[#e2e8f0] bg-white px-4 py-2 text-[13.5px] font-semibold text-[#475569] hover:bg-[#f8fafc]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmDelete}
                      className="bs-tactile inline-flex items-center gap-1.5 rounded-full bg-[#cc2222] px-4 py-2 text-[13.5px] font-bold text-white hover:bg-[#991b1b]"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>Confirm delete</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="bs-tactile inline-flex items-center gap-1.5 rounded-full border border-[#fecaca] bg-white px-4 py-2 text-[13.5px] font-bold text-[#cc2222] hover:border-[#cc2222] hover:bg-[#cc2222] hover:text-white"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Delete category</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </SplitTabOverlay>

      {/* Full-Size Masonry Media / Story Selection & Confirmation Overlay */}
      <CategoryMediaAssignOverlay
        open={assignOverlayOpen}
        targetCategory={category}
        scope={scope}
        allScopeCategories={allScopeCategories}
        liveMediaLibrary={liveMediaLibrary}
        liveStoryCatalog={liveStoryCatalog}
        onClose={() => setAssignOverlayOpen(false)}
        onConfirmAssign={handleConfirmAssign}
      />
    </>
  )
}
