export type CategoryScope = 'gallery' | 'stories'
export type CategoryVisibility = 'public' | 'private'
export type MediaVisibility = 'public' | 'private'

export interface DistrictOption {
  key: string
  short: string
  name: string
  schools: string[]
}

export const BRIGHTSTART_DISTRICTS: DistrictOption[] = [
  {
    key: 'ahanta-west',
    short: 'Ahanta-West',
    name: 'Ahanta-West Municipal Assembly',
    schools: ['Cape 3 Points M/A Basic School', 'Miemia M/A Basic School'],
  },
  {
    key: 'shama',
    short: 'Shama',
    name: 'Shama District Assembly',
    schools: ['Shama Junction D/A Primary School', 'Abuesi Methodist Basic School (A & B)'],
  },
  {
    key: 'stma',
    short: 'STMA',
    name: 'Sekondi-Takoradi Metropolitan Assembly',
    schools: [
      'St. John The Baptist Catholic Primary (Essaman)',
      'Gethsemane M/A Basic School',
    ],
  },
  {
    key: 'ekma',
    short: 'EKMA',
    name: 'Effia-Kwesimintsim Municipal Assembly',
    schools: ['Tanokrom M/A Basic School (A & B)', 'Whindo Methodist Primary/KG School'],
  },
  {
    key: 'nzema-east',
    short: 'Nzema-East',
    name: 'Nzema-East Municipal Assembly',
    schools: ['Brawire/Akyinim M/A Basic School', 'Apewosika M/A Basic School'],
  },
  {
    key: 'ellembele',
    short: 'Ellembele',
    name: 'Ellembelle District Assembly',
    schools: ['Ankobra Catholic Basic School', 'Santaso M/A Primary/JHS School'],
  },
  {
    key: 'jomoro',
    short: 'Jomoro',
    name: 'Jomoro Municipal Assembly',
    schools: ['Nana Ayebie Amihere M/A Basic School', 'Effasu M/A Primary and JHS'],
  },
]

const SCHOOL_DISTRICT_LOOKUP = new Map<string, string>(
  BRIGHTSTART_DISTRICTS.flatMap((d) => d.schools.map((school) => [school, d.short] as const)),
)

const SCHOOL_COMMUNITY_LOOKUP = new Map<string, string>([
  ['Cape 3 Points M/A Basic School', 'Cape Three Points'],
  ['Miemia M/A Basic School', 'Miemia'],
  ['Shama Junction D/A Primary School', 'Shama Junction'],
  ['Abuesi Methodist Basic School (A & B)', 'Abuesi'],
  ['St. John The Baptist Catholic Primary (Essaman)', 'Essaman'],
  ['Gethsemane M/A Basic School', 'Sekondi-Takoradi'],
  ['Tanokrom M/A Basic School (A & B)', 'Tanokrom'],
  ['Whindo Methodist Primary/KG School', 'Whindo'],
  ['Brawire/Akyinim M/A Basic School', 'Brawire • Akyinim'],
  ['Apewosika M/A Basic School', 'Apewosika'],
  ['Ankobra Catholic Basic School', 'Ankobra'],
  ['Santaso M/A Primary/JHS School', 'Santaso'],
  ['Nana Ayebie Amihere M/A Basic School', 'Half Assini'],
  ['Effasu M/A Primary and JHS', 'Effasu'],
])

export function getDistrictForSchool(schoolName: string): string {
  return schoolName ? (SCHOOL_DISTRICT_LOOKUP.get(schoolName) ?? '') : ''
}

export function getCommunityForSchool(schoolName: string): string {
  return schoolName ? (SCHOOL_COMMUNITY_LOOKUP.get(schoolName) ?? '') : ''
}

export const PARTNER_SCHOOL_GROUPS = BRIGHTSTART_DISTRICTS.map((d) => ({
  label: d.short,
  options: d.schools.map((school) => ({
    value: school,
    label: school,
    hint: SCHOOL_COMMUNITY_LOOKUP.get(school) ?? d.short,
  })),
}))

