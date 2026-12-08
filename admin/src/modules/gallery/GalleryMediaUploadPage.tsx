import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, useOutletContext } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  Check,
  CloudUpload,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Plus,
  RotateCcw,
  Settings,
  Settings2,
  Tag,
  Trash2,
  X,
} from 'lucide-react'
import { ConfirmationModal, SelectDropdown, ShimmerImage } from '@brightstart/ui'
import { api } from '@/api'
import type { AdminOutletContext, UploadedMediaSubmission } from '@/components/AdminLayout'
import {
  formatFileSize,
  getDistrictForSchool,
  PARTNER_SCHOOL_GROUPS,
  type CategoryRecord,
  type LinkedCategoryItem,
  type MediaVisibility,
} from '@/modules/gallery/galleryCategoriesData'
import { persistLocalUploadFile } from '@/modules/gallery/localGallerySync'

interface QueuedUploadFile {
  id: string
  file: File
  previewUrl: string
  mediaType: 'image' | 'video'
  fileSizeLabel: string
  duration?: string
  detailsCustomized: boolean
  title: string
  summary: string
  schoolOverride: string
  categoryOverride: string
  categoryIdsOverride?: string[]
  primaryCategoryIdOverride?: string | null
  visibilityOverride: '' | MediaVisibility
  /** undefined = use batch default, null = cleared / no date, string = custom YYYY-MM-DD */
  dateOverride?: string | null
  /** Populated when this file failed during the last batch upload attempt */
  uploadError?: string
}

interface UploadSessionState {
  total: number
  succeeded: number
  failed: number
  completed: number
  percentage: number
  currentFileName: string
  phase: 'uploading' | 'complete'
}

interface BatchDefaultsSnapshot {
  schoolName: string
  districtShort: string
  defaultCategoryId: string
  defaultCategoryIds: string[]
  defaultPrimaryCategoryId: string | null
  captureDate: string | null
  visibility: MediaVisibility
}

