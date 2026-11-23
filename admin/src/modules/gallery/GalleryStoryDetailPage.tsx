import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BookOpen,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  MapPin,
  Pencil,
  Quote,
  Settings2,
  Tag,
  Trash2,
  X,
} from 'lucide-react'
import { ShimmerImage } from '@brightstart/ui'
import type { AdminOutletContext } from '@/components/AdminLayout'

type DetailSection = 'overview' | 'before' | 'after' | 'voice'

export function GalleryStoryDetailPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { storyId } = useParams<{ storyId: string }>()
  const { stories, storyCategories, toggleStoryVisibility, deleteStory } =
    useOutletContext<AdminOutletContext>()

  const routeToast = (location.state as { storyToast?: string } | null)?.storyToast ?? null
  const [toast, setToast] = useState<string | null>(routeToast)
  const [activeSection, setActiveSection] = useState<DetailSection>('overview')
  const [infoOpen, setInfoOpen] = useState(true)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    if (!routeToast) return
    navigate(location.pathname, { replace: true, state: null })
  }, [routeToast, location.pathname, navigate])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const story = stories.find((s) => s.id === storyId) ?? null

  if (!story) {
    return (
      <div className="bs-page-enter flex min-h-dvh flex-col bg-white">
        <header className="flex h-14 items-center border-b border-[#f1f3f6] px-4 sm:px-6">
          <button
            type="button"
            onClick={() => navigate('/gallery/stories')}
            className="bs-tactile inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[13.5px] font-semibold text-[#475569] hover:bg-[#f1f5f9] hover:text-[#17243a]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Impact Stories</span>
          </button>
        </header>

        <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center px-6 text-center">
          <BookOpen className="h-8 w-8 text-[#94a3b8]" />
          <h1 className="mt-4 font-heading text-[20px] font-bold text-[#17243a]">
            Story not found
          </h1>
          <p className="mt-1.5 text-[14px] text-[#64748b]">
            This story may have been removed or does not exist.
          </p>
          <button
            type="button"
            onClick={() => navigate('/gallery/stories')}
            className="bs-tactile mt-5 rounded-full bg-[#28458b] px-5 py-2.5 font-heading text-[13.5px] font-bold text-white hover:bg-[#17243a]"
          >
            Back to Impact Stories
          </button>
        </div>
      </div>
    )
  }

  const category = story.categoryId
    ? (storyCategories.find((c) => c.id === story.categoryId) ?? null)
    : null
  const isPublic = story.visibility !== 'private'
  const beforeCover = story.beforeImages[0]?.img
  const afterCover = story.afterImages[0]?.img

  const sections: { key: DetailSection; label: string; count?: string }[] = [
    { key: 'overview', label: 'Story' },
    { key: 'before', label: 'Before', count: String(story.beforeImages.length) },
    { key: 'after', label: 'After', count: String(story.afterImages.length) },
    { key: 'voice', label: 'Field Voice' },
  ]

  const metaRows: { label: string; value: string }[] = [
    { label: 'School', value: story.schoolName },
    { label: 'District', value: story.districtShort },
    { label: 'Community', value: story.community },
    { label: 'Category', value: category ? category.name : 'Uncategorized' },
    { label: 'Pillar', value: story.pillar },
    { label: 'Timeline', value: `${story.beforeDate} → ${story.afterDate}` },
    {
      label: 'Photos',
      value: `${story.beforeImages.length} before · ${story.afterImages.length} after`,
    },
    { label: 'Updated', value: story.updatedLabel },
  ]

  function handleDelete() {
    if (!story) return
    deleteStory(story.id)
    navigate('/gallery/stories', {
      replace: true,
      state: { storyToast: `Deleted "${story.title}".` },
    })
  }

  return (
    <div className="bs-page-enter flex min-h-dvh flex-col bg-white">
      {/* Minimal Top Bar Inside Admin Shell (Matches Upload Page Simplicity) */}
      <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#f1f3f6] bg-white/95 px-4 backdrop-blur-xs sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/gallery/stories')}
            className="bs-tactile inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[13.5px] font-semibold text-[#475569] hover:bg-[#f1f5f9] hover:text-[#17243a]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Impact Stories</span>
          </button>

          {category && (
            <span
              className="hidden items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-semibold sm:inline-flex"
              style={{
                borderColor: `${category.color}35`,
                backgroundColor: `${category.color}12`,
                color: category.color,
              }}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: category.color }}
              />
              <span>{category.name}</span>
            </span>
          )}
        </div>

        {/* Right Controls: Public/Private Toggle + Edit Story + Story Info Toggle */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => toggleStoryVisibility(story.id, isPublic ? 'private' : 'public')}
            title={isPublic ? 'Switch to Private' : 'Switch to Public'}
            className={`bs-tactile hidden h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold sm:inline-flex ${
              isPublic
                ? 'border-[#cbead8] bg-[#f2fbf6] text-[#0e6b40] hover:bg-[#e1f5e9]'
                : 'border-[#dce3ee] bg-[#f8fafc] text-[#475569] hover:border-[#28458b] hover:text-[#28458b]'
            }`}
          >
            {isPublic ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span>{isPublic ? 'Public' : 'Private'}</span>
          </button>

          <button
            type="button"
            onClick={() => navigate(`/gallery/stories/${story.id}/edit`)}
            className="bs-tactile inline-flex h-9 items-center gap-1.5 rounded-full bg-[#28458b] px-4 font-heading text-[13px] font-bold text-white shadow-[0_8px_20px_-8px_rgba(40,69,139,0.5)] hover:bg-[#17243a]"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit Story</span>
          </button>

          <button
            type="button"
            aria-pressed={infoOpen}
            aria-label={infoOpen ? 'Hide story info' : 'Show story info'}
            onClick={() => setInfoOpen((prev) => !prev)}
            className={`bs-tactile inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${
              infoOpen
                ? 'border-[#28458b]/30 bg-[#eff4fb] text-[#28458b] hover:bg-[#e3ecfa]'
                : 'border-[#dce3ee] bg-white text-[#17243a] shadow-[0_2px_8px_-4px_rgba(23,36,58,0.14)] hover:border-[#28458b] hover:text-[#28458b]'
            }`}
          >
            <Settings2 className="h-4 w-4 shrink-0" />
            <span className="hidden md:inline">{infoOpen ? 'Hide Info' : 'Story Info'}</span>
          </button>
        </div>
      </header>

      {/* Main Content + Floating Right Story Info Card */}
      <div className="mx-auto flex min-h-0 w-full max-w-[1440px] flex-1 flex-col items-start px-4 py-6 sm:px-6 lg:flex-row">
        {/* Left Simple Editorial View */}
        <section className="order-2 flex w-full min-w-0 flex-1 flex-col space-y-6 lg:order-1">
          {toast && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#cbead8] bg-[#f2fbf6] px-4 py-3 text-[13.5px] font-semibold text-[#0e6b40]">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{toast}</span>
              </span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setToast(null)}
                className="rounded-full p-1 text-[#0e6b40]/70 hover:bg-[#e1f5e9] hover:text-[#0e6b40]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Headline & Context */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-[12.5px] font-semibold text-[#64748b]">
              <span>
                {story.beforeDate} → {story.afterDate}
              </span>
              {story.impactMetric && (
                <>
                  <span className="text-[#cbd5e1]">·</span>
                  <span className="inline-flex items-center rounded-full bg-[#eaf7f0] px-2.5 py-0.5 text-[12px] font-bold text-[#0e6b40]">
                    {story.impactMetric}
                  </span>
                </>
              )}
            </div>

            <h1 className="font-editorial text-[26px] leading-snug font-semibold tracking-[-0.02em] text-[#17243a] sm:text-[32px]">
              {story.title}
            </h1>

            <p className="flex flex-wrap items-center gap-2 text-[14px] font-semibold text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="h-4 w-4 text-[#0e6b40]" />
                <span>{story.schoolName}</span>
              </span>
              <span className="text-[#cbd5e1]">·</span>
              <span className="inline-flex items-center gap-1 text-[#64748b]">
                <MapPin className="h-3.5 w-3.5 text-[#94a3b8]" />
                <span>{story.districtShort}</span>
              </span>
            </p>
          </div>

          {/* Simple Section Tabs */}
          <div
            role="tablist"
            aria-label="Story detail sections"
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

          {/* SECTION: Story Overview (Covers + Snapshots + 3 Narrative Stages) */}
          {activeSection === 'overview' && (
            <div key="detail-overview" className="bs-page-enter space-y-6">
              {/* Split Before / After Cover (Click to open full Before/After photo collection) */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setActiveSection('before')}
                  className="group relative overflow-hidden rounded-[20px] border border-[#f5d093]/70 bg-[#fafbfd] text-left"
                >
                  {beforeCover ? (
                    <ShimmerImage
                      src={beforeCover}
                      alt="Before cover"
                      toneKey={`detail-cover-before-${story.id}`}
                      wrapperClassName="relative block aspect-[16/10] w-full overflow-hidden"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="flex aspect-[16/10] items-center justify-center text-[13px] text-[#94a3b8]">
                      No Before photo yet
                    </div>
                  )}
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-[#fef3dc]/95 px-2.5 py-0.5 text-[11.5px] font-extrabold text-[#b45309] shadow-xs">
                    <Clock className="h-3 w-3" />
                    <span>
                      Before · {story.beforeDate}
                      {story.beforeImages.length > 1
                        ? ` · ${story.beforeImages.length} photos`
                        : ''}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveSection('after')}
                  className="group relative overflow-hidden rounded-[20px] border border-[#cbead8] bg-[#fafbfd] text-left"
                >
                  {afterCover ? (
                    <ShimmerImage
                      src={afterCover}
                      alt="After cover"
                      toneKey={`detail-cover-after-${story.id}`}
                      wrapperClassName="relative block aspect-[16/10] w-full overflow-hidden"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="flex aspect-[16/10] items-center justify-center text-[13px] text-[#94a3b8]">
                      No After photo yet
                    </div>
                  )}
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-[#eaf7f0]/95 px-2.5 py-0.5 text-[11.5px] font-extrabold text-[#0e6b40] shadow-xs">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>
                      After · {story.afterDate}
                      {story.afterImages.length > 1
                        ? ` · ${story.afterImages.length} photos`
                        : ''}
                    </span>
                  </span>
                </button>
              </div>

              {/* Clean 3-Stage Story Narrative */}
              <div className="space-y-4">
                {[
                  {
                    badge: '01 · Before',
                    title: 'Baseline Situation',
                    badgeClass: 'bg-[#fef3dc] text-[#b45309]',
                    body: story.beforeStory || story.beforeSummary,
                  },
                  {
                    badge: '02 · Intervention',
                    title: 'BrightStart Support',
                    badgeClass: 'bg-[#eff4fb] text-[#28458b]',
                    body: story.intervention,
                  },
                  {
                    badge: '03 · After',
                    title: 'Outcome & Transformation',
                    badgeClass: 'bg-[#eaf7f0] text-[#0e6b40]',
                    body: story.afterStory || story.afterSummary,
                  },
                ].map((stage) => (
                  <div
                    key={stage.badge}
                    className="rounded-2xl border border-[#eff1f5] bg-[#fafbfd] p-5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-heading text-[11px] font-extrabold tracking-[0.04em] uppercase ${stage.badgeClass}`}
                      >
                        {stage.badge}
                      </span>
                      <h2 className="font-heading text-[14.5px] font-bold text-[#17243a]">
                        {stage.title}
                      </h2>
                    </div>
                    <p className="mt-2.5 text-[15px] leading-relaxed text-[#334155]">
                      {stage.body || 'Not written yet.'}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION: Before Photos */}
          {activeSection === 'before' && (
            <div key="detail-before" className="bs-page-enter">
              {story.beforeImages.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-[#cbd5e1] bg-[#fafbfd] py-14 text-center text-[14px] text-[#64748b]">
                  No Before photos attached yet. Click <strong>Edit Story</strong> to add photos.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {story.beforeImages.map((photo, idx) => (
                    <figure
                      key={photo.id}
                      className="overflow-hidden rounded-[20px] border border-[#e5e9f0] bg-white"
                    >
                      <div className="relative aspect-[16/10] bg-[#f4f6fa]">
                        <ShimmerImage
                          src={photo.img}
                          alt={photo.caption || `Before photo ${idx + 1}`}
                          toneKey={`detail-before-${photo.id}`}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute top-2.5 left-2.5 rounded-full bg-[#fef3dc]/95 px-2.5 py-0.5 text-[11px] font-bold text-[#b45309]">
                          {idx === 0 ? 'Cover · Before' : `Before #${idx + 1}`}
                        </span>
                      </div>
                      <figcaption className="p-4 text-[13.5px] leading-relaxed text-[#475569]">
                        {photo.caption || 'No caption entered.'}
                        {photo.date && (
                          <span className="mt-1 block text-[12px] font-semibold text-[#94a3b8]">
                            {photo.date}
                          </span>
                        )}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SECTION: After Photos */}
          {activeSection === 'after' && (
            <div key="detail-after" className="bs-page-enter">
              {story.afterImages.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-[#cbd5e1] bg-[#fafbfd] py-14 text-center text-[14px] text-[#64748b]">
                  No After photos attached yet. Click <strong>Edit Story</strong> to add photos.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {story.afterImages.map((photo, idx) => (
                    <figure
                      key={photo.id}
                      className="overflow-hidden rounded-[20px] border border-[#e5e9f0] bg-white"
                    >
                      <div className="relative aspect-[16/10] bg-[#f4f6fa]">
                        <ShimmerImage
                          src={photo.img}
                          alt={photo.caption || `After photo ${idx + 1}`}
                          toneKey={`detail-after-${photo.id}`}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute top-2.5 left-2.5 rounded-full bg-[#eaf7f0]/95 px-2.5 py-0.5 text-[11px] font-bold text-[#0e6b40]">
                          {idx === 0 ? 'Cover · After' : `After #${idx + 1}`}
                        </span>
                      </div>
                      <figcaption className="p-4 text-[13.5px] leading-relaxed text-[#475569]">
                        {photo.caption || 'No caption entered.'}
                        {photo.date && (
                          <span className="mt-1 block text-[12px] font-semibold text-[#94a3b8]">
                            {photo.date}
                          </span>
                        )}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SECTION: Field Voice */}
          {activeSection === 'voice' && (
            <div key="detail-voice" className="bs-page-enter">
              {story.quote?.text ? (
                <blockquote className="rounded-[22px] border border-[#f5e3c2] bg-[#fffbf2] p-6 sm:p-7">
                  <Quote className="h-7 w-7 text-[#e58d0b]" />
                  <p className="mt-3 font-editorial text-[21px] leading-relaxed text-[#17243a]">
                    &ldquo;{story.quote.text}&rdquo;
                  </p>
                  <footer className="mt-4 text-[14px]">
                    <strong className="font-heading text-[#17243a]">
                      {story.quote.author || 'Field Educator'}
                    </strong>
                    {story.quote.role && (
                      <span className="text-[#64748b]"> · {story.quote.role}</span>
                    )}
                  </footer>
                </blockquote>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#cbd5e1] bg-[#fafbfd] py-14 text-center">
                  <Quote className="h-6 w-6 text-[#94a3b8]" />
                  <p className="mt-3 font-heading text-[15px] font-bold text-[#17243a]">
                    No field quote added yet
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate(`/gallery/stories/${story.id}/edit`)}
                    className="bs-tactile mt-4 rounded-full border border-[#dce3ee] bg-white px-4 py-1.5 text-[13px] font-semibold text-[#28458b] hover:border-[#28458b]"
                  >
                    Add Quote in Editor
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right Floating Collapsible Story Info Card */}
        <aside
          aria-hidden={!infoOpen}
          className={`order-1 shrink-0 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:sticky lg:top-20 lg:order-2 ${
            infoOpen
              ? 'mb-6 max-h-[960px] w-full opacity-100 lg:mb-0 lg:ml-6 lg:w-[330px] xl:w-[350px]'
              : 'pointer-events-none mb-0 max-h-0 w-full overflow-hidden opacity-0 lg:ml-0 lg:w-0 lg:max-h-[960px]'
          }`}
        >
          <div className="space-y-4 rounded-[24px] border border-[#e5e9f0] bg-white p-5 shadow-[0_18px_46px_-18px_rgba(23,36,58,0.18),0_4px_14px_-6px_rgba(23,36,58,0.06)] lg:w-[330px] xl:w-[350px]">
            <div className="border-b border-[#f1f3f6] pb-3.5">
              <h2 className="font-heading text-[14.5px] font-bold text-[#17243a]">Story Info</h2>
              <p className="text-[12px] text-[#64748b]">Visibility &amp; details</p>
            </div>

            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-[#475569]">
                <Eye className="h-3.5 w-3.5 text-[#0e6b40]" />
                <span>Visibility</span>
              </p>
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-1 text-[12px] font-semibold">
                <button
                  type="button"
                  onClick={() => toggleStoryVisibility(story.id, 'public')}
                  className={`bs-tactile inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 ${
                    isPublic
                      ? 'bg-[#0e6b40] text-white shadow-xs'
                      : 'text-[#64748b] hover:text-[#17243a]'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Public</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleStoryVisibility(story.id, 'private')}
                  className={`bs-tactile inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 ${
                    !isPublic
                      ? 'bg-[#28458b] text-white shadow-xs'
                      : 'text-[#64748b] hover:text-[#17243a]'
                  }`}
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Private</span>
                </button>
              </div>
            </div>

            {/* Compact Metadata Rows */}
            <dl className="divide-y divide-[#f3f5f8] text-[13px]">
              {metaRows.map((row) => (
                <div key={row.label} className="flex items-start justify-between gap-4 py-2.5">
                  <dt className="shrink-0 font-medium text-[#64748b]">{row.label}</dt>
                  <dd className="text-right font-semibold text-[#17243a]">{row.value}</dd>
                </div>
              ))}
            </dl>

            {!category && (
              <div className="flex items-center gap-2 rounded-xl bg-[#f8fafc] px-3 py-2 text-[12px] font-medium text-[#64748b]">
                <Tag className="h-3.5 w-3.5 text-[#94a3b8]" />
                <span>Assign a Story Category in Edit Story.</span>
              </div>
            )}

            {/* Delete Story Zone */}
            <div className="border-t border-[#f1f3f6] pt-3.5">
              {confirmDelete ? (
                <div className="space-y-2.5 rounded-xl border border-[#fecaca] bg-[#fef2f2] p-3">
                  <p className="text-[12.5px] font-semibold text-[#991b1b]">
                    Permanently delete this story?
                  </p>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="bs-tactile rounded-full border border-[#e2e8f0] bg-white px-3 py-1 text-[12px] font-semibold text-[#475569]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleDelete}
                      className="bs-tactile inline-flex items-center gap-1 rounded-full bg-[#cc2222] px-3.5 py-1 text-[12px] font-bold text-white hover:bg-[#991b1b]"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="bs-tactile inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#fecaca] bg-[#fef2f2]/60 px-4 py-2 text-[12.5px] font-bold text-[#cc2222] hover:bg-[#cc2222] hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete Story</span>
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