export function buildPartnerSchoolGroups(
  schools: ReadonlyArray<{ name: string; community: string; districtShortName: string }>,
) {
  if (schools.length === 0) return PARTNER_SCHOOL_GROUPS
  const byDistrict = new Map<string, { value: string; label: string; hint: string }[]>()
  for (const s of schools) {
    const group = byDistrict.get(s.districtShortName) ?? []
    group.push({
      value: s.name,
      label: s.name,
      hint: s.community || s.districtShortName,
    })
    byDistrict.set(s.districtShortName, group)
  }
  return Array.from(byDistrict.entries()).map(([label, options]) => ({ label, options }))
}

export interface LinkedCategoryItem {
  id: string
  /** Underlying object storage key (returned by API for linking media to schools, districts, partners, stories) */
  objectKey?: string
  /** Display title (or accessible label when `hasTitle` is false) */
  title: string
  /** Whether the media item carries an explicit admin-entered title */
  hasTitle?: boolean
  /** Assigned BrightStart partner school, when applicable */
  schoolName?: string
  subtitle: string
  districtShort: string
  date: string
  thumbnail: string
  /** Optional local or hosted video URL for uploaded video playback */
  videoUrl?: string
  mediaType?: 'image' | 'video'
  duration?: string
  /** Visibility in the Media Library (public vs. private) */
  visibility?: MediaVisibility
  /** Exact file size in bytes (used to compute live total uploaded storage) */
  fileSizeBytes?: number
  /** Human-readable file size, e.g. "2.4 MB" */
  fileSizeLabel?: string
  /** Natural masonry card aspect hint matching the public gallery wall */
  aspectClass?: string
  summary: string
  /** All assigned gallery category IDs (many-to-many) */
  categoryIds?: string[]
  /** ID of the designated primary category for badge display */
  primaryCategoryId?: string | null
}

export interface CategoryRecord {
  id: string
  name: string
  slug: string
  color: string
  itemCount: number
  visibility: CategoryVisibility
  createdAt: string
  updatedLabel: string
  linkedItems: LinkedCategoryItem[]
}

export const CATEGORY_ACCENT_PALETTE = [
  { hex: '#28458b', label: 'Royal Blue' },
  { hex: '#0e6b40', label: 'STCCI Green' },
  { hex: '#e58d0b', label: 'BrightStart Amber' },
  { hex: '#7e22ce', label: 'Deep Violet' },
  { hex: '#0369a1', label: 'Coastal Blue' },
] as const

/**
 * Already-uploaded BrightStart gallery photos & videos available in the Media Library.
 * Categories can only link items from this uploaded library (never offline file uploads).
 */