const MAX_FILE_BYTES = 50 * 1024 * 1024 // 50 MB

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.round(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

function readVideoDuration(url: string): Promise<string | undefined> {
  return new Promise((resolve) => {
    const video = document.createElement('video')
    video.preload = 'metadata'
    video.onloadedmetadata = () => {
      resolve(formatDuration(video.duration))
    }
    video.onerror = () => resolve(undefined)
    video.src = url
  })
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

/**
 * Validates and uploads a single queued file.
 * Replace the body with the real multipart/presigned upload call when connecting the backend API.
 */
async function uploadQueuedMediaFile(entry: QueuedUploadFile, stepDelayMs: number): Promise<void> {
  if (entry.file.size <= 0) {
    throw new Error('File is empty (0 bytes) and cannot be uploaded.')
  }
  try {
    await entry.file.slice(0, 1).arrayBuffer()
  } catch {
    throw new Error('File could not be read from your device.')
  }
  await waitMs(stepDelayMs)
}

export function GalleryMediaUploadPage() {
  const navigate = useNavigate()
  const { galleryCategories, addUploadedMedia } = useOutletContext<AdminOutletContext>()

  const [queue, setQueue] = useState<QueuedUploadFile[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [validationError, setValidationError] = useState('')

  // Collapsible right-hand Batch Tools drawer (starts hidden on empty canvas, opens cleanly on demand or toggle)
  const [toolsOpen, setToolsOpen] = useState(false)
  const [settingsItemId, setSettingsItemId] = useState<string | null>(null)

  // Batch defaults
  const [schoolName, setSchoolName] = useState<string>('')
  const [defaultCategoryId, setDefaultCategoryId] = useState<string>('')
  const [defaultCategoryIds, setDefaultCategoryIds] = useState<string[]>([])
  const [defaultPrimaryCategoryId, setDefaultPrimaryCategoryId] = useState<string | null>(null)
  const [captureDate, setCaptureDate] = useState<string | null>(null)
  const [visibility, setVisibility] = useState<MediaVisibility>('public')

  // Full-screen batch upload progress session
  const [uploadSession, setUploadSession] = useState<UploadSessionState | null>(null)
  const [clearQueueConfirmOpen, setClearQueueConfirmOpen] = useState(false)
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false)
  const isUploading = uploadSession !== null

  const fileInputRef = useRef<HTMLInputElement>(null)
  const createdUrlsRef = useRef<string[]>([])
  const committedUrlsRef = useRef<Set<string>>(new Set())
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    const trackedUrls = createdUrlsRef.current
    const committedUrls = committedUrlsRef.current
    return () => {
      mountedRef.current = false
      for (const url of trackedUrls) {
        if (!committedUrls.has(url)) {
          URL.revokeObjectURL(url)
        }
      }
    }
  }, [])

  const derivedDistrictShort = getDistrictForSchool(schoolName)

  const batchDefaults: BatchDefaultsSnapshot = {
    schoolName,
    districtShort: derivedDistrictShort,
    defaultCategoryId,
    defaultCategoryIds,
    defaultPrimaryCategoryId,
    captureDate,
    visibility,
  }

  const editingEntry =
    settingsItemId !== null ? (queue.find((q) => q.id === settingsItemId) ?? null) : null

  async function ingestFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList)
    if (files.length === 0) return

    const errors: string[] = []
    const accepted: QueuedUploadFile[] = []

    for (const file of files) {
      const isImage = file.type.startsWith('image/')
      const isVideo = file.type.startsWith('video/')
      if (!isImage && !isVideo) {
        errors.push(`"${file.name}" is not a supported image or video file.`)
        continue
      }
      if (file.size > MAX_FILE_BYTES) {
        errors.push(`"${file.name}" exceeds the 50 MB size limit.`)
        continue
      }

      const previewUrl = URL.createObjectURL(file)
      createdUrlsRef.current.push(previewUrl)
      const mediaType: 'image' | 'video' = isVideo ? 'video' : 'image'
      const duration = isVideo ? await readVideoDuration(previewUrl) : undefined

      accepted.push({
        id: `upload-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl,
        mediaType,
        fileSizeLabel: formatFileSize(file.size),
        duration,
        detailsCustomized: false,
        title: '',
        summary: '',
        schoolOverride: '',
        categoryOverride: '',
        visibilityOverride: '',
        dateOverride: undefined,
      })
    }

    setValidationError(errors.length > 0 ? errors[0] : '')
    if (accepted.length > 0) {
      setQueue((prev) => [...prev, ...accepted])
    }
  }

  function handleFileInputChange(e: ChangeEvent<HTMLInputElement>) {
    if (e.target.files) {
      void ingestFiles(e.target.files)
    }
    e.target.value = ''
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragging(false)
    if (isUploading) return
    if (e.dataTransfer.files?.length) {
      void ingestFiles(e.dataTransfer.files)
    }
  }

  function updateQueuedItem(id: string, patch: Partial<QueuedUploadFile>) {
    setQueue((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }

  function removeQueuedItem(id: string) {
    setQueue((prev) => {
      const target = prev.find((i) => i.id === id)
      if (target) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((i) => i.id !== id)
    })
    if (settingsItemId === id) setSettingsItemId(null)
  }

  function clearQueue() {
    setQueue((prev) => {
      for (const item of prev) {
        URL.revokeObjectURL(item.previewUrl)
      }
      return []
    })
    setSettingsItemId(null)
    setValidationError('')
  }

  function resolveEffective(entry: QueuedUploadFile) {
    const effectiveSchool =
      entry.schoolOverride === '__none__' ? '' : entry.schoolOverride || schoolName
    const effectiveDistrict = getDistrictForSchool(effectiveSchool)

    let effectiveCatIds: string[] = []
    let effectivePrimaryId: string | null = null

    if (entry.categoryIdsOverride !== undefined) {
      effectiveCatIds = entry.categoryIdsOverride
      effectivePrimaryId =
        entry.primaryCategoryIdOverride ?? effectiveCatIds[0] ?? null
    } else if (entry.categoryOverride === '__untagged__') {
      effectiveCatIds = []
      effectivePrimaryId = null
    } else if (entry.categoryOverride) {
      effectiveCatIds = [entry.categoryOverride]
      effectivePrimaryId = entry.categoryOverride
    } else {
      effectiveCatIds =
        defaultCategoryIds.length > 0
          ? defaultCategoryIds
          : defaultCategoryId
            ? [defaultCategoryId]
            : []
      effectivePrimaryId =
        defaultPrimaryCategoryId ?? effectiveCatIds[0] ?? null
    }

    const effectiveCat = galleryCategories.find((c) => c.id === effectivePrimaryId) ?? null
    const effectiveVisibility: MediaVisibility = entry.visibilityOverride || visibility
    const effectiveDate = entry.dateOverride !== undefined ? entry.dateOverride : captureDate

    return {
      effectiveDistrict,
      effectiveSchool,
      effectiveCatId: effectivePrimaryId,
      effectiveCatIds,
      effectivePrimaryId,
      effectiveCat,
      effectiveVisibility,
      effectiveDate,
    }
  }

  async function handleStartUpload() {
    if (queue.length === 0 || isUploading) return

    const snapshot = queue.map((item) => ({ ...item, uploadError: undefined }))
    const total = snapshot.length
    const stepDelayMs = total > 8 ? 130 : 280

    setSettingsItemId(null)
    setValidationError('')
    setUploadSession({
      total,
      succeeded: 0,
      failed: 0,
      completed: 0,
      percentage: 0,
      currentFileName: snapshot[0].file.name,
      phase: 'uploading',
    })

    const succeededSubmissions: UploadedMediaSubmission[] = []
    const failedItems: QueuedUploadFile[] = []
    let succeededCount = 0
    let failedCount = 0

    for (let idx = 0; idx < snapshot.length; idx += 1) {
      if (!mountedRef.current) return
      const entry = snapshot[idx]

      setUploadSession({
        total,
        succeeded: succeededCount,
        failed: failedCount,
        completed: idx,
        percentage: Math.round((succeededCount / total) * 100),
        currentFileName: entry.file.name,
        phase: 'uploading',
      })

      try {
        const uploadViaApi = async () => {
          try {
            return await api.uploadFile(entry.file, 'media')
          } catch {
            const localUrl = await persistLocalUploadFile(entry.file)
            return localUrl ? { url: localUrl, objectKey: localUrl } : null
          }
        }
        const [uploaded] = await Promise.all([
          uploadViaApi(),
          uploadQueuedMediaFile(entry, stepDelayMs),
        ])
        if (!mountedRef.current) return

        const persistedUrl = uploaded?.url ?? null
        const mediaUrl = persistedUrl ?? entry.previewUrl
        const trimmedTitle = entry.title.trim()
        const hasTitle = trimmedTitle.length > 0
        const {
          effectiveDistrict,
          effectiveSchool,
          effectiveCatIds,
          effectivePrimaryId,
          effectiveCat,
          effectiveVisibility,
          effectiveDate,
        } = resolveEffective(entry)

        const fallbackName =
          effectiveSchool ||
          entry.file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ') ||
          'Gallery Upload'

        const subtitleParts = [
          effectiveDistrict,
          effectiveCat ? effectiveCat.name : effectiveSchool ? 'Partner School' : 'Media Library',
        ].filter(Boolean)

        const item: LinkedCategoryItem = {
          id: `media-${Date.now()}-${idx}`,
          title: hasTitle ? trimmedTitle : fallbackName,
          hasTitle,
          schoolName: effectiveSchool || undefined,
          subtitle: subtitleParts.join(' • '),
          districtShort: effectiveDistrict,
          date: effectiveDate ?? '',
          thumbnail: mediaUrl,
          videoUrl: entry.mediaType === 'video' ? mediaUrl : undefined,
          mediaType: entry.mediaType,
          duration: entry.duration,
          visibility: effectiveVisibility,
          fileSizeBytes: entry.file.size,
          fileSizeLabel: entry.fileSizeLabel,
          aspectClass: idx % 3 === 1 ? 'aspect-[4/5]' : 'aspect-[4/3]',
          categoryIds: effectiveCatIds,
          primaryCategoryId: effectivePrimaryId,
          summary:
            entry.summary.trim() ||
            (effectiveSchool
              ? `Uploaded field ${entry.mediaType === 'video' ? 'video' : 'photo'} from ${effectiveSchool} (${effectiveDistrict}).`
              : `Uploaded Bright Start ${entry.mediaType === 'video' ? 'video clip' : 'photograph'}.`),
        }

        if (!persistedUrl) {
          committedUrlsRef.current.add(entry.previewUrl)
        }
        succeededSubmissions.push({
          item,
          objectKey: uploaded?.objectKey,
          categoryId: effectivePrimaryId,
          categoryIds: effectiveCatIds,
        })
        succeededCount += 1
      } catch (err) {
        if (!mountedRef.current) return
        const message = err instanceof Error ? err.message : 'Upload failed.'
        failedItems.push({ ...entry, uploadError: message })
        failedCount += 1
      }

      if (!mountedRef.current) return
      setUploadSession({
        total,
        succeeded: succeededCount,
        failed: failedCount,
        completed: idx + 1,
        percentage: Math.round((succeededCount / total) * 100),
        currentFileName: entry.file.name,
        phase: idx + 1 === total ? 'complete' : 'uploading',
      })
    }

    if (!mountedRef.current) return

    if (succeededSubmissions.length > 0) {
      addUploadedMedia(succeededSubmissions)
    }

    // Hold briefly so the user sees the 100% completed state (or settled partial outcome)
    await waitMs(failedItems.length === 0 ? 650 : 900)
    if (!mountedRef.current) return

    if (failedItems.length === 0) {
      navigate('/gallery', {
        replace: true,
        state: { uploadedCount: succeededSubmissions.length },
      })
      return
    }

    // Return to upload page with ONLY the files that failed so they can be reviewed & retried
    setUploadSession(null)
    setQueue(failedItems)
    setValidationError(
      succeededSubmissions.length > 0
        ? `${succeededSubmissions.length} uploaded, ${failedItems.length} failed. Only the failed files remain below — review and retry.`
        : `${failedItems.length} ${failedItems.length === 1 ? 'file' : 'files'} could not be uploaded. Review and retry.`,
    )
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        if (!isUploading) setIsDragging(true)
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDragging(false)
      }}
      onDrop={handleDrop}
      className="bs-page-enter flex min-h-dvh flex-col bg-[#f4f7fc]"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Minimal Top Bar Inside the Admin Shell */}
      <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#e2e8f0]/80 bg-[#f4f7fc]/95 px-4 backdrop-blur-xs sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            disabled={isUploading}
            onClick={() => {
              if (queue.length > 0) {
                setLeaveConfirmOpen(true)
              } else {
                navigate('/gallery')
              }
            }}
            className="bs-tactile inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[13.5px] font-semibold text-[#475569] hover:bg-[#f1f5f9] hover:text-[#17243a] disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Media Library</span>
          </button>

          {queue.length > 0 && (
            <span className="rounded-full bg-[#f1f5fb] px-2.5 py-0.5 text-[12px] font-bold text-[#28458b]">
              {queue.length} {queue.length === 1 ? 'file' : 'files'}
            </span>
          )}
        </div>

        {/* Clean Top-Right Controls — Toggle Directly Above Floating Tools Card */}
        <div className="flex shrink-0 items-center gap-2">
          {queue.length > 0 && (
            <>
              <button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="bs-tactile inline-flex h-9 items-center gap-1.5 rounded-full border border-[#e2e8f0] bg-white px-3.5 text-[12.5px] font-semibold text-[#475569] hover:border-[#28458b] hover:text-[#28458b] disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Add files</span>
              </button>

              <button
                type="button"
                disabled={isUploading}
                onClick={() => void handleStartUpload()}
                className="bs-tactile inline-flex h-9 items-center gap-1.5 rounded-full bg-[#28458b] px-4 font-heading text-[13px] font-bold text-white shadow-[0_8px_20px_-8px_rgba(40,69,139,0.5)] hover:bg-[#17243a] disabled:opacity-60"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>{uploadSession.percentage}%</span>
                  </>
                ) : (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Upload ({queue.length})</span>
                  </>
                )}
              </button>
            </>
          )}

          {/* Clear, Self-Explanatory Batch Defaults Toggle Button ("Don't Make Me Think") */}
          <button
            type="button"
            aria-pressed={toolsOpen}
            aria-label={toolsOpen ? 'Hide batch defaults' : 'Open batch defaults'}
            onClick={() => setToolsOpen((prev) => !prev)}
            className={`bs-tactile inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${
              toolsOpen
                ? 'border-[#28458b]/30 bg-[#eff4fb] text-[#28458b] hover:bg-[#e3ecfa]'
                : 'border-[#dce3ee] bg-white text-[#17243a] shadow-[0_2px_8px_-4px_rgba(23,36,58,0.14)] hover:border-[#28458b] hover:text-[#28458b]'
            }`}
          >
            <Settings2 className="h-4 w-4 shrink-0" />
            <span>{toolsOpen ? 'Hide Defaults' : 'Batch Defaults'}</span>
          </button>
        </div>
      </header>

      {/* Main Workspace + Floating Right Collapsible Tools Card */}
      <div className="mx-auto flex min-h-0 w-full max-w-[1440px] flex-1 flex-col items-start px-4 py-6 sm:px-6 lg:flex-row">
        {/* Main Canvas */}
        <section className="order-2 flex min-h-full w-full min-w-0 flex-1 flex-col lg:order-1">
          {validationError && (
            <div className="mx-auto mb-4 flex w-full max-w-[680px] items-center justify-between gap-2 rounded-2xl border border-[#fecaca] bg-[#fef2f2] px-4 py-2.5 text-[13px] font-semibold text-[#cc2222]">
              <span className="inline-flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{validationError}</span>
              </span>
              <button
                type="button"
                onClick={() => setValidationError('')}
                aria-label="Dismiss error"
                className="rounded-full p-1 hover:bg-[#cc2222]/10"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {queue.length === 0 ? (
            /* Clean, Simple Media Upload Dropzone (Not a Chat UI) */
            <div className="mx-auto flex w-full max-w-[580px] flex-1 flex-col items-center justify-center py-8 sm:py-14">
              <div
                onClick={() => {
                  if (!isUploading) fileInputRef.current?.click()
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !isUploading) {
                    e.preventDefault()
                    fileInputRef.current?.click()
                  }
                }}
                className={`flex w-full cursor-pointer flex-col items-center rounded-[26px] border-2 border-dashed px-6 py-14 text-center transition-all duration-200 sm:px-10 sm:py-16 ${
                  isDragging
                    ? 'scale-[1.01] border-[#28458b] bg-[#eff4fb] ring-4 ring-[#28458b]/10'
                    : 'border-[#d6dfec] bg-[#fafbfd]/65 hover:border-[#28458b]/55 hover:bg-[#f6f9fe]'
                }`}
              >
                <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#28458b] shadow-[0_8px_22px_-12px_rgba(40,69,139,0.35)] ring-1 ring-[#e5ebf5]">
                  <CloudUpload className="h-7 w-7" />
                </span>

                <h1 className="mt-5 font-heading text-[21px] font-bold tracking-[-0.015em] text-[#17243a] sm:text-[23px]">
                  {isDragging ? 'Drop files to add them' : 'Upload photos & videos'}
                </h1>

                <p className="mt-1.5 max-w-sm text-[14px] leading-relaxed text-[#64748b]">
                  Drag and drop files here, or browse from your device to queue a single file or a
                  full batch.
                </p>

                <span className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-[#28458b] px-5 py-2.5 font-heading text-[13.5px] font-bold text-white shadow-[0_10px_24px_-10px_rgba(40,69,139,0.55)] transition-colors hover:bg-[#17243a]">
                  <Plus className="h-4 w-4" />
                  <span>Choose Files</span>
                </span>

                <p className="mt-5 text-[12px] font-medium text-[#94a3b8]">
                  JPG · PNG · WebP · MP4 · MOV · WebM · Up to 50 MB each
                </p>
              </div>
            </div>
          ) : (
            /* Clean Compact Media Grid */
            <div className="w-full space-y-4 pt-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[13px] font-medium text-[#94a3b8]">
                  Click the gear icon on any card to customize its details.
                </p>

                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => setClearQueueConfirmOpen(true)}
                  className="bs-tactile rounded-full px-3 py-1 text-[12.5px] font-semibold text-[#cc2222] hover:bg-[#fef2f2] disabled:opacity-40"
                >
                  Clear all
                </button>
              </div>

              <div
                className={`gap-3 transition-all ${
                  toolsOpen
                    ? 'columns-2 sm:columns-3 xl:columns-4'
                    : 'columns-2 sm:columns-3 md:columns-4 lg:columns-5 xl:columns-6'
                }`}
              >
                {queue.map((entry) => {
                  const {
                    effectiveDistrict,
                    effectiveSchool,
                    effectiveCat,
                    effectiveCatIds,
                    effectiveVisibility,
                    effectiveDate,
                  } = resolveEffective(entry)
                  const isPublic = effectiveVisibility !== 'private'
                  const hasDetails = entry.detailsCustomized

                  return (
                    <article
                      key={entry.id}
                      className={`group mb-3 inline-block w-full break-inside-avoid overflow-hidden rounded-[18px] border bg-white align-top shadow-[0_6px_18px_-14px_rgba(15,23,42,0.18)] transition-all duration-150 ${
                        entry.uploadError
                          ? 'border-[#fca5a5] ring-2 ring-[#fecaca]/60'
                          : 'border-[#e5e9f0] hover:border-[#28458b]/45'
                      }`}
                    >
                      <div
                        className={`relative w-full overflow-hidden ${
                          entry.mediaType === 'video' ? 'aspect-[4/3] bg-[#0f172a]' : 'bg-[#f4f6fa]'
                        }`}
                      >
                        {entry.mediaType === 'video' ? (
                          <video
                            src={entry.previewUrl}
                            muted
                            playsInline
                            className="block h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <ShimmerImage
                            src={entry.previewUrl}
                            alt={entry.title || entry.file.name}
                            toneKey={entry.id}
                            wrapperClassName="relative block w-full overflow-hidden"
                            className="block max-h-[340px] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        )}

                        <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-[#0f172a]/76 px-2 py-0.5 text-[10.5px] font-bold text-white backdrop-blur-xs">
                          {entry.mediaType === 'video' ? (
                            <>
                              <Film className="h-3 w-3" />
                              <span>{entry.duration ?? 'Video'}</span>
                            </>
                          ) : (
                            <>
                              <ImageIcon className="h-3 w-3" />
                              <span>Photo</span>
                            </>
                          )}
                        </span>

                        <div className="absolute top-2 right-2 flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isUploading}
                            onClick={() => setSettingsItemId(entry.id)}
                            title={hasDetails ? 'Edit media settings' : 'Set media details'}
                            aria-label={`Settings for ${entry.file.name}`}
                            className={`bs-tactile inline-flex h-7 w-7 items-center justify-center rounded-full shadow-xs backdrop-blur-xs transition-colors disabled:opacity-40 ${
                              hasDetails
                                ? 'bg-[#28458b] text-white hover:bg-[#17243a]'
                                : 'bg-white/92 text-[#17243a] hover:bg-[#28458b] hover:text-white'
                            }`}
                          >
                            <Settings className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={isUploading}
                            onClick={() => removeQueuedItem(entry.id)}
                            title="Remove"
                            aria-label={`Remove ${entry.file.name}`}
                            className="bs-tactile inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/92 text-[#475569] shadow-xs backdrop-blur-xs transition-colors hover:bg-[#cc2222] hover:text-white disabled:opacity-40"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Only Show Details Underneath Once Set via Settings */}
                      {hasDetails && (
                        <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5 p-2.5">
                          <div className="min-w-0 space-y-1">
                            {entry.title.trim() ? (
                              <h4 className="truncate font-heading text-[12.5px] leading-snug font-bold text-[#17243a]">
                                {entry.title.trim()}
                              </h4>
                            ) : (
                              <p className="truncate text-[11px] font-medium italic text-[#94a3b8]">
                                Untitled upload
                              </p>
                            )}

                            {effectiveSchool && (
                              <p className="flex min-w-0 items-center gap-1 text-[11px] font-medium text-[#475569]">
                                <Building2 className="h-3 w-3 shrink-0 text-[#0e6b40]" />
                                <span className="truncate">{effectiveSchool}</span>
                              </p>
                            )}

                            <div className="flex flex-wrap items-center gap-1 pt-0.5">
                              {effectiveCat ? (
                                <>
                                  <span
                                    className="inline-flex max-w-full items-center gap-1 truncate rounded-full border px-2 py-0.5 text-[10px] font-semibold"
                                    style={{
                                      borderColor: `${effectiveCat.color}38`,
                                      backgroundColor: `${effectiveCat.color}12`,
                                      color: effectiveCat.color,
                                    }}
                                  >
                                    <span
                                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                                      style={{ backgroundColor: effectiveCat.color }}
                                    />
                                    <span className="truncate">{effectiveCat.name}</span>
                                  </span>
                                  {effectiveCatIds.length > 1 && (
                                    <span className="inline-flex items-center rounded-full bg-[#f1f5f9] px-1.5 py-0.5 text-[9px] font-bold text-[#475569]">
                                      +{effectiveCatIds.length - 1}
                                    </span>
                                  )}
                                </>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#f1f5f9] px-2 py-0.5 text-[10px] font-semibold text-[#64748b]">
                                  <Tag className="h-2.5 w-2.5" />
                                  <span>Uncategorized</span>
                                </span>
                              )}

                              <span
                                className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                                  isPublic
                                    ? 'bg-[#eaf7f0] text-[#0e6b40]'
                                    : 'bg-[#eff4fb] text-[#28458b]'
                                }`}
                              >
                                {isPublic ? 'Public' : 'Private'}
                              </span>
                            </div>
                          </div>

                          {(effectiveDistrict || effectiveDate) && (
                            <div className="flex items-center justify-between gap-1 border-t border-[#f1f3f6] pt-1.5 text-[10.5px] font-medium text-[#64748b]">
                              {effectiveDistrict ? (
                                <span className="inline-flex min-w-0 items-center gap-0.5 truncate">
                                  <MapPin className="h-2.5 w-2.5 shrink-0 text-[#94a3b8]" />
                                  <span className="truncate">{effectiveDistrict}</span>
                                </span>
                              ) : (
                                <span />
                              )}
                              {effectiveDate && (
                                <span className="shrink-0 text-[#94a3b8]">{effectiveDate}</span>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                      {entry.uploadError && (
                        <div className="flex items-start gap-1.5 border-t border-[#fecaca] bg-[#fef2f2] px-2.5 py-2 text-[11px] leading-snug font-semibold text-[#cc2222]">
                          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span className="min-w-0 break-words">{entry.uploadError}</span>
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>
            </div>
          )}
        </section>

        {/* Right Floating Collapsible Batch Tools Card (Matches Elevated Card Drawer Effect) */}
        <aside
          aria-hidden={!toolsOpen}
          className={`order-1 shrink-0 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:sticky lg:top-20 lg:order-2 ${
            toolsOpen
              ? 'mb-6 max-h-[860px] w-full opacity-100 lg:mb-0 lg:ml-6 lg:w-[330px] xl:w-[350px]'
              : 'pointer-events-none mb-0 max-h-0 w-full overflow-hidden opacity-0 lg:ml-0 lg:w-0 lg:max-h-[860px]'
          }`}
        >
          <div className="rounded-[24px] border border-[#e5e9f0] bg-white p-5 shadow-[0_18px_46px_-18px_rgba(23,36,58,0.18),0_4px_14px_-6px_rgba(23,36,58,0.06)] lg:w-[330px] xl:w-[350px]">
            {/* Compact Drop/Add Trigger inside Floating Card when Files Exist */}
            {queue.length > 0 && (
              <div className="mb-4 border-b border-[#f1f3f6] pb-4">
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="bs-tactile flex w-full items-center justify-between gap-2 rounded-2xl border border-dashed border-[#cbd5e1] bg-[#fafbfd] px-3.5 py-2.5 text-[13px] font-semibold text-[#17243a] hover:border-[#28458b] hover:bg-[#f4f7fd] disabled:opacity-40"
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <CloudUpload className="h-4 w-4 shrink-0 text-[#28458b]" />
                    <span className="truncate">Add more files</span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#eff4fb] px-2.5 py-0.5 text-[11.5px] font-bold text-[#28458b]">
                    <Plus className="h-3 w-3" />
                    <span>Browse</span>
                  </span>
                </button>
              </div>
            )}

            <div className="border-b border-[#f1f3f6] pb-3.5">
              <h2 className="font-heading text-[14.5px] font-bold text-[#17243a]">
                Batch Defaults
              </h2>
              <p className="text-[12px] text-[#64748b]">
                {queue.length > 0
                  ? `Applied to all ${queue.length} ${queue.length === 1 ? 'file' : 'files'}`
                  : 'Default settings for uploads'}
              </p>
            </div>

            <div className="mt-4 space-y-3.5">
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-[#475569]">
                  <Eye className="h-3.5 w-3.5 text-[#0e6b40]" />
                  <span>Visibility</span>
                </p>
                <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-1 text-[12px] font-semibold">
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => setVisibility('public')}
                    className={`bs-tactile inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 ${
                      visibility === 'public'
                        ? 'bg-[#0e6b40] text-white shadow-xs'
                        : 'text-[#64748b] hover:text-[#17243a]'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Public</span>
                  </button>
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => setVisibility('private')}
                    className={`bs-tactile inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 ${
                      visibility === 'private'
                        ? 'bg-[#28458b] text-white shadow-xs'
                        : 'text-[#64748b] hover:text-[#17243a]'
                    }`}
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                    <span>Private</span>
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="upload-batch-school"
                    className="flex items-center gap-1.5 text-[12px] font-semibold text-[#475569]"
                  >
                    <Building2 className="h-3.5 w-3.5 text-[#0e6b40]" />
                    <span>Partner School (Optional)</span>
                  </label>
                  {derivedDistrictShort && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#f1f5fb] px-2 py-0.5 text-[10.5px] font-bold text-[#28458b]">
                      <MapPin className="h-2.5 w-2.5" />
                      <span>{derivedDistrictShort}</span>
                    </span>
                  )}
                </div>
                <SelectDropdown
                  id="upload-batch-school"
                  ariaLabel="Partner School"
                  disabled={isUploading}
                  value={schoolName}
                  onChange={setSchoolName}
                  searchPlaceholder="Search partner schools..."
                  options={[{ value: '', label: 'No specific school' }]}
                  groups={PARTNER_SCHOOL_GROUPS}
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-[12px] font-semibold text-[#475569]">
                    <Tag className="h-3.5 w-3.5 text-[#28458b]" />
                    <span>Categories (Optional)</span>
                  </label>
                  {defaultCategoryIds.length > 0 && (
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => {
                        setDefaultCategoryIds([])
                        setDefaultPrimaryCategoryId(null)
                        setDefaultCategoryId('')
                      }}
                      className="text-[11px] font-semibold text-[#64748b] transition-colors hover:text-[#cc2222]"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div className="space-y-1.5 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-2">
                  {galleryCategories.map((cat) => {
                    const isSelected = defaultCategoryIds.includes(cat.id)
                    const isPrimary = cat.id === defaultPrimaryCategoryId

                    return (
                      <div
                        key={cat.id}
                        onClick={() => {
                          if (isUploading) return
                          if (isSelected) {
                            const next = defaultCategoryIds.filter((id) => id !== cat.id)
                            setDefaultCategoryIds(next)
                            const nextPrimary = isPrimary ? (next[0] ?? null) : defaultPrimaryCategoryId
                            setDefaultPrimaryCategoryId(nextPrimary)
                            setDefaultCategoryId(nextPrimary ?? '')
                          } else {
                            const next = [...defaultCategoryIds, cat.id]
                            setDefaultCategoryIds(next)
                            const nextPrimary = defaultPrimaryCategoryId ?? cat.id
                            setDefaultPrimaryCategoryId(nextPrimary)
                            setDefaultCategoryId(nextPrimary)
                          }
                        }}
                        className={`bs-tactile flex cursor-pointer items-center justify-between gap-2 rounded-lg p-2 text-[12px] transition-colors ${
                          isSelected
                            ? 'border border-[#28458b]/25 bg-white shadow-xs'
                            : 'border border-transparent hover:bg-white'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            disabled={isUploading}
                            onChange={() => {}}
                            className="h-3.5 w-3.5 rounded border-[#cbd5e1] text-[#28458b]"
                          />
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: cat.color }}
                          />
                          <span className="truncate font-medium text-[#17243a]">
                            {cat.name}
                          </span>
                        </div>

                        {isSelected && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="shrink-0"
                          >
                            {isPrimary ? (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#0e6b40]/10 px-1.5 py-0.5 text-[9.5px] font-bold text-[#0e6b40]">
                                <Check className="h-2.5 w-2.5" />
                                <span>Primary</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={isUploading}
                                onClick={() => {
                                  setDefaultPrimaryCategoryId(cat.id)
                                  setDefaultCategoryId(cat.id)
                                }}
                                className="rounded px-1.5 py-0.5 text-[10px] font-medium text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#28458b]"
                              >
                                Set primary
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="upload-batch-date"
                    className="flex items-center gap-1.5 text-[12px] font-semibold text-[#475569]"
                  >
                    <Calendar className="h-3.5 w-3.5 text-[#94a3b8]" />
                    <span>Capture Date (Optional)</span>
                  </label>
                  {captureDate !== null && (
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => setCaptureDate(null)}
                      className="text-[11px] font-semibold text-[#64748b] transition-colors hover:text-[#cc2222]"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <input
                  id="upload-batch-date"
                  type="date"
                  disabled={isUploading}
                  value={captureDate ?? ''}
                  onChange={(e) => setCaptureDate(e.target.value || null)}
                  className="h-10 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3 text-[13px] font-semibold text-[#17243a] outline-none focus:border-[#28458b] focus:bg-white"
                />
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Per-Media Settings Pop-Up */}
      {editingEntry && (
        <QueuedItemSettingsModal
          key={editingEntry.id}
          entry={editingEntry}
          batchDefaults={batchDefaults}
          galleryCategories={galleryCategories}
          onClose={() => setSettingsItemId(null)}
          onSave={(patch) => {
            updateQueuedItem(editingEntry.id, { ...patch, detailsCustomized: true })
            setSettingsItemId(null)
          }}
          onReset={() => {
            updateQueuedItem(editingEntry.id, {
              detailsCustomized: false,
              title: '',
              summary: '',
              schoolOverride: '',
              categoryOverride: '',
              categoryIdsOverride: undefined,
              primaryCategoryIdOverride: undefined,
              visibilityOverride: '',
              dateOverride: undefined,
            })
            setSettingsItemId(null)
          }}
        />
      )}
      {/* Full-Screen Circular Upload Progress Overlay */}
      {uploadSession && <UploadProgressOverlay session={uploadSession} />}

      <ConfirmationModal
        open={clearQueueConfirmOpen}
        variant="danger"
        icon={Trash2}
        title="Clear upload queue?"
        description={`Remove all ${queue.length} queued ${queue.length === 1 ? 'file' : 'files'} and any customized details?`}
        confirmLabel="Clear all"
        cancelLabel="Cancel"
        onConfirm={() => {
          clearQueue()
          setClearQueueConfirmOpen(false)
        }}
        onClose={() => setClearQueueConfirmOpen(false)}
      />

      <ConfirmationModal
        open={leaveConfirmOpen}
        variant="discard"
        title="Discard queued uploads?"
        description={`You have ${queue.length} ${queue.length === 1 ? 'file' : 'files'} waiting to be uploaded. Leaving now will discard the queue.`}
        confirmLabel="Leave page"
        cancelLabel="Stay here"
        onConfirm={() => {
          setLeaveConfirmOpen(false)
          navigate('/gallery')
        }}
        onClose={() => setLeaveConfirmOpen(false)}
      />
    </div>
  )
}

function UploadProgressOverlay({ session }: { session: UploadSessionState }) {
  const radius = 52
  const outerRadius = 61
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - session.percentage / 100)
  const isComplete = session.phase === 'complete'
  const allSucceeded = isComplete && session.failed === 0
  const hasFailures = isComplete && session.failed > 0

  const strokeColor = allSucceeded ? '#0e6b40' : hasFailures ? '#e58d0b' : '#28458b'

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-live="polite"
      aria-label="Uploading gallery media"
      className="bs-overlay-enter fixed inset-0 z-[100] flex items-center justify-center bg-white/92 p-6 backdrop-blur-md"
    >
      <div className="w-full max-w-[360px] text-center">
        {/* Dual-ring Circular Progress Indicator */}
        <div className="relative mx-auto flex h-[144px] w-[144px] items-center justify-center">
          {/* Spinning Orbital Loader Ring while Upload Is In Progress */}
          {!isComplete && (
            <svg
              viewBox="0 0 144 144"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full animate-spin"
              style={{ animationDuration: '1.15s' }}
            >
              <circle
                cx="72"
                cy="72"
                r={outerRadius}
                fill="none"
                stroke="#f08a18"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray="62 325"
                opacity="0.82"
              />
            </svg>
          )}

          {/* Main Progress Circle + Percentage Arc */}
          <svg viewBox="0 0 144 144" aria-hidden="true" className="h-full w-full -rotate-90">
            <circle
              cx="72"
              cy="72"
              r={radius}
              fill="none"
              stroke="#e8edf8"
              strokeWidth="8"
            />
            <circle
              cx="72"
              cy="72"
              r={radius}
              fill="none"
              stroke={strokeColor}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset,stroke] duration-300 ease-out"
            />
          </svg>

          {/* Center Live Percentage Readout */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {allSucceeded ? (
              <span className="inline-flex items-center gap-1 font-heading text-[30px] leading-none font-extrabold text-[#0e6b40] tabular-nums">
                100%
              </span>
            ) : (
              <span className="font-heading text-[30px] leading-none font-extrabold text-[#17243a] tabular-nums">
                {session.percentage}%
              </span>
            )}
            <span className="mt-1 text-[11px] font-bold tracking-[0.06em] text-[#64748b] uppercase">
              {allSucceeded ? 'Complete' : hasFailures ? 'Attention' : 'Succeeded'}
            </span>
          </div>
        </div>

        <h2 className="mt-6 font-heading text-[19px] font-bold tracking-[-0.01em] text-[#17243a]">
          {allSucceeded
            ? 'All files uploaded'
            : hasFailures
              ? 'Some files could not upload'
              : 'Uploading your media…'}
        </h2>

        <p className="mt-1.5 text-[13.5px] font-medium text-[#475569] tabular-nums">
          <span className="font-bold text-[#0e6b40]">{session.succeeded}</span> of{' '}
          <span className="font-semibold text-[#17243a]">{session.total}</span>{' '}
          {session.total === 1 ? 'file' : 'files'} succeeded
          {session.failed > 0 && (
            <span className="font-bold text-[#cc2222]"> · {session.failed} failed</span>
          )}
        </p>

        {!isComplete ? (
          <div className="mt-4 inline-flex max-w-full items-center gap-2 rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-1.5 text-[12px] font-semibold text-[#475569]">
            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#28458b]" />
            <span className="truncate">{session.currentFileName}</span>
          </div>
        ) : allSucceeded ? (
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#eaf7f0] px-3.5 py-1.5 text-[12px] font-bold text-[#0e6b40]">
            <Check className="h-3.5 w-3.5" />
            <span>Opening Media Library…</span>
          </div>
        ) : (
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#fef2f2] px-3.5 py-1.5 text-[12px] font-bold text-[#cc2222]">
            <AlertCircle className="h-3.5 w-3.5" />
            <span>Returning failed items to queue…</span>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}

function QueuedItemSettingsModal({
  entry,
  batchDefaults,
  galleryCategories,
  onClose,
  onSave,
  onReset,
}: {
  entry: QueuedUploadFile
  batchDefaults: BatchDefaultsSnapshot
  galleryCategories: CategoryRecord[]
  onClose: () => void
  onSave: (
    patch: Pick<
      QueuedUploadFile,
      | 'title'
      | 'summary'
      | 'schoolOverride'
      | 'categoryOverride'
      | 'categoryIdsOverride'
      | 'primaryCategoryIdOverride'
      | 'visibilityOverride'
      | 'dateOverride'
    >,
  ) => void
  onReset: () => void
}) {
  const [title, setTitle] = useState(entry.title)
  const [summary, setSummary] = useState(entry.summary)
  const [schoolOverride, setSchoolOverride] = useState(entry.schoolOverride)

  const isCustomCategoriesInitial =
    entry.categoryIdsOverride !== undefined ||
    (Boolean(entry.categoryOverride) && entry.categoryOverride !== '')

  const [useCustomCategories, setUseCustomCategories] = useState(isCustomCategoriesInitial)

  const initialCatIds: string[] = useMemo(() => {
    if (entry.categoryIdsOverride !== undefined) return entry.categoryIdsOverride
    if (entry.categoryOverride === '__untagged__') return []
    if (entry.categoryOverride) return [entry.categoryOverride]
    if (batchDefaults.defaultCategoryIds.length > 0) return batchDefaults.defaultCategoryIds
    if (batchDefaults.defaultCategoryId) return [batchDefaults.defaultCategoryId]
    return []
  }, [entry.categoryIdsOverride, entry.categoryOverride, batchDefaults.defaultCategoryIds, batchDefaults.defaultCategoryId])

  const initialPrimaryId: string | null = useMemo(() => {
    if (entry.primaryCategoryIdOverride !== undefined) return entry.primaryCategoryIdOverride
    if (entry.categoryOverride === '__untagged__') return null
    if (entry.categoryOverride) return entry.categoryOverride
    if (batchDefaults.defaultPrimaryCategoryId) return batchDefaults.defaultPrimaryCategoryId
    return initialCatIds[0] ?? null
  }, [entry.primaryCategoryIdOverride, entry.categoryOverride, batchDefaults.defaultPrimaryCategoryId, initialCatIds])

  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(initialCatIds)
  const [primaryCatId, setPrimaryCatId] = useState<string | null>(initialPrimaryId)

  const [visibilityOverride, setVisibilityOverride] = useState<'' | MediaVisibility>(
    entry.visibilityOverride,
  )
  const [dateOverride, setDateOverride] = useState<string | null | undefined>(entry.dateOverride)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const effectiveSchool =
    schoolOverride === '__none__' ? '' : schoolOverride || batchDefaults.schoolName
  const derivedDistrict = getDistrictForSchool(effectiveSchool)
  const effectiveDateValue = dateOverride !== undefined ? dateOverride : batchDefaults.captureDate

  function handleToggleCategory(catId: string) {
    setSelectedCategoryIds((prev) => {
      const exists = prev.includes(catId)
      if (exists) {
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

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    onSave({
      title,
      summary,
      schoolOverride,
      categoryOverride: useCustomCategories ? (selectedCategoryIds[0] ?? '__untagged__') : '',
      categoryIdsOverride: useCustomCategories ? selectedCategoryIds : undefined,
      primaryCategoryIdOverride: useCustomCategories ? primaryCatId : undefined,
      visibilityOverride,
      dateOverride,
    })
  }

  const batchAssignedCats = useMemo(() => {
    const ids =
      batchDefaults.defaultCategoryIds.length > 0
        ? batchDefaults.defaultCategoryIds
        : batchDefaults.defaultCategoryId
          ? [batchDefaults.defaultCategoryId]
          : []
    return ids
      .map((id) => galleryCategories.find((c) => c.id === id))
      .filter((c): c is CategoryRecord => Boolean(c))
  }, [batchDefaults.defaultCategoryIds, batchDefaults.defaultCategoryId, galleryCategories])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Media settings for ${entry.file.name}`}
      className="bs-overlay-enter fixed inset-0 z-[80] flex items-end justify-center bg-[#0b1220]/55 p-0 backdrop-blur-[3px] sm:items-center sm:p-4"
    >
      <div className="bs-responsive-sheet flex max-h-[92dvh] w-full max-w-[540px] flex-col overflow-hidden rounded-t-[24px] bg-white shadow-[0_32px_84px_-16px_rgba(7,12,24,0.52)] sm:rounded-[24px]">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#eff1f5] px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="h-11 w-14 shrink-0 overflow-hidden rounded-xl border border-[#e5e9f0] bg-[#f4f6fa]">
              {entry.mediaType === 'video' ? (
                <video
                  src={entry.previewUrl}
                  muted
                  playsInline
                  className="h-full w-full object-cover"
                />
              ) : (
                <ShimmerImage
                  src={entry.previewUrl}
                  alt={entry.file.name}
                  toneKey={`settings-thumb-${entry.id}`}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="truncate font-heading text-[15.5px] font-bold text-[#17243a]">
                Media Settings
              </h3>
              <p className="truncate text-[12px] font-medium text-[#64748b]">
                {entry.file.name} · {entry.fileSizeLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close media settings"
            className="bs-tactile inline-flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-[#475569] hover:border-[#cc2222] hover:bg-[#cc2222] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
            <div>
              <label
                htmlFor="queued-item-title"
                className="mb-1.5 block text-[13px] font-semibold text-[#17243a]"
              >
                Title <span className="font-normal text-[#94a3b8]">(Optional)</span>
              </label>
              <input
                id="queued-item-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Leave blank for untitled"
                className="h-10.5 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3.5 text-[13.5px] font-medium text-[#17243a] outline-none placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-2 focus:ring-[#28458b]/12"
              />
            </div>

            <div>
              <label
                htmlFor="queued-item-caption"
                className="mb-1.5 block text-[13px] font-semibold text-[#17243a]"
              >
                Caption / Description{' '}
                <span className="font-normal text-[#94a3b8]">(Optional)</span>
              </label>
              <textarea
                id="queued-item-caption"
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Add a short description for this photo or video..."
                className="w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3.5 py-2.5 text-[13.5px] text-[#17243a] outline-none placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white focus:ring-2 focus:ring-[#28458b]/12"
              />
            </div>

            <div>
              <p className="mb-1.5 text-[13px] font-semibold text-[#17243a]">Visibility</p>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#f3f5f9] p-1 text-[12.5px] font-semibold">
                <button
                  type="button"
                  onClick={() => setVisibilityOverride('')}
                  className={`bs-tactile rounded-lg py-1.5 ${
                    visibilityOverride === ''
                      ? 'bg-white text-[#17243a] shadow-xs'
                      : 'text-[#64748b] hover:text-[#17243a]'
                  }`}
                >
                  Batch ({batchDefaults.visibility === 'public' ? 'Public' : 'Private'})
                </button>
                <button
                  type="button"
                  onClick={() => setVisibilityOverride('public')}
                  className={`bs-tactile inline-flex items-center justify-center gap-1 rounded-lg py-1.5 ${
                    visibilityOverride === 'public'
                      ? 'bg-[#0e6b40] text-white shadow-xs'
                      : 'text-[#64748b] hover:text-[#17243a]'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Public</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisibilityOverride('private')}
                  className={`bs-tactile inline-flex items-center justify-center gap-1 rounded-lg py-1.5 ${
                    visibilityOverride === 'private'
                      ? 'bg-[#28458b] text-white shadow-xs'
                      : 'text-[#64748b] hover:text-[#17243a]'
                  }`}
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Private</span>
                </button>
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="queued-item-school"
                  className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#475569]"
                >
                  <Building2 className="h-3.5 w-3.5 text-[#0e6b40]" />
                  <span>Partner School</span>
                </label>
                {derivedDistrict && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#f1f5fb] px-2 py-0.5 text-[10.5px] font-bold text-[#28458b]">
                    <MapPin className="h-2.5 w-2.5" />
                    <span>{derivedDistrict}</span>
                  </span>
                )}
              </div>
              <SelectDropdown
                id="queued-item-school"
                ariaLabel="Partner School"
                value={schoolOverride}
                onChange={setSchoolOverride}
                searchPlaceholder="Search partner schools..."
                options={[
                  {
                    value: '',
                    label: batchDefaults.schoolName
                      ? `Batch (${batchDefaults.schoolName})`
                      : 'Batch default (None)',
                  },
                  { value: '__none__', label: 'No specific school' },
                ]}
                groups={PARTNER_SCHOOL_GROUPS}
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#475569]">
                  <Tag className="h-3.5 w-3.5 text-[#28458b]" />
                  <span>Categories</span>
                </label>
                {useCustomCategories ? (
                  <button
                    type="button"
                    onClick={() => {
                      setUseCustomCategories(false)
                      setSelectedCategoryIds(
                        batchDefaults.defaultCategoryIds.length > 0
                          ? batchDefaults.defaultCategoryIds
                          : batchDefaults.defaultCategoryId
                            ? [batchDefaults.defaultCategoryId]
                            : [],
                      )
                      setPrimaryCatId(
                        batchDefaults.defaultPrimaryCategoryId ??
                          batchDefaults.defaultCategoryIds[0] ??
                          batchDefaults.defaultCategoryId ??
                          null,
                      )
                    }}
                    className="text-[11.5px] font-semibold text-[#28458b] hover:underline"
                  >
                    Revert to batch default
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setUseCustomCategories(true)}
                    className="text-[11.5px] font-semibold text-[#28458b] hover:underline"
                  >
                    Customize for this item
                  </button>
                )}
              </div>

              {!useCustomCategories ? (
                <div className="rounded-xl border border-dashed border-[#dce3ee] bg-[#fafbfd] p-3 text-[12.5px]">
                  <p className="text-[11.5px] font-medium text-[#64748b]">
                    Inheriting from batch defaults:
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {batchAssignedCats.length === 0 ? (
                      <span className="text-[12px] italic text-[#94a3b8]">
                        Leave uncategorized
                      </span>
                    ) : (
                      batchAssignedCats.map((cat: CategoryRecord) => {
                        const isPrimary =
                          cat.id ===
                          (batchDefaults.defaultPrimaryCategoryId ?? batchAssignedCats[0]?.id)
                        return (
                          <span
                            key={cat.id}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#dce3ee] bg-white px-2.5 py-1 text-[11.5px] font-semibold text-[#17243a]"
                          >
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: cat.color }}
                            />
                            <span>{cat.name}</span>
                            {isPrimary && batchAssignedCats.length > 1 && (
                              <span className="rounded-full bg-[#0e6b40]/10 px-1.5 py-0.2 text-[9.5px] font-bold text-[#0e6b40]">
                                Primary
                              </span>
                            )}
                          </span>
                        )
                      })
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-2 rounded-xl border border-[#dce3ee] bg-[#fafbfd] p-3">
                  <p className="text-[11.5px] leading-relaxed text-[#64748b]">
                    Assign one or more categories. Set one as primary for the main display badge.
                  </p>
                  <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
                    {galleryCategories.map((cat) => {
                      const isSelected = selectedCategoryIds.includes(cat.id)
                      const isPrimary = cat.id === primaryCatId
                      return (
                        <div
                          key={cat.id}
                          onClick={() => handleToggleCategory(cat.id)}
                          className={`bs-tactile flex cursor-pointer items-center justify-between gap-2.5 rounded-lg border p-2 text-[12.5px] transition-colors ${
                            isSelected
                              ? 'border-[#28458b]/30 bg-white shadow-xs'
                              : 'border-[#e2e8f0] bg-white/70 hover:border-[#cbd5e1] hover:bg-white'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleToggleCategory(cat.id)}
                              onClick={(e) => e.stopPropagation()}
                              className="h-3.5 w-3.5 rounded border-[#cbd5e1] text-[#28458b] focus:ring-[#28458b]"
                            />
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: cat.color }}
                            />
                            <span className="truncate font-medium text-[#17243a]">{cat.name}</span>
                          </div>
                          {isSelected && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="flex shrink-0 items-center gap-1"
                            >
                              {isPrimary ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#0e6b40]/10 px-2 py-0.5 text-[10px] font-bold text-[#0e6b40]">
                                  <Check className="h-2.5 w-2.5" />
                                  <span>Primary</span>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleSetPrimaryCategory(cat.id)}
                                  className="bs-tactile rounded-full border border-[#cbd5e1] bg-white px-2 py-0.5 text-[10px] font-medium text-[#64748b] hover:border-[#28458b] hover:text-[#28458b]"
                                >
                                  Set primary
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="queued-item-date"
                  className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#475569]"
                >
                  <Calendar className="h-3.5 w-3.5 text-[#94a3b8]" />
                  <span>Capture Date</span>
                </label>
                <div className="flex items-center gap-2 text-[11px] font-semibold">
                  {dateOverride !== undefined && (
                    <button
                      type="button"
                      onClick={() => setDateOverride(undefined)}
                      className="text-[#28458b] hover:underline"
                    >
                      Use batch
                    </button>
                  )}
                  {effectiveDateValue !== null && (
                    <button
                      type="button"
                      onClick={() => setDateOverride(null)}
                      className="text-[#64748b] hover:text-[#cc2222]"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <input
                id="queued-item-date"
                type="date"
                value={effectiveDateValue ?? ''}
                onChange={(e) => setDateOverride(e.target.value || null)}
                className="h-10 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3 text-[13.5px] font-semibold text-[#17243a] outline-none focus:border-[#28458b] focus:bg-white"
              />
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#eff1f5] bg-[#fafbfd] px-5 py-3.5">
            <div>
              {entry.detailsCustomized && (
                <button
                  type="button"
                  onClick={onReset}
                  className="bs-tactile inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-semibold text-[#64748b] hover:bg-[#e2e8f0]/60 hover:text-[#17243a]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="bs-tactile rounded-full border border-[#dce3ee] bg-white px-4 py-2 text-[13px] font-semibold text-[#475569] hover:border-[#17243a] hover:text-[#17243a]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bs-tactile inline-flex items-center gap-1.5 rounded-full bg-[#28458b] px-5 py-2 font-heading text-[13px] font-bold text-white shadow-[0_8px_20px_-8px_rgba(40,69,139,0.5)] hover:bg-[#17243a]"
              >
                <Check className="h-4 w-4" />
                <span>Save Details</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
