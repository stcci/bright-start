import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Images, Loader2, Trash2, Upload, X } from 'lucide-react'
import { ShimmerImage } from '@brightstart/ui'
import { api } from '@/api'
import { MediaLibraryPickerModal } from '@/components/MediaLibraryPickerModal'
import type { LinkedCategoryItem } from '@/modules/gallery/galleryCategoriesData'

interface DirectoryModalProps {
  open: boolean
  kicker: string
  title: string
  subtitle?: string
  busy?: boolean
  onClose: () => void
  children: ReactNode
}

export function DirectoryModal({
  open,
  kicker,
  title,
  subtitle,
  busy = false,
  onClose,
  children,
}: DirectoryModalProps) {
  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [open, busy, onClose])

  if (!open) return null

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="directory-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
    >
      <div
        aria-hidden="true"
        onClick={() => {
          if (!busy) onClose()
        }}
        className="bs-overlay-enter fixed inset-0 bg-[#0b1220]/40 backdrop-blur-[2px]"
      />

      <div className="bs-responsive-sheet relative z-10 flex max-h-[92dvh] w-full max-w-[540px] flex-col overflow-hidden rounded-t-[24px] border border-[#e2e8f0] bg-white shadow-[0_32px_80px_-20px_rgba(23,36,58,0.34)] sm:rounded-[22px]">
        <div className="flex items-start justify-between gap-4 border-b border-[#f1f3f6] px-6 py-5">
          <div className="min-w-0">
            <p className="font-heading text-[11.5px] font-extrabold tracking-[0.11em] text-[#28458b] uppercase">
              {kicker}
            </p>
            <h2
              id="directory-modal-title"
              className="mt-0.5 font-heading text-[20px] font-bold tracking-[-0.015em] text-[#17243a]"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-[13.5px] leading-relaxed text-[#64748b]">{subtitle}</p>
            )}
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close dialog"
            className="bs-tactile inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#17243a] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>,
    document.body,
  )
}

function resolveAssetObjectKey(item: LinkedCategoryItem): string {
  if (item.objectKey && item.objectKey.trim().length > 0) {
    return item.objectKey.trim()
  }
  const raw = item.thumbnail.trim()
  try {
    const parsed = new URL(raw)
    const path = parsed.pathname.replace(/^\/+/, '')
    return path.replace(/^brightstart-gallery\//, '')
  } catch {
    return raw.replace(/^\/+/, '')
  }
}

interface DirectoryImageFieldProps {
  label: string
  hint: string
  mediaLibrary: LinkedCategoryItem[]
  imageUrl: string | null
  variant?: 'cover' | 'logo'
  /** Allow optional direct device upload (reserved for official logos/emblems). */
  allowDirectUpload?: boolean
  /** S3 upload folder when allowDirectUpload is enabled. */
  folder?: string
  disabled?: boolean
  onSelected: (objectKey: string, url: string) => void
  onCleared: () => void
}

export function DirectoryImageField({
  label,
  hint,
  mediaLibrary,
  imageUrl,
  variant = 'cover',
  allowDirectUpload = false,
  folder = 'directory',
  disabled = false,
  onSelected,
  onCleared,
}: DirectoryImageFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')

  async function handleFileChange(file: File | null) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setUploadError('Please choose an image file (PNG, JPG, or WebP).')
      return
    }
    setUploadError('')
    setUploading(true)
    try {
      const res = await api.uploadFile(file, folder)
      onSelected(res.objectKey, res.url)
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed. Please try again.')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-[13.5px] font-semibold text-[#17243a]">{label}</span>
        <span className="text-[12px] text-[#64748b]">{hint}</span>
      </div>

      <div className="flex items-center gap-4 rounded-2xl border border-[#e2e8f0] bg-[#fafbfd] p-3.5">
        <div
          className={`relative shrink-0 overflow-hidden rounded-xl border border-[#e2e8f0] bg-white ${
            variant === 'logo' ? 'h-16 w-16 p-1.5' : 'h-16 w-24'
          }`}
        >
          <ShimmerImage
            src={imageUrl ?? ''}
            alt={label}
            fallbackVariant={variant}
            className={
              variant === 'logo'
                ? 'h-full w-full object-contain'
                : 'h-full w-full object-cover'
            }
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={disabled || uploading}
            onClick={() => {
              setUploadError('')
              setPickerOpen(true)
            }}
            className="bs-tactile inline-flex items-center gap-2 rounded-full border border-[#28458b] bg-[#28458b] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-[#17243a] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Images className="h-3.5 w-3.5" />
            <span>{imageUrl ? 'Change from Library' : 'Choose from Library'}</span>
          </button>

          {allowDirectUpload && (
            <>
              <input
                ref={inputRef}
                type="file"
                accept="image/*"
                disabled={disabled || uploading}
                onChange={(e) => {
                  void handleFileChange(e.target.files?.[0] ?? null)
                }}
                className="hidden"
              />

              <button
                type="button"
                disabled={disabled || uploading}
                aria-busy={uploading}
                onClick={() => inputRef.current?.click()}
                className="bs-tactile inline-flex items-center gap-1.5 rounded-full border border-[#dce3ee] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#17243a] hover:border-[#28458b] hover:text-[#28458b] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Uploading…</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload file</span>
                  </>
                )}
              </button>
            </>
          )}

          {imageUrl && (
            <button
              type="button"
              disabled={disabled || uploading}
              onClick={onCleared}
              className="bs-tactile inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-semibold text-[#64748b] hover:bg-[#fef2f2] hover:text-[#cc2222] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Remove</span>
            </button>
          )}
        </div>
      </div>

      {uploadError && (
        <p className="mt-1.5 text-[12.5px] font-semibold text-[#cc2222]">{uploadError}</p>
      )}

      <MediaLibraryPickerModal
        open={pickerOpen}
        mode="single"
        title={`Choose ${label}`}
        subtitle="Select an existing photo from the BrightStart Media Library."
        mediaLibrary={mediaLibrary}
        currentValue={imageUrl}
        confirmLabel={variant === 'logo' ? 'Use Selected Image' : 'Use Selected Photo'}
        onClose={() => setPickerOpen(false)}
        onSelect={(items) => {
          const picked = items[0]
          if (picked) {
            onSelected(resolveAssetObjectKey(picked), picked.thumbnail)
          }
          setPickerOpen(false)
        }}
      />
    </div>
  )
}