export const UPLOADED_GALLERY_MEDIA: LinkedCategoryItem[] = [
  {
    id: 'custom-stem-fair-1',
    title: 'Western Region Inter-School STEM Exhibition',
    hasTitle: true,
    schoolName: 'St. John The Baptist Catholic Primary (Essaman)',
    subtitle: 'Sekondi-Takoradi • Exhibition',
    districtShort: 'STMA',
    date: '2026-02-18',
    thumbnail: '/STEM.jpg',
    mediaType: 'image',
    visibility: 'public',
    fileSizeLabel: '1.8 MB',
    aspectClass: 'aspect-[4/3]',
    summary:
      'Students presenting prototype circuits and science experiments during the regional Bright Start STEM exhibition.',
  },
  {
    id: 'custom-partner-visit-1',
    title: 'Jubilee & TEN Partners Field Monitoring Visit',
    hasTitle: true,
    schoolName: 'Abuesi Methodist Basic School (A & B)',
    subtitle: 'Abuesi • Field Tour',
    districtShort: 'Shama',
    date: '2026-01-24',
    thumbnail: '/images/schools/abuesi.jpg',
    mediaType: 'image',
    visibility: 'public',
    fileSizeLabel: '2.4 MB',
    aspectClass: 'aspect-[3/4]',
    summary:
      'Sponsor representatives touring renovated early-grade classrooms and observing interactive STEM lessons.',
  },
  {
    id: 'custom-community-1',
    title: 'Coastal Community Stakeholder Durbar',
    hasTitle: true,
    schoolName: 'Cape 3 Points M/A Basic School',
    subtitle: 'Cape Three Points • Community Event',
    districtShort: 'Ahanta-West',
    date: '2025-11-12',
    thumbnail: '/images/schools/cape3.jpg',
    mediaType: 'image',
    visibility: 'public',
    fileSizeLabel: '2.1 MB',
    aspectClass: 'aspect-[4/3]',
    summary:
      'Parents, chiefs, GES leaders, and STCCI coordinators celebrating classroom upgrades and student progress.',
  },
  {
    id: 'workshop-chalkboard',
    title: 'Numeracy & Problem Solving Workshop',
    hasTitle: true,
    schoolName: 'Gethsemane M/A Basic School',
    subtitle: 'Coastal Western Region • Classroom Focus',
    districtShort: 'STMA',
    date: '2026-02-24',
    thumbnail: '/hero-student.png',
    mediaType: 'video',
    duration: '1:54',
    visibility: 'public',
    fileSizeLabel: '14.2 MB',
    aspectClass: 'aspect-[4/5]',
    summary:
      'Early-grade learners developing foundational mathematics confidence through guided chalkboard exercises.',
  },
  {
    id: 'workshop-circuits',
    title: 'Electronics & Circuit Prototyping Workshop',
    hasTitle: true,
    schoolName: 'Shama Junction D/A Primary School',
    subtitle: 'Western Region STEM Hub • Applied Physics',
    districtShort: 'Shama',
    date: '2026-03-04',
    thumbnail: '/ste.jpg',
    mediaType: 'image',
    visibility: 'public',
    fileSizeLabel: '1.6 MB',
    aspectClass: 'aspect-[4/3]',
    summary:
      'Breadboard prototyping and hands-on circuit workshops introducing learners to electrical engineering fundamentals.',
  },
  {
    id: 'workshop-lab',
    title: 'Hands-On Engineering & Lab Practical Workshop',
    hasTitle: true,
    schoolName: 'Tanokrom M/A Basic School (A & B)',
    subtitle: 'Sekondi-Takoradi Hub • Practical Discovery',
    districtShort: 'EKMA',
    date: '2025-09-08',
    thumbnail: '/STEM.jpg',
    mediaType: 'video',
    duration: '2:18',
    visibility: 'public',
    fileSizeLabel: '18.6 MB',
    aspectClass: 'aspect-[4/5]',
    summary:
      'Applied technical learning tools and practical science instrumentation empowering students beyond textbooks.',
  },
  {
    id: 'workshop-classroom',
    title: 'Active Early-Grade Educator Coaching Session',
    hasTitle: false,
    schoolName: 'Cape 3 Points M/A Basic School',
    subtitle: 'Western Region Corridor • Teacher Facilitation',
    districtShort: 'Ahanta-West',
    date: '2025-05-16',
    thumbnail: '/teach.png',
    mediaType: 'image',
    visibility: 'public',
    fileSizeLabel: '1.2 MB',
    aspectClass: 'aspect-[4/3]',
    summary:
      'Educators trained under the Bright Start capacity-building program leading engaging, resource-rich sessions.',
  },
  {
    id: 'school-stjohn-campus',
    title: 'St. John The Baptist Catholic Primary Campus',
    hasTitle: true,
    schoolName: 'St. John The Baptist Catholic Primary (Essaman)',
    subtitle: 'Essaman • Partner School',
    districtShort: 'STMA',
    date: '2026-03-21',
    thumbnail: '/images/schools/stjohn.jpg',
    mediaType: 'video',
    duration: '1:42',
    visibility: 'public',
    fileSizeLabel: '12.8 MB',
    aspectClass: 'aspect-[3/4]',
    summary:
      'Campus walkthrough highlighting renovated early-grade classrooms and student STEM discovery tables.',
  },
  {
    id: 'school-tanokrom-block',
    title: 'Tanokrom M/A Basic School Classroom Block',
    hasTitle: false,
    schoolName: 'Tanokrom M/A Basic School (A & B)',
    subtitle: 'Tanokrom • Partner School',
    districtShort: 'EKMA',
    date: '2026-02-09',
    thumbnail: '/images/schools/tanokrom.jpg',
    mediaType: 'video',
    duration: '2:05',
    visibility: 'private',
    fileSizeLabel: '16.4 MB',
    aspectClass: 'aspect-[4/3]',
    summary:
      'Applied physics and practical lab spaces supporting both A & B streams at Tanokrom M/A Basic School.',
  },
  {
    id: 'school-ankobra-learners',
    title: 'Ankobra Catholic Basic School Learning Space',
    hasTitle: true,
    schoolName: 'Ankobra Catholic Basic School',
    subtitle: 'Ankobra • Partner School',
    districtShort: 'Ellembele',
    date: '2026-01-15',
    thumbnail: '/images/schools/ankobra.jpg',
    mediaType: 'image',
    visibility: 'public',
    fileSizeLabel: '2.1 MB',
    aspectClass: 'aspect-[4/5]',
    summary:
      'Early-grade reading and numeracy classroom equipped with Bright Start visual learning charts.',
  },
  {
    id: 'school-effasu-corridor',
    title: 'Effasu M/A Primary and JHS Courtyard',
    hasTitle: true,
    schoolName: 'Effasu M/A Primary and JHS',
    subtitle: 'Effasu • Partner School',
    districtShort: 'Jomoro',
    date: '2025-11-27',
    thumbnail: '/images/schools/efasu.jpg',
    mediaType: 'image',
    visibility: 'public',
    fileSizeLabel: '2.5 MB',
    aspectClass: 'aspect-[4/3]',
    summary:
      'Western corridor partner school serving both primary and junior high cohorts with STEM kits.',
  },
  {
    id: 'school-whindo-science',
    title: 'Whindo Methodist Primary/KG Science Activity',
    hasTitle: false,
    schoolName: 'Whindo Methodist Primary/KG School',
    subtitle: 'Whindo • Partner School',
    districtShort: 'EKMA',
    date: '2025-10-11',
    thumbnail: '/images/schools/whindo.jpg',
    mediaType: 'image',
    visibility: 'private',
    fileSizeLabel: '3.9 MB',
    aspectClass: 'aspect-[3/4]',
    summary:
      'Classroom documentation of teacher-led group experiments and STEM resource distribution.',
  },
]

