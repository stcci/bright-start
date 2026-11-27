import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate, useOutletContext, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  CloudUpload,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Images,
  Loader2,
  MapPin,
  Quote,
  RotateCcw,
  Search,
  Settings2,
  Tag,
  Trash2,
  X,
} from 'lucide-react'
import { SelectDropdown, ShimmerImage } from '@brightstart/ui'
import { api } from '@/api'
import type { AdminOutletContext } from '@/components/AdminLayout'
import {
  getDistrictForSchool,
  PARTNER_SCHOOL_GROUPS,
} from '@/modules/gallery/galleryCategoriesData'
import {
  STORY_PILLAR_OPTIONS,
  type StoryPhotoEntry,
  type StoryPillar,
  type StoryRecord,
  type StoryVisibility,
} from '@/modules/gallery/galleryStoriesData'
import { persistLocalUploadFile } from '@/modules/gallery/localGallerySync'

type StudioSection = 'photos' | 'narrative' | 'impact' | 'preview'
type PhotoStage = 'before' | 'after'

const MAX_IMAGE_BYTES = 25 * 1024 * 1024 // 25 MB

export function GalleryStoryEditorPage() {
  const { storyId } = useParams<{ storyId?: string }>()
  const { stories } = useOutletContext<AdminOutletContext>()

  const existingStory = useMemo(
    () => (storyId ? (stories.find((s) => s.id === storyId) ?? null) : null),
    [stories, storyId],
  )

  return <StoryEditorContent key={existingStory?.id ?? 'new'} existingStory={existingStory} />
}

