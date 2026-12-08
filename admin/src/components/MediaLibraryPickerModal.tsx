import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Check, Images, RotateCcw, Search, X } from 'lucide-react'
import { ShimmerImage } from '@brightstart/ui'
import type { LinkedCategoryItem } from '@/modules/gallery/galleryCategoriesData'

interface MediaLibraryPickerModalProps {
  open: boolean
  mode: 'single' | 'multiple'
  title: string
  subtitle?: string
  mediaLibrary: LinkedCategoryItem[]
  /** Optional currently-selected URL or objectKey to pre-highlight in single mode. */
  currentValue?: string | null
  confirmLabel?: string
  onClose: () => void
  onSelect: (items: LinkedCategoryItem[]) => void
}

/**
 * Shared Media Library Picker modal used across Stories and Directory (Schools, Districts, Partners).
 * Enforces selecting existing Media Library image assets rather than uploading duplicates.
 */
export function MediaLibraryPickerModal({
  open,
  mode,
  title,
  subtitle,
  mediaLibrary,
  currentValue,
  confirmLabel,
  onClose,
  onSelect,
}: MediaLibraryPickerModalProps) {
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const imageAssets = useMemo(
    () => mediaLibrary.filter((item) => item.mediaType !== 'video'),
    [mediaLibrary],
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return imageAssets
    return imageAssets.filter((p) =>
      `${p.title} ${p.schoolName ?? ''} ${p.districtShort} ${p.summary}`
        .toLowerCase()
        .includes(q),
    )
  }, [imageAssets, search])

  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        setSelectedIds([])
        setSearch('')
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      window.removeEventListener('keydown', onKeyDown, true)
      document.body.style.overflow = prevOverflow
    }
  }, [open, onClose])

  if (!open) return null

  function toggleItem(id: string) {
    if (mode === 'single') {
      setSelectedIds((prev) => (prev[0] === id ? [] : [id]))
      return
    }
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  function handleConfirm() {
    if (selectedIds.length === 0) return
    const chosen = selectedIds
      .map((id) => imageAssets.find((item) => item.id === id))
      .filter((item): item is LinkedCategoryItem => Boolean(item))
    if (chosen.length === 0) return
    setSelectedIds([])
    setSearch('')
    onSelect(chosen)
  }

  function handleClose() {
    setSelectedIds([])
    setSearch('')
    onClose()
  }

  const resolvedConfirmLabel =
    confirmLabel ??
    (mode === 'single'
      ? 'Use Selected Photo'
      : `Add Selected (${selectedIds.length})`)

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={handleClose}
      className="bs-overlay-enter fixed inset-0 z-[80] flex items-end justify-center bg-[#0b1220]/60 backdrop-blur-[3px] sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bs-responsive-sheet flex h-[90dvh] w-full max-w-[1080px] flex-col overflow-hidden rounded-t-[24px] bg-white shadow-2xl sm:h-[84vh] sm:rounded-[24px]"
      >
        {/* Header */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#eff1f5] px-5 py-3.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-heading text-[16px] font-bold text-[#17243a]">{title}</h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#eff4fb] px-2.5 py-0.5 text-[11.5px] font-bold text-[#28458b]">
                <Images className="h-3 w-3" />
                <span>Media Library ({imageAssets.length})</span>
              </span>
            </div>
            {subtitle && <p className="mt-0.5 text-[12.5px] text-[#64748b]">{subtitle}</p>}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative w-[200px] sm:w-[260px]">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#94a3b8]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Media Library..."
                className="h-9 w-full rounded-full border border-[#dce3ee] bg-[#fafbfd] pr-3 pl-8.5 text-[13px] text-[#17243a] outline-none transition-colors placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white"
              />
            </div>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close Media Library picker"
              className="bs-tactile inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#e2e8f0] text-[#475569] hover:border-[#cc2222] hover:bg-[#cc2222] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Image Grid */}
        <div className="min-h-0 flex-1 overflow-y-auto bg-[#fafbfd] p-4 sm:p-5">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eff4fb] text-[#28458b]">
                <Images className="h-6 w-6" />
              </span>
              <p className="mt-3 font-heading text-[15px] font-bold text-[#17243a]">
                No matching photos in Media Library
              </p>
              <p className="mt-1 max-w-sm text-[13.5px] text-[#64748b]">
                Try a different search or upload new photos to the Media Library first.
              </p>
              <Link
                to="/gallery/upload"
                onClick={handleClose}
                className="bs-tactile mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#28458b] px-4 py-2 font-heading text-[13px] font-bold text-white hover:bg-[#17243a]"
              >
                <span>Go to Upload Media</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {filtered.map((item) => {
                const isSelected = selectedIds.includes(item.id)
                const isCurrent =
                  Boolean(currentValue) &&
                  (item.thumbnail === currentValue || item.objectKey === currentValue)

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    aria-pressed={isSelected}
                    className={`bs-tactile group flex flex-col overflow-hidden rounded-[14px] border bg-white text-left ${
                      isSelected
                        ? 'border-[#28458b] ring-2 ring-[#28458b]/25'
                        : 'border-[#e5e9f0] hover:border-[#28458b]/45'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#eef2f6]">
                      <ShimmerImage
                        src={item.thumbnail}
                        alt={item.title}
                        toneKey={`media-picker-${item.id}`}
                        className="h-full w-full object-cover"
                      />
                      {isCurrent && !isSelected && (
                        <span className="absolute top-1.5 left-1.5 rounded-full bg-[#17243a]/85 px-2 py-0.5 text-[10px] font-bold text-white">
                          Current
                        </span>
                      )}
                      <span
                        className={`absolute top-1.5 right-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                          isSelected
                            ? 'border-white bg-[#28458b] text-white'
                            : 'border-white/90 bg-white/85 text-transparent'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                      </span>
                    </div>
                    <div className="p-2">
                      <p className="truncate font-heading text-[11.5px] font-bold text-[#17243a]">
                        {item.hasTitle !== false ? item.title : 'Untitled'}
                      </p>
                      <p className="truncate text-[10.5px] text-[#64748b]">
                        {item.schoolName || item.districtShort || 'Western Region'}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#eff1f5] bg-white px-5 py-3">
          <div className="flex flex-wrap items-center gap-3 text-[13px] text-[#64748b]">
            <span>
              <strong className="text-[#17243a]">{selectedIds.length}</strong> selected
            </span>
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#64748b] hover:text-[#17243a]"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Clear</span>
              </button>
            )}
            <Link
              to="/gallery/upload"
              onClick={handleClose}
              className="hidden items-center gap-1 text-[12.5px] font-semibold text-[#28458b] hover:underline sm:inline-flex"
            >
              <span>Need a new photo? Upload to Media Library</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="bs-tactile rounded-full border border-[#dce3ee] bg-white px-4 py-2 text-[13px] font-semibold text-[#475569] hover:text-[#17243a]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={selectedIds.length === 0}
              className="bs-tactile inline-flex items-center gap-1.5 rounded-full bg-[#28458b] px-5 py-2 font-heading text-[13px] font-bold text-white hover:bg-[#17243a] disabled:cursor-not-allowed disabled:bg-[#cbd5e1] disabled:text-[#64748b]"
            >
              <Check className="h-3.5 w-3.5" />
              <span>{resolvedConfirmLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