/**
 * Existing Before & After Impact Stories already created in BrightStart.
 * Story categories can only link stories from this existing stories catalog.
 */
export const EXISTING_IMPACT_STORIES: LinkedCategoryItem[] = [
  {
    id: 'story-stjohn-stem',
    title: 'From Textbook-Only Lessons to Active STEM Discovery',
    hasTitle: true,
    schoolName: 'St. John The Baptist Catholic Primary (Essaman)',
    subtitle: 'Before & After Impact Story',
    districtShort: 'STMA',
    date: 'Early 2024 → 2025',
    thumbnail: '/images/schools/stjohn.jpg',
    visibility: 'public',
    aspectClass: 'aspect-[4/3]',
    summary:
      'Students now work in structured lab teams using distributed STEM kits alongside coached teachers.',
  },
  {
    id: 'story-tanokrom-circuits',
    title: 'Introducing Practical Electronics & Applied Physics',
    hasTitle: true,
    schoolName: 'Tanokrom M/A Basic School (A & B)',
    subtitle: 'Before & After Impact Story',
    districtShort: 'EKMA',
    date: 'Mid 2024 → 2026',
    thumbnail: '/images/schools/tanokrom.jpg',
    visibility: 'public',
    aspectClass: 'aspect-[4/5]',
    summary:
      'Learners now build working circuits on breadboards during weekly STEM practical sessions.',
  },
  {
    id: 'story-abuesi-classroom',
    title: 'Re-Energizing Early-Grade Phonics & Numeracy Spaces',
    hasTitle: true,
    schoolName: 'Abuesi Methodist Basic School (A & B)',
    subtitle: 'Before & After Impact Story',
    districtShort: 'Shama',
    date: '2024 Baseline → 2025',
    thumbnail: '/images/schools/abuesi.jpg',
    visibility: 'public',
    aspectClass: 'aspect-[4/3]',
    summary:
      'Color-coded collaborative tables and visual STEM charts now support group-based numeracy sessions.',
  },
  {
    id: 'story-ankobra-numeracy',
    title: 'Building Confident Problem Solvers at the Chalkboard',
    hasTitle: true,
    schoolName: 'Ankobra Catholic Basic School',
    subtitle: 'Before & After Impact Story',
    districtShort: 'Ellembele',
    date: '2024 Baseline → 2025',
    thumbnail: '/images/schools/ankobra.jpg',
    visibility: 'public',
    aspectClass: 'aspect-[3/4]',
    summary:
      'Guided numeracy coaching and LMS lesson plans transformed daily math periods into active demonstrations.',
  },
  {
    id: 'story-cape3-foundation',
    title: 'Strengthening Coastal Classroom Foundations & Coaching',
    hasTitle: true,
    schoolName: 'Cape 3 Points M/A Basic School',
    subtitle: 'Before & After Impact Story',
    districtShort: 'Ahanta-West',
    date: '2024 Baseline → 2025',
    thumbnail: '/images/schools/cape3.jpg',
    visibility: 'public',
    aspectClass: 'aspect-[4/3]',
    summary:
      'Upgraded learning spaces and vibrant classroom facilitation now give coastal pupils a safe start.',
  },
  {
    id: 'story-effasu-campus',
    title: 'Revitalizing Learning Spaces Along the Western Corridor',
    hasTitle: true,
    schoolName: 'Effasu M/A Primary and JHS',
    subtitle: 'Before & After Impact Story',
    districtShort: 'Jomoro',
    date: '2024 Baseline → 2026',
    thumbnail: '/images/schools/efasu.jpg',
    visibility: 'public',
    aspectClass: 'aspect-[4/5]',
    summary:
      'Refurbished campus spaces and organized STEM storage now serve both Primary and JHS cohorts.',
  },
  {
    id: 'story-shama-junction-reading',
    title: 'Closing Early Literacy Gaps with Guided Reading Kits',
    hasTitle: true,
    schoolName: 'Shama Junction D/A Primary School',
    subtitle: 'Before & After Impact Story',
    districtShort: 'Shama',
    date: '2024 Baseline → 2026',
    thumbnail: '/images/schools/shama-junction.jpg',
    visibility: 'public',
    aspectClass: 'aspect-[4/3]',
    summary:
      'Structured phonics workshops and weekly coaching check-ins improved P1–P3 reading fluency across classes.',
  },
  {
    id: 'story-gethsemane-stem',
    title: 'Equipping Coastal Classrooms for Hands-On Science',
    hasTitle: true,
    schoolName: 'Gethsemane M/A Basic School',
    subtitle: 'Before & After Impact Story',
    districtShort: 'STMA',
    date: '2025 Baseline → 2026',
    thumbnail: '/images/schools/gethsemane.jpg',
    visibility: 'private',
    aspectClass: 'aspect-[3/4]',
    summary:
      'New science trays, solar models, and teacher facilitation guides sparked weekly student science clubs.',
  },
]