function StoryEditorContent({ existingStory }: { existingStory: StoryRecord | null }) {
  const navigate = useNavigate()
  const { storyCategories, mediaLibrary, createStory, updateStory } =
    useOutletContext<AdminOutletContext>()

  const isEditing = Boolean(existingStory)

  const [activeSection, setActiveSection] = useState<StudioSection>('photos')
  const [detailsOpen, setDetailsOpen] = useState(true)
  const [validationError, setValidationError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  // Story Core Fields
  const [title, setTitle] = useState(existingStory?.title ?? '')
  const [categoryId, setCategoryId] = useState<string>(existingStory?.categoryId ?? '')
  const [schoolName, setSchoolName] = useState<string>(existingStory?.schoolName ?? '')
  const [community, setCommunity] = useState<string>(existingStory?.community ?? '')
  const [pillar, setPillar] = useState<StoryPillar>(
    existingStory?.pillar ?? 'Teaching & Learning Materials',
  )
  const [beforeDate, setBeforeDate] = useState<string>(
    existingStory?.beforeDate ?? '2024 Baseline',
  )
  const [afterDate, setAfterDate] = useState<string>(existingStory?.afterDate ?? '2026')
  const [visibility, setVisibility] = useState<StoryVisibility>(
    existingStory?.visibility === 'private' ? 'private' : isEditing ? 'public' : 'private',
  )

  // Multi-image Before & After Galleries
  const [beforeImages, setBeforeImages] = useState<StoryPhotoEntry[]>(
    existingStory?.beforeImages ?? [],
  )
  const [afterImages, setAfterImages] = useState<StoryPhotoEntry[]>(
    existingStory?.afterImages ?? [],
  )

  // Narrative Stages
  const [beforeSummary, setBeforeSummary] = useState(existingStory?.beforeSummary ?? '')
  const [afterSummary, setAfterSummary] = useState(existingStory?.afterSummary ?? '')
  const [beforeStory, setBeforeStory] = useState(existingStory?.beforeStory ?? '')
  const [intervention, setIntervention] = useState(existingStory?.intervention ?? '')
  const [afterStory, setAfterStory] = useState(existingStory?.afterStory ?? '')

  // Impact & Field Quote
  const [impactMetric, setImpactMetric] = useState(existingStory?.impactMetric ?? '')
  const [quoteText, setQuoteText] = useState(existingStory?.quote?.text ?? '')
  const [quoteAuthor, setQuoteAuthor] = useState(existingStory?.quote?.author ?? '')
  const [quoteRole, setQuoteRole] = useState(existingStory?.quote?.role ?? '')

  // Media Library Picker Modal for Before or After photos
  const [libraryPickerStage, setLibraryPickerStage] = useState<PhotoStage | null>(null)

  const beforeFileInputRef = useRef<HTMLInputElement>(null)
  const afterFileInputRef = useRef<HTMLInputElement>(null)
  const createdUrlsRef = useRef<string[]>([])
  const committedRef = useRef(false)
  const saveTimerRef = useRef<number | null>(null)

  useEffect(() => {
    const urls = createdUrlsRef.current
    return () => {
      if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current)
      if (!committedRef.current) {
        for (const url of urls) URL.revokeObjectURL(url)
      }
    }
  }, [])

  const districtShort =
    getDistrictForSchool(schoolName) || (existingStory?.schoolName === schoolName ? (existingStory?.districtShort ?? '') : '')

  async function handleLocalFiles(stage: PhotoStage, files: FileList | null) {
    if (!files || files.length === 0) return
    const nextPhotos: StoryPhotoEntry[] = []
    let err = ''

    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) {
        err = `"${file.name}" is not an image file.`
        continue
      }
      if (file.size > MAX_IMAGE_BYTES) {
        err = `"${file.name}" exceeds the 25 MB limit.`
        continue
      }
      let persistedUrl: string | null = null
      try {
        const uploaded = await api.uploadFile(file, 'stories')
        persistedUrl = uploaded.url
      } catch {
        persistedUrl = await persistLocalUploadFile(file)
      }
      const url = persistedUrl ?? URL.createObjectURL(file)
      if (!persistedUrl) {
        createdUrlsRef.current.push(url)
      }
      nextPhotos.push({
        id: `${stage}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        img: url,
        caption: '',
        date: stage === 'before' ? beforeDate : afterDate,
      })
    }

    setValidationError(err)
    if (nextPhotos.length > 0) {
      if (stage === 'before') setBeforeImages((prev) => [...prev, ...nextPhotos])
      else setAfterImages((prev) => [...prev, ...nextPhotos])
    }
  }

  function handlePickFromLibrary(stage: PhotoStage, selectedMediaIds: string[]) {
    if (selectedMediaIds.length === 0) return
    const additions: StoryPhotoEntry[] = selectedMediaIds
      .map((id) => mediaLibrary.find((m) => m.id === id))
      .filter((m): m is (typeof mediaLibrary)[number] => Boolean(m))
      .map((m) => ({
        id: `${stage}-lib-${m.id}-${Date.now()}`,
        img: m.thumbnail,
        caption: m.summary || (m.hasTitle !== false ? m.title : ''),
        date: stage === 'before' ? beforeDate : afterDate,
      }))

    if (stage === 'before') setBeforeImages((prev) => [...prev, ...additions])
    else setAfterImages((prev) => [...prev, ...additions])
    setLibraryPickerStage(null)
  }

  function updatePhoto(stage: PhotoStage, photoId: string, patch: Partial<StoryPhotoEntry>) {
    const updater = (prev: StoryPhotoEntry[]) =>
      prev.map((p) => (p.id === photoId ? { ...p, ...patch } : p))
    if (stage === 'before') setBeforeImages(updater)
    else setAfterImages(updater)
  }

  function removePhoto(stage: PhotoStage, photoId: string) {
    const updater = (prev: StoryPhotoEntry[]) => prev.filter((p) => p.id !== photoId)
    if (stage === 'before') setBeforeImages(updater)
    else setAfterImages(updater)
  }

  function promotePhotoToCover(stage: PhotoStage, photoId: string) {
    const reorder = (prev: StoryPhotoEntry[]) => {
      const target = prev.find((p) => p.id === photoId)
      if (!target) return prev
      return [target, ...prev.filter((p) => p.id !== photoId)]
    }
    if (stage === 'before') setBeforeImages(reorder)
    else setAfterImages(reorder)
  }

  function movePhoto(stage: PhotoStage, index: number, direction: -1 | 1) {
    const swap = (prev: StoryPhotoEntry[]) => {
      const nextIdx = index + direction
      if (nextIdx < 0 || nextIdx >= prev.length) return prev
      const copy = [...prev]
      const temp = copy[index]
      copy[index] = copy[nextIdx]
      copy[nextIdx] = temp
      return copy
    }
    if (stage === 'before') setBeforeImages(swap)
    else setAfterImages(swap)
  }

  function handleSaveStory(targetVisibility: StoryVisibility) {
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setValidationError('Please enter a story title before saving.')
      return
    }

    if (targetVisibility === 'public') {
      if (!schoolName) {
        setValidationError('Please select a Partner School in Story Details before making it public.')
        setDetailsOpen(true)
        return
      }
      if (beforeImages.length === 0 || afterImages.length === 0) {
        setValidationError(
          'Public stories require at least 1 Before photo and 1 After photo (or save as Private instead).',
        )
        setActiveSection('photos')
        return
      }
    }

    setValidationError('')
    setIsSaving(true)

    saveTimerRef.current = window.setTimeout(() => {
      const cleanQuote = quoteText.trim()
        ? {
            text: quoteText.trim(),
            author: quoteAuthor.trim() || 'Field Educator',
            role: quoteRole.trim() || schoolName || districtShort,
          }
        : undefined

      const nextId = existingStory?.id ?? `story-${Date.now()}`
      const payload: StoryRecord = {
        id: nextId,
        title: trimmedTitle,
        categoryId: categoryId || null,
        schoolName: schoolName || 'BrightStart Partner School',
        districtShort,
        community: community.trim() || districtShort,
        pillar,
        beforeDate: beforeDate.trim() || '2024 Baseline',
        afterDate: afterDate.trim() || '2026',
        beforeImages,
        afterImages,
        beforeSummary:
          beforeSummary.trim() ||
          beforeStory.trim().slice(0, 140) ||
          'Baseline conditions prior to Bright Start intervention.',
        afterSummary:
          afterSummary.trim() ||
          afterStory.trim().slice(0, 140) ||
          'Classroom transformation following Bright Start support.',
        beforeStory: beforeStory.trim(),
        intervention: intervention.trim(),
        afterStory: afterStory.trim(),
        impactMetric: impactMetric.trim() || undefined,
        quote: cleanQuote,
        visibility: targetVisibility,
        updatedAt: new Date().toISOString().slice(0, 10),
        updatedLabel: 'Just now',
      }

      committedRef.current = true
      if (existingStory) {
        updateStory(existingStory.id, payload)
      } else {
        createStory(payload)
      }

      setIsSaving(false)
      navigate(existingStory ? `/gallery/stories/${existingStory.id}` : '/gallery/stories', {
        replace: true,
        state: {
          storyToast: existingStory
            ? `Saved changes to "${trimmedTitle}".`
            : targetVisibility === 'public'
              ? `Created "${trimmedTitle}" (Public).`
              : `Saved "${trimmedTitle}" as Private.`,
        },
      })
    }, 550)
  }

  const readiness = [
    { label: 'Story title', done: title.trim().length > 0 },
    { label: 'Partner school', done: schoolName.length > 0 },
    { label: `Before photos (${beforeImages.length})`, done: beforeImages.length > 0 },
    { label: `After photos (${afterImages.length})`, done: afterImages.length > 0 },
    {
      label: 'Narrative stages',
      done: Boolean(beforeStory.trim() || intervention.trim() || afterStory.trim()),
    },
  ]

  const selectedCatObj = storyCategories.find((c) => c.id === categoryId) ?? null

  const sections: { key: StudioSection; label: string; count?: string }[] = [
    {
      key: 'photos',
      label: 'Before & After Photos',
      count: `${beforeImages.length + afterImages.length}`,
    },
    { key: 'narrative', label: 'Story Narrative', count: '3' },
    { key: 'impact', label: 'Impact & Quote' },
    { key: 'preview', label: 'Preview' },
  ]

  return (
    <div className="bs-page-enter flex min-h-dvh flex-col bg-white">
      <input
        ref={beforeFileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          handleLocalFiles('before', e.target.files)
          e.target.value = ''
        }}
        className="hidden"
      />
      <input
        ref={afterFileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          handleLocalFiles('after', e.target.files)
          e.target.value = ''
        }}
        className="hidden"
      />

      {/* Minimal Top Bar Inside Admin Shell */}
      <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#f1f3f6] bg-white/95 px-4 backdrop-blur-xs sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            disabled={isSaving}
            onClick={() =>
              navigate(existingStory ? `/gallery/stories/${existingStory.id}` : '/gallery/stories')
            }
            className="bs-tactile inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[13.5px] font-semibold text-[#475569] hover:bg-[#f1f5f9] hover:text-[#17243a] disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{isEditing ? 'Story Detail' : 'Impact Stories'}</span>
          </button>

          <span className="hidden rounded-full bg-[#f5f0ff] px-2.5 py-0.5 text-[12px] font-bold text-[#7e22ce] sm:inline-flex">
            {isEditing ? 'Editing Story' : 'New Story'}
          </span>
        </div>

        {/* Right Actions: Save Private + Save Public + Clear "Story Details" Toggle */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSaveStory('private')}
            className="bs-tactile hidden h-9 items-center gap-1.5 rounded-full border border-[#dce3ee] bg-white px-4 text-[13px] font-semibold text-[#475569] hover:border-[#28458b] hover:text-[#28458b] disabled:opacity-40 sm:inline-flex"
          >
            <span>Save Private</span>
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSaveStory(isEditing ? visibility : 'public')}
            className="bs-tactile inline-flex h-9 items-center gap-1.5 rounded-full bg-[#28458b] px-4 font-heading text-[13px] font-bold text-white shadow-[0_8px_20px_-8px_rgba(40,69,139,0.5)] hover:bg-[#17243a] disabled:opacity-60"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Saving…</span>
              </>
            ) : (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>{isEditing ? 'Save Changes' : 'Save Public'}</span>
              </>
            )}
          </button>

          {/* Self-Explanatory Floating Details Card Toggle */}
          <button
            type="button"
            aria-pressed={detailsOpen}
            aria-label={detailsOpen ? 'Hide story details' : 'Show story details'}
            onClick={() => setDetailsOpen((prev) => !prev)}
            className={`bs-tactile inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${
              detailsOpen
                ? 'border-[#28458b]/30 bg-[#eff4fb] text-[#28458b] hover:bg-[#e3ecfa]'
                : 'border-[#dce3ee] bg-white text-[#17243a] shadow-[0_2px_8px_-4px_rgba(23,36,58,0.14)] hover:border-[#28458b] hover:text-[#28458b]'
            }`}
          >
            <Settings2 className="h-4 w-4 shrink-0" />
            <span className="hidden md:inline">
              {detailsOpen ? 'Hide Details' : 'Story Details'}
            </span>
          </button>
        </div>
      </header>

      {/* Main Studio Body + Floating Right Story Details Card */}
      <div className="mx-auto flex min-h-0 w-full max-w-[1440px] flex-1 flex-col items-start px-4 py-6 sm:px-6 lg:flex-row">
        {/* Left Main Studio Canvas */}
        <section className="order-2 flex w-full min-w-0 flex-1 flex-col space-y-6 lg:order-1">
          {validationError && (
            <div className="bs-surface-enter flex items-center justify-between gap-2 rounded-2xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13.5px] font-semibold text-[#cc2222]">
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

          {/* Clean Always-Visible Story Title Input */}
          <div>
            <label htmlFor="story-title-input" className="sr-only">
              Story Title
            </label>
            <input
              id="story-title-input"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value)
                if (validationError) setValidationError('')
              }}
              placeholder="Enter transformation story headline..."
              className="w-full border-b border-[#eff1f5] bg-transparent pb-3 font-editorial text-[24px] leading-snug font-semibold tracking-[-0.02em] text-[#17243a] outline-none transition-colors placeholder:text-[#cbd5e1] focus:border-[#28458b] sm:text-[30px]"
            />
          </div>

          {/* Clean Section Switcher Pills */}
          <div
            role="tablist"
            aria-label="Story studio sections"
            className="inline-flex flex-wrap items-center gap-1 self-start rounded-xl border border-[#e5e7eb] bg-[#f8fafc] p-1"
          >
            {sections.map((sec) => {
              const active = activeSection === sec.key
              return (
                <button
                  key={sec.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveSection(sec.key)}
                  className={`bs-tactile inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13.5px] font-semibold ${
                    active
                      ? 'bg-white text-[#17243a] shadow-xs'
                      : 'text-[#64748b] hover:text-[#17243a]'
                  }`}
                >
                  <span>{sec.label}</span>
                  {sec.count !== undefined && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                        active ? 'bg-[#eff4fb] text-[#28458b]' : 'bg-[#e8edf5] text-[#64748b]'
                      }`}
                    >
                      {sec.count}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {/* SECTION 1: Independent Multi-Photo Before & After Galleries */}
          {activeSection === 'photos' && (
            <div key="sec-photos" className="bs-page-enter grid grid-cols-1 gap-6 xl:grid-cols-2">
              {/* BEFORE PHOTOS COLUMN */}
              <PhotoStagePanel
                stage="before"
                title="Before Photos"
                subtitle="Upload or drop multiple baseline photos before BrightStart intervention. First photo is the Before cover."
                accentBorder="border-[#f5d093]"
                accentBg="bg-[#fff9ed]"
                accentText="text-[#b45309]"
                badgeBg="bg-[#fef3dc]"
                photos={beforeImages}
                onUploadClick={() => beforeFileInputRef.current?.click()}
                onDropFiles={(files) => handleLocalFiles('before', files)}
                onPickLibraryClick={() => setLibraryPickerStage('before')}
                onUpdatePhoto={(id, patch) => updatePhoto('before', id, patch)}
                onRemovePhoto={(id) => removePhoto('before', id)}
                onSetCover={(id) => promotePhotoToCover('before', id)}
                onMovePhoto={(idx, dir) => movePhoto('before', idx, dir)}
              />

              {/* AFTER PHOTOS COLUMN */}
              <PhotoStagePanel
                stage="after"
                title="After Photos"
                subtitle="Upload or drop multiple outcome photos showing the transformation. First photo is the After cover."
                accentBorder="border-[#cbead8]"
                accentBg="bg-[#f2fbf6]"
                accentText="text-[#0e6b40]"
                badgeBg="bg-[#eaf7f0]"
                photos={afterImages}
                onUploadClick={() => afterFileInputRef.current?.click()}
                onDropFiles={(files) => handleLocalFiles('after', files)}
                onPickLibraryClick={() => setLibraryPickerStage('after')}
                onUpdatePhoto={(id, patch) => updatePhoto('after', id, patch)}
                onRemovePhoto={(id) => removePhoto('after', id)}
                onSetCover={(id) => promotePhotoToCover('after', id)}
                onMovePhoto={(idx, dir) => movePhoto('after', idx, dir)}
              />
            </div>
          )}

          {/* SECTION 2: 3-Stage Transformation Narrative */}
          {activeSection === 'narrative' && (
            <div key="sec-narrative" className="bs-page-enter space-y-6">
              {/* Short Card Snapshots */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#f5e3c2] bg-[#fffcf5] p-4">
                  <label
                    htmlFor="before-snapshot"
                    className="mb-1.5 flex items-center gap-1.5 font-heading text-[12.5px] font-bold tracking-[0.04em] text-[#b45309] uppercase"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    <span>Before Snapshot (Short summary)</span>
                  </label>
                  <textarea
                    id="before-snapshot"
                    rows={2}
                    value={beforeSummary}
                    onChange={(e) => setBeforeSummary(e.target.value)}
                    placeholder="1–2 sentences summarizing conditions before BrightStart..."
                    className="w-full rounded-xl border border-[#f1dfb9] bg-white px-3.5 py-2.5 text-[14px] leading-relaxed text-[#17243a] outline-none placeholder:text-[#94a3b8] focus:border-[#e58d0b]"
                  />
                </div>

                <div className="rounded-2xl border border-[#cbead8] bg-[#f6fcf8] p-4">
                  <label
                    htmlFor="after-snapshot"
                    className="mb-1.5 flex items-center gap-1.5 font-heading text-[12.5px] font-bold tracking-[0.04em] text-[#0e6b40] uppercase"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>After Snapshot (Short summary)</span>
                  </label>
                  <textarea
                    id="after-snapshot"
                    rows={2}
                    value={afterSummary}
                    onChange={(e) => setAfterSummary(e.target.value)}
                    placeholder="1–2 sentences highlighting the new reality after BrightStart..."
                    className="w-full rounded-xl border border-[#cbead8] bg-white px-3.5 py-2.5 text-[14px] leading-relaxed text-[#17243a] outline-none placeholder:text-[#94a3b8] focus:border-[#0e6b40]"
                  />
                </div>
              </div>

              {/* 3 Full Narrative Stages */}
              <div className="space-y-4">
                <div className="rounded-2xl border border-[#e5e9f0] bg-white p-5">
                  <label
                    htmlFor="stage-before-story"
                    className="mb-2 inline-flex items-center gap-2 font-heading text-[14px] font-bold text-[#17243a]"
                  >
                    <span className="rounded-full bg-[#fef3dc] px-2.5 py-0.5 text-[11.5px] font-extrabold text-[#b45309]">
                      01 · Before
                    </span>
                    <span>Baseline Situation</span>
                  </label>
                  <textarea
                    id="stage-before-story"
                    rows={3}
                    value={beforeStory}
                    onChange={(e) => setBeforeStory(e.target.value)}
                    placeholder="Describe what field teams observed during the baseline visit..."
                    className="w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-4 py-3 text-[14.5px] leading-relaxed text-[#17243a] outline-none placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white"
                  />
                </div>

                <div className="rounded-2xl border border-[#e5e9f0] bg-white p-5">
                  <label
                    htmlFor="stage-intervention"
                    className="mb-2 inline-flex items-center gap-2 font-heading text-[14px] font-bold text-[#17243a]"
                  >
                    <span className="rounded-full bg-[#eff4fb] px-2.5 py-0.5 text-[11.5px] font-extrabold text-[#28458b]">
                      02 · Intervention
                    </span>
                    <span>BrightStart Support &amp; Action</span>
                  </label>
                  <textarea
                    id="stage-intervention"
                    rows={3}
                    value={intervention}
                    onChange={(e) => setIntervention(e.target.value)}
                    placeholder="Explain the training, STEM kits, LMS onboarding, or infrastructure delivered..."
                    className="w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-4 py-3 text-[14.5px] leading-relaxed text-[#17243a] outline-none placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white"
                  />
                </div>

                <div className="rounded-2xl border border-[#e5e9f0] bg-white p-5">
                  <label
                    htmlFor="stage-after-story"
                    className="mb-2 inline-flex items-center gap-2 font-heading text-[14px] font-bold text-[#17243a]"
                  >
                    <span className="rounded-full bg-[#eaf7f0] px-2.5 py-0.5 text-[11.5px] font-extrabold text-[#0e6b40]">
                      03 · After
                    </span>
                    <span>Outcome &amp; Transformation</span>
                  </label>
                  <textarea
                    id="stage-after-story"
                    rows={3}
                    value={afterStory}
                    onChange={(e) => setAfterStory(e.target.value)}
                    placeholder="Share measurable classroom changes, student engagement, and outcomes..."
                    className="w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-4 py-3 text-[14.5px] leading-relaxed text-[#17243a] outline-none placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION 3: Impact Metric & Field Quote */}
          {activeSection === 'impact' && (
            <div key="sec-impact" className="bs-page-enter max-w-[760px] space-y-6">
              <div className="rounded-2xl border border-[#e5e9f0] bg-white p-5">
                <label
                  htmlFor="story-impact-metric"
                  className="mb-1.5 flex items-center gap-2 font-heading text-[14.5px] font-bold text-[#17243a]"
                >
                  <span>Key Impact Metric</span>
                  <span className="text-[12.5px] font-normal text-[#94a3b8]">(Optional)</span>
                </label>
                <p className="mb-3 text-[13px] text-[#64748b]">
                  A concise headline metric shown as a highlight badge on the public story card.
                </p>
                <input
                  id="story-impact-metric"
                  type="text"
                  value={impactMetric}
                  onChange={(e) => setImpactMetric(e.target.value)}
                  placeholder="e.g. 210+ Pupils Reached · 14 Educators Coached · 4 Classrooms Upgraded"
                  className="h-11 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-4 text-[14.5px] font-semibold text-[#17243a] outline-none placeholder:font-normal placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white"
                />
              </div>

              <div className="rounded-2xl border border-[#e5e9f0] bg-white p-5 space-y-4">
                <div>
                  <h3 className="flex items-center gap-2 font-heading text-[14.5px] font-bold text-[#17243a]">
                    <Quote className="h-4 w-4 text-[#e58d0b]" />
                    <span>Field Voice / Quote</span>
                    <span className="text-[12.5px] font-normal text-[#94a3b8]">(Optional)</span>
                  </h3>
                  <p className="mt-0.5 text-[13px] text-[#64748b]">
                    Include a first-hand quote from a headteacher, STEM educator, or community leader.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="story-quote-text"
                    className="mb-1.5 block text-[13px] font-semibold text-[#475569]"
                  >
                    Quote text
                  </label>
                  <textarea
                    id="story-quote-text"
                    rows={3}
                    value={quoteText}
                    onChange={(e) => setQuoteText(e.target.value)}
                    placeholder="“When our pupils can hold the equipment and test an idea themselves, the whole classroom comes alive.”"
                    className="w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-4 py-3 text-[14.5px] leading-relaxed text-[#17243a] outline-none placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="story-quote-author"
                      className="mb-1.5 block text-[13px] font-semibold text-[#475569]"
                    >
                      Speaker name / title
                    </label>
                    <input
                      id="story-quote-author"
                      type="text"
                      value={quoteAuthor}
                      onChange={(e) => setQuoteAuthor(e.target.value)}
                      placeholder="e.g. Headteacher or STEM Lead Educator"
                      className="h-10.5 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3.5 text-[14px] font-medium text-[#17243a] outline-none placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="story-quote-role"
                      className="mb-1.5 block text-[13px] font-semibold text-[#475569]"
                    >
                      School / Role context
                    </label>
                    <input
                      id="story-quote-role"
                      type="text"
                      value={quoteRole}
                      onChange={(e) => setQuoteRole(e.target.value)}
                      placeholder={schoolName || 'e.g. Abuesi Methodist Basic School'}
                      className="h-10.5 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3.5 text-[14px] font-medium text-[#17243a] outline-none placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 4: Live Card & Comparison Preview */}
          {activeSection === 'preview' && (
            <div key="sec-preview" className="bs-page-enter max-w-[780px] space-y-5">
              <div className="overflow-hidden rounded-[24px] border border-[#e5e9f0] bg-white shadow-[0_18px_46px_-26px_rgba(23,36,58,0.24)]">
                {/* Split Before / After Cover */}
                <div className="grid grid-cols-2 gap-0.5 bg-[#e2e8f0]">
                  <div className="relative aspect-[16/10] bg-[#f8fafc]">
                    {beforeImages[0] ? (
                      <ShimmerImage
                        src={beforeImages[0].img}
                        alt="Before cover preview"
                        toneKey={`editor-preview-before-${beforeImages[0].id}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[13px] font-medium text-[#94a3b8]">
                        No Before cover
                      </div>
                    )}
                    <span className="absolute top-3 left-3 rounded-full bg-[#fef3dc]/95 px-2.5 py-0.5 text-[11px] font-extrabold text-[#b45309]">
                      Before · {beforeImages.length}
                    </span>
                  </div>

                  <div className="relative aspect-[16/10] bg-[#f8fafc]">
                    {afterImages[0] ? (
                      <ShimmerImage
                        src={afterImages[0].img}
                        alt="After cover preview"
                        toneKey={`editor-preview-after-${afterImages[0].id}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[13px] font-medium text-[#94a3b8]">
                        No After cover
                      </div>
                    )}
                    <span className="absolute top-3 left-3 rounded-full bg-[#eaf7f0]/95 px-2.5 py-0.5 text-[11px] font-extrabold text-[#0e6b40]">
                      After · {afterImages.length}
                    </span>
                  </div>
                </div>

                <div className="space-y-3 p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    {selectedCatObj && (
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-semibold"
                        style={{
                          borderColor: `${selectedCatObj.color}38`,
                          backgroundColor: `${selectedCatObj.color}12`,
                          color: selectedCatObj.color,
                        }}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: selectedCatObj.color }}
                        />
                        <span>{selectedCatObj.name}</span>
                      </span>
                    )}
                    {impactMetric.trim() && (
                      <span className="inline-flex items-center rounded-full bg-[#eaf7f0] px-2.5 py-0.5 text-[12px] font-bold text-[#0e6b40]">
                        {impactMetric.trim()}
                      </span>
                    )}
                    <span className="text-[12.5px] font-medium text-[#94a3b8]">
                      {beforeDate} → {afterDate}
                    </span>
                  </div>

                  <h2 className="font-editorial text-[24px] leading-snug font-semibold text-[#17243a]">
                    {title.trim() || 'Untitled Impact Story'}
                  </h2>

                  <p className="flex flex-wrap items-center gap-2 text-[13.5px] font-semibold text-[#475569]">
                    <Building2 className="h-4 w-4 text-[#0e6b40]" />
                    <span>{schoolName || 'Partner school not selected'}</span>
                    {districtShort && (
                      <>
                        <span className="text-[#cbd5e1]">·</span>
                        <span>{districtShort}</span>
                      </>
                    )}
                  </p>

                  {(beforeSummary.trim() || afterSummary.trim()) && (
                    <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
                      <p className="rounded-xl bg-[#fffbf2] p-3 text-[13px] leading-relaxed text-[#475569]">
                        <strong className="block text-[11px] font-extrabold text-[#b45309] uppercase">
                          Before
                        </strong>
                        {beforeSummary.trim() || '—'}
                      </p>
                      <p className="rounded-xl bg-[#f4fbf7] p-3 text-[13px] leading-relaxed text-[#475569]">
                        <strong className="block text-[11px] font-extrabold text-[#0e6b40] uppercase">
                          After
                        </strong>
                        {afterSummary.trim() || '—'}
                      </p>
                    </div>
                  )}

                  {quoteText.trim() && (
                    <blockquote className="mt-2 border-l-3 border-[#f08a18] pl-4 text-[14px] italic text-[#334155]">
                      &ldquo;{quoteText.trim()}&rdquo;
                      {quoteAuthor.trim() && (
                        <span className="mt-1 block text-[12.5px] font-semibold not-italic text-[#64748b]">
                          — {quoteAuthor.trim()}
                        </span>
                      )}
                    </blockquote>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Right Floating Collapsible Story Details Card */}
        <aside
          aria-hidden={!detailsOpen}
          className={`order-1 shrink-0 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:sticky lg:top-20 lg:order-2 ${
            detailsOpen
              ? 'mb-6 max-h-[1200px] w-full opacity-100 lg:mb-0 lg:ml-6 lg:w-[335px] xl:w-[355px]'
              : 'pointer-events-none mb-0 max-h-0 w-full overflow-hidden opacity-0 lg:ml-0 lg:w-0 lg:max-h-[1200px]'
          }`}
        >
          <div className="space-y-4 rounded-[24px] border border-[#e5e9f0] bg-white p-5 shadow-[0_18px_46px_-18px_rgba(23,36,58,0.18),0_4px_14px_-6px_rgba(23,36,58,0.06)] lg:w-[335px] xl:w-[355px]">
            <div className="border-b border-[#f1f3f6] pb-3.5">
              <h2 className="font-heading text-[14.5px] font-bold text-[#17243a]">
                Story Details
              </h2>
              <p className="text-[12px] text-[#64748b]">Classification &amp; metadata</p>
            </div>

            <div className="space-y-3.5">
              {/* Visibility */}
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-[#475569]">
                  <Eye className="h-3.5 w-3.5 text-[#0e6b40]" />
                  <span>Visibility</span>
                </p>
                <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-1 text-[12px] font-semibold">
                  <button
                    type="button"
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

              {/* Partner School (auto-derives District) */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="story-school-select"
                    className="flex items-center gap-1.5 text-[12px] font-semibold text-[#475569]"
                  >
                    <Building2 className="h-3.5 w-3.5 text-[#0e6b40]" />
                    <span>Partner School</span>
                  </label>
                  {districtShort && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#f1f5fb] px-2 py-0.5 text-[10.5px] font-bold text-[#28458b]">
                      <MapPin className="h-2.5 w-2.5" />
                      <span>{districtShort}</span>
                    </span>
                  )}
                </div>
                <SelectDropdown
                  id="story-school-select"
                  ariaLabel="Partner School"
                  value={schoolName}
                  onChange={setSchoolName}
                  searchPlaceholder="Search partner schools..."
                  placeholder="Select partner school"
                  options={[]}
                  groups={PARTNER_SCHOOL_GROUPS}
                />
              </div>

              {/* Story Category */}
              <div>
                <label
                  htmlFor="story-category-select"
                  className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-[#475569]"
                >
                  <Tag className="h-3.5 w-3.5 text-[#7e22ce]" />
                  <span>Story Category</span>
                </label>
                <SelectDropdown
                  id="story-category-select"
                  ariaLabel="Story Category"
                  value={categoryId}
                  onChange={setCategoryId}
                  options={[
                    { value: '', label: 'Leave uncategorized' },
                    ...storyCategories.map((cat) => ({
                      value: cat.id,
                      label: cat.name,
                      dotColor: cat.color,
                    })),
                  ]}
                />
              </div>

              {/* Community */}
              <div>
                <label
                  htmlFor="story-community-input"
                  className="mb-1.5 block text-[12px] font-semibold text-[#475569]"
                >
                  Community
                </label>
                <input
                  id="story-community-input"
                  type="text"
                  value={community}
                  onChange={(e) => setCommunity(e.target.value)}
                  placeholder="e.g. Essaman, Abuesi, Tanokrom"
                  className="h-10 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3 text-[13px] font-semibold text-[#17243a] outline-none placeholder:font-normal placeholder:text-[#94a3b8] focus:border-[#28458b] focus:bg-white"
                />
              </div>

              {/* Project Pillar */}
              <div>
                <label
                  htmlFor="story-pillar-select"
                  className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-[#475569]"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#28458b]" />
                  <span>BrightStart Pillar</span>
                </label>
                <SelectDropdown
                  id="story-pillar-select"
                  ariaLabel="Project Pillar"
                  value={pillar}
                  onChange={(val) => setPillar(val as StoryPillar)}
                  options={STORY_PILLAR_OPTIONS.map((p) => ({ value: p, label: p }))}
                />
              </div>

              {/* Timeline (Before -> After labels) */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="story-before-date"
                    className="mb-1 flex items-center gap-1 text-[11.5px] font-semibold text-[#b45309]"
                  >
                    <Calendar className="h-3 w-3" />
                    <span>Before Date</span>
                  </label>
                  <input
                    id="story-before-date"
                    type="text"
                    value={beforeDate}
                    onChange={(e) => setBeforeDate(e.target.value)}
                    placeholder="Early 2024"
                    className="h-9.5 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3 text-[12.5px] font-semibold text-[#17243a] outline-none focus:border-[#28458b] focus:bg-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="story-after-date"
                    className="mb-1 flex items-center gap-1 text-[11.5px] font-semibold text-[#0e6b40]"
                  >
                    <Calendar className="h-3 w-3" />
                    <span>After Date</span>
                  </label>
                  <input
                    id="story-after-date"
                    type="text"
                    value={afterDate}
                    onChange={(e) => setAfterDate(e.target.value)}
                    placeholder="2026"
                    className="h-9.5 w-full rounded-xl border border-[#dce3ee] bg-[#fafbfd] px-3 text-[12.5px] font-semibold text-[#17243a] outline-none focus:border-[#28458b] focus:bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Public Readiness Checklist */}
            <div className="border-t border-[#f1f3f6] pt-3.5">
              <p className="mb-2 font-heading text-[11.5px] font-extrabold tracking-[0.06em] text-[#94a3b8] uppercase">
                Public Readiness
              </p>
              <ul className="space-y-1.5 text-[12.5px]">
                {readiness.map((item) => (
                  <li key={item.label} className="flex items-center gap-2">
                    <span
                      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                        item.done
                          ? 'bg-[#eaf7f0] text-[#0e6b40]'
                          : 'bg-[#f1f5f9] text-[#cbd5e1]'
                      }`}
                    >
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                    <span className={item.done ? 'font-semibold text-[#17243a]' : 'text-[#94a3b8]'}>
                      {item.label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      </div>

      {/* Media Library Photo Picker Modal for Before / After Stages */}
      {libraryPickerStage && (
        <StoryMediaPickerModal
          stage={libraryPickerStage}
          photos={mediaLibrary.filter((m) => m.mediaType !== 'video')}
          onClose={() => setLibraryPickerStage(null)}
          onConfirm={(ids) => handlePickFromLibrary(libraryPickerStage, ids)}
        />
      )}
    </div>
  )
}

function PhotoStagePanel({
  stage,
  title,
  subtitle,
  accentBorder,
  accentBg,
  accentText,
  badgeBg,
  photos,
  onUploadClick,
  onDropFiles,
  onPickLibraryClick,
  onUpdatePhoto,
  onRemovePhoto,
  onSetCover,
  onMovePhoto,
}: {
  stage: PhotoStage
  title: string
  subtitle: string
  accentBorder: string
  accentBg: string
  accentText: string
  badgeBg: string
  photos: StoryPhotoEntry[]
  onUploadClick: () => void
  onDropFiles: (files: FileList) => void
  onPickLibraryClick: () => void
  onUpdatePhoto: (id: string, patch: Partial<StoryPhotoEntry>) => void
  onRemovePhoto: (id: string) => void
  onSetCover: (id: string) => void
  onMovePhoto: (index: number, direction: -1 | 1) => void
}) {
  const [isDragging, setIsDragging] = useState(false)
  const stageLabel = stage === 'before' ? 'Before' : 'After'

  return (
    <section
      onDragOver={(e) => {
        e.preventDefault()
        if (!isDragging) setIsDragging(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsDragging(false)
        }
      }}
      onDrop={(e) => {
        e.preventDefault()
        setIsDragging(false)
        if (e.dataTransfer.files?.length) {
          onDropFiles(e.dataTransfer.files)
        }
      }}
      className={`flex flex-col overflow-hidden rounded-[22px] border bg-white transition-all ${
        isDragging
          ? 'border-[#28458b] ring-3 ring-[#28458b]/18'
          : accentBorder
      }`}
    >
      <div className={`border-b ${accentBorder} ${accentBg} px-4 py-3.5 sm:px-5`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className={`font-heading text-[15px] font-bold ${accentText}`}>{title}</span>
            <span className={`rounded-full ${badgeBg} px-2 py-0.5 text-[11.5px] font-bold ${accentText}`}>
              {photos.length} {photos.length === 1 ? 'photo' : 'photos'}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onPickLibraryClick}
              className="bs-tactile inline-flex items-center gap-1.5 rounded-full border border-[#dce3ee] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#17243a] hover:border-[#28458b] hover:text-[#28458b]"
            >
              <Images className="h-3.5 w-3.5" />
              <span>Library</span>
            </button>

            <button
              type="button"
              onClick={onUploadClick}
              className="bs-tactile inline-flex items-center gap-1.5 rounded-full bg-[#28458b] px-3 py-1.5 text-[12px] font-bold text-white hover:bg-[#17243a]"
            >
              <CloudUpload className="h-3.5 w-3.5" />
              <span>Upload Photos</span>
            </button>
          </div>
        </div>
        <p className="mt-1 text-[12.5px] text-[#64748b]">{subtitle}</p>
      </div>

      <div className="flex-1 space-y-3 p-4">
        {photos.length === 0 ? (
          <button
            type="button"
            onClick={onUploadClick}
            className={`bs-tactile flex w-full flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-10 text-center transition-colors ${
              isDragging
                ? 'border-[#28458b] bg-[#eff4fb]'
                : 'border-[#cbd5e1] bg-[#fafbfd] hover:border-[#28458b] hover:bg-[#f4f7fd]'
            }`}
          >
            <ImageIcon className="h-6 w-6 text-[#94a3b8]" />
            <p className="mt-2.5 text-[13.5px] font-semibold text-[#475569]">
              Drop multiple {stageLabel} photos here, or click to browse
            </p>
            <p className="mt-0.5 text-[12px] text-[#94a3b8]">
              Select one or multiple images from your device, or pick from Media Library.
            </p>
          </button>
        ) : (
          <>
            {photos.map((photo, idx) => (
              <div
                key={photo.id}
                className="flex flex-col gap-3 rounded-2xl border border-[#e5e9f0] bg-[#fafbfd] p-3 sm:flex-row"
              >
                <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-xl bg-white sm:h-24 sm:w-32">
                  <ShimmerImage
                    src={photo.img}
                    alt={photo.caption || `${stage} photo ${idx + 1}`}
                    toneKey={`editor-stage-${photo.id}`}
                    className="h-full w-full object-cover"
                  />
                  {idx === 0 && (
                    <span className="absolute top-1.5 left-1.5 inline-flex items-center rounded-full bg-[#17243a]/88 px-2 py-0.5 text-[10px] font-bold text-white">
                      Cover
                    </span>
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => onSetCover(photo.id)}
                          className="bs-tactile rounded-full border border-[#dce3ee] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#28458b] hover:bg-[#eff4fb]"
                        >
                          Set as cover
                        </button>
                      )}
                      {photos.length > 1 && (
                        <>
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => onMovePhoto(idx, -1)}
                            aria-label="Move photo up"
                            className="bs-tactile inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-[#64748b] hover:text-[#17243a] disabled:opacity-35"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === photos.length - 1}
                            onClick={() => onMovePhoto(idx, 1)}
                            aria-label="Move photo down"
                            className="bs-tactile inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#e2e8f0] bg-white text-[#64748b] hover:text-[#17243a] disabled:opacity-35"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemovePhoto(photo.id)}
                      aria-label="Remove photo"
                      className="bs-tactile inline-flex h-6.5 w-6.5 items-center justify-center rounded-full text-[#94a3b8] hover:bg-[#fef2f2] hover:text-[#cc2222]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <input
                    type="text"
                    value={photo.caption}
                    onChange={(e) => onUpdatePhoto(photo.id, { caption: e.target.value })}
                    placeholder="Photo caption..."
                    className="h-8.5 w-full rounded-lg border border-[#dce3ee] bg-white px-2.5 text-[12.5px] font-medium text-[#17243a] outline-none placeholder:text-[#94a3b8] focus:border-[#28458b]"
                  />

                  <input
                    type="text"
                    value={photo.date ?? ''}
                    onChange={(e) => onUpdatePhoto(photo.id, { date: e.target.value })}
                    placeholder="Date label (e.g. Early 2024)"
                    className="h-8 w-full rounded-lg border border-[#e5e9f0] bg-white px-2.5 text-[11.5px] font-medium text-[#64748b] outline-none placeholder:text-[#94a3b8] focus:border-[#28458b]"
                  />
                </div>
              </div>
            ))}

            {/* Quick Add / Drop More Photos Footer */}
            <button
              type="button"
              onClick={onUploadClick}
              className={`bs-tactile flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed px-4 py-3 text-[12.5px] font-semibold transition-colors ${
                isDragging
                  ? 'border-[#28458b] bg-[#eff4fb] text-[#28458b]'
                  : 'border-[#cbd5e1] bg-[#fafbfd] text-[#475569] hover:border-[#28458b] hover:bg-[#f4f7fd] hover:text-[#28458b]'
              }`}
            >
              <CloudUpload className="h-4 w-4" />
              <span>Add or drop more {stageLabel} photos</span>
            </button>
          </>
        )}
      </div>
    </section>
  )
}

function StoryMediaPickerModal({
  stage,
  photos,
  onClose,
  onConfirm,
}: {
  stage: PhotoStage
  photos: AdminOutletContext['mediaLibrary']
  onClose: () => void
  onConfirm: (selectedIds: string[]) => void
}) {
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return photos
    return photos.filter((p) =>
      `${p.title} ${p.schoolName ?? ''} ${p.districtShort} ${p.summary}`.toLowerCase().includes(q),
    )
  }, [photos, search])

  function toggle(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (selectedIds.length === 0) return
    onConfirm(selectedIds)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Select ${stage} photos from Media Library`}
      className="bs-overlay-enter fixed inset-0 z-[80] flex items-end justify-center bg-[#0b1220]/65 backdrop-blur-[4px] sm:items-center sm:p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="bs-responsive-sheet flex h-[90dvh] w-full max-w-[1100px] flex-col overflow-hidden rounded-t-[24px] bg-white shadow-2xl sm:h-[85vh] sm:rounded-[24px]"
      >
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-[#eff1f5] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2">
            <h3 className="font-heading text-[15.5px] font-bold text-[#17243a]">
              Pick {stage === 'before' ? 'Before' : 'After'} Photos
            </h3>
            <span className="rounded-full bg-[#eff4fb] px-2.5 py-0.5 text-[11.5px] font-bold text-[#28458b]">
              Media Library
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative w-[200px] sm:w-[260px]">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#94a3b8]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search uploaded photos..."
                className="h-8.5 w-full rounded-full border border-[#dce3ee] bg-[#fafbfd] pr-3 pl-8.5 text-[12.5px] text-[#17243a] outline-none focus:border-[#28458b] focus:bg-white"
              />
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close media picker"
              className="bs-tactile inline-flex h-8.5 w-8.5 items-center justify-center rounded-full border border-[#e2e8f0] text-[#475569] hover:border-[#cc2222] hover:bg-[#cc2222] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto bg-[#fafbfd] p-4">
          {filtered.length === 0 ? (
            <div className="py-16 text-center text-[14px] text-[#64748b]">
              No matching photos in the Media Library.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {filtered.map((item) => {
                const active = selectedIds.includes(item.id)
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggle(item.id)}
                    aria-pressed={active}
                    className={`group flex flex-col overflow-hidden rounded-[14px] border bg-white text-left transition-all ${
                      active
                        ? 'border-[#28458b] ring-2 ring-[#28458b]/25'
                        : 'border-[#e5e9f0] hover:border-[#28458b]/45'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#eef2f6]">
                      <ShimmerImage
                        src={item.thumbnail}
                        alt={item.title}
                        toneKey={`story-picker-${item.id}`}
                        className="h-full w-full object-cover"
                      />
                      <span
                        className={`absolute top-1.5 right-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                          active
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
                        {item.schoolName || item.districtShort}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#eff1f5] bg-white px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2 text-[13px] text-[#64748b]">
            <strong className="text-[#17243a]">{selectedIds.length} selected</strong>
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
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="bs-tactile rounded-full border border-[#dce3ee] bg-white px-4 py-2 text-[13px] font-semibold text-[#475569]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={selectedIds.length === 0}
              className="bs-tactile inline-flex items-center gap-1.5 rounded-full bg-[#28458b] px-5 py-2 font-heading text-[13px] font-bold text-white hover:bg-[#17243a] disabled:cursor-not-allowed disabled:bg-[#cbd5e1] disabled:text-[#64748b]"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Add Selected ({selectedIds.length})</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