function pickMedia(ids: string[]): LinkedCategoryItem[] {
  return ids
    .map((id) => UPLOADED_GALLERY_MEDIA.find((item) => item.id === id))
    .filter((item): item is LinkedCategoryItem => Boolean(item))
}

function pickStories(ids: string[]): LinkedCategoryItem[] {
  return ids
    .map((id) => EXISTING_IMPACT_STORIES.find((item) => item.id === id))
    .filter((item): item is LinkedCategoryItem => Boolean(item))
}

export const INITIAL_GALLERY_CATEGORIES: CategoryRecord[] = [
  {
    id: 'gc-1',
    name: 'STEM Fairs',
    slug: 'stem-fairs',
    color: '#7e22ce',
    itemCount: 1,
    visibility: 'public',
    createdAt: '2026-02-18',
    updatedLabel: '3 days ago',
    linkedItems: pickMedia(['custom-stem-fair-1']),
  },
  {
    id: 'gc-3',
    name: 'Partner Visits',
    slug: 'partner-visits',
    color: '#0e6b40',
    itemCount: 1,
    visibility: 'public',
    createdAt: '2026-01-24',
    updatedLabel: '1 week ago',
    linkedItems: pickMedia(['custom-partner-visit-1']),
  },
  {
    id: 'gc-2',
    name: 'Community Outreach',
    slug: 'community-outreach',
    color: '#28458b',
    itemCount: 1,
    visibility: 'public',
    createdAt: '2025-11-12',
    updatedLabel: '1 week ago',
    linkedItems: pickMedia(['custom-community-1']),
  },
  {
    id: 'gc-0',
    name: 'Workshop',
    slug: 'workshop',
    color: '#e58d0b',
    itemCount: 4,
    visibility: 'public',
    createdAt: '2025-05-16',
    updatedLabel: '2 weeks ago',
    linkedItems: pickMedia([
      'workshop-chalkboard',
      'workshop-circuits',
      'workshop-lab',
      'workshop-classroom',
    ]),
  },
]

export const INITIAL_STORY_CATEGORIES: CategoryRecord[] = [
  {
    id: 'sc-1',
    name: 'STEM & Labs',
    slug: 'stem-labs',
    color: '#28458b',
    itemCount: 2,
    visibility: 'public',
    createdAt: '2025-10-12',
    updatedLabel: '5 days ago',
    linkedItems: pickStories(['story-stjohn-stem', 'story-tanokrom-circuits']),
  },
  {
    id: 'sc-2',
    name: 'Teacher Training',
    slug: 'teacher-training',
    color: '#e58d0b',
    itemCount: 2,
    visibility: 'public',
    createdAt: '2025-07-22',
    updatedLabel: '2 weeks ago',
    linkedItems: pickStories(['story-abuesi-classroom', 'story-ankobra-numeracy']),
  },
  {
    id: 'sc-3',
    name: 'Infrastructure',
    slug: 'infrastructure',
    color: '#0e6b40',
    itemCount: 2,
    visibility: 'public',
    createdAt: '2024-11-18',
    updatedLabel: '1 month ago',
    linkedItems: pickStories(['story-cape3-foundation', 'story-effasu-campus']),
  },
]

/** Safely resolves linked items even across React HMR updates and syncs with live catalog items. */
export function resolveCategoryLinkedItems(
  category: CategoryRecord,
  scope: CategoryScope,
  liveCatalog?: LinkedCategoryItem[],
): LinkedCategoryItem[] {
  const catalog = liveCatalog ?? (scope === 'gallery' ? UPLOADED_GALLERY_MEDIA : EXISTING_IMPACT_STORIES)
  const catalogMap = new Map(catalog.map((item) => [item.id, item]))

  if (Array.isArray(category.linkedItems)) {
    return category.linkedItems.map((item) => catalogMap.get(item.id) ?? item)
  }
  const fallbackList = scope === 'gallery' ? INITIAL_GALLERY_CATEGORIES : INITIAL_STORY_CATEGORIES
  return fallbackList.find((c) => c.id === category.id)?.linkedItems ?? []
}

export function toCategorySlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

export function getMediaSizeBytes(item: Pick<LinkedCategoryItem, 'fileSizeBytes' | 'fileSizeLabel'>): number {
  if (typeof item.fileSizeBytes === 'number' && Number.isFinite(item.fileSizeBytes)) {
    return Math.max(0, item.fileSizeBytes)
  }
  if (!item.fileSizeLabel) return 0
  const match = item.fileSizeLabel.trim().match(/^([\d.]+)\s*(B|KB|MB|GB)$/i)
  if (!match) return 0
  const value = Number(match[1])
  if (!Number.isFinite(value)) return 0
  const unit = match[2].toUpperCase()
  if (unit === 'GB') return Math.round(value * 1024 * 1024 * 1024)
  if (unit === 'MB') return Math.round(value * 1024 * 1024)
  if (unit === 'KB') return Math.round(value * 1024)
  return Math.round(value)
}

export function splitStorageDisplay(bytes: number): { value: string; unit: string } {
  if (bytes <= 0) return { value: '0', unit: 'MB' }
  if (bytes < 1024) return { value: String(bytes), unit: 'B' }
  if (bytes < 1024 * 1024) return { value: (bytes / 1024).toFixed(0), unit: 'KB' }
  if (bytes < 1024 * 1024 * 1024) return { value: (bytes / (1024 * 1024)).toFixed(1), unit: 'MB' }
  return { value: (bytes / (1024 * 1024 * 1024)).toFixed(2), unit: 'GB' }
}
