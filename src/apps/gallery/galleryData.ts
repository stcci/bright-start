import { DISTRICTS } from '@/data/brightstart'

export type GalleryCoreCategory = 'all' | 'schools' | 'workshop' | 'stories' | 'saved'
export type GalleryCategory = GalleryCoreCategory | (string & {})
export type GalleryMediaType = 'image' | 'video'
export type GalleryPillarFilter = 'all' | 'training' | 'stem' | 'infrastructure' | 'events'
export type GalleryDateMode = 'after' | 'before' | 'on'
export type GallerySortBy = 'newest' | 'oldest' | 'title'

export interface GalleryCustomCategory {
  slug: string
  label: string
  accentColor: string
}

export const CUSTOM_GALLERY_CATEGORIES: GalleryCustomCategory[] = [
  { slug: 'workshop', label: 'Workshop', accentColor: '#e58d0b' },
  { slug: 'stem-fairs', label: 'STEM Fairs', accentColor: '#28458b' },
  { slug: 'community-outreach', label: 'Community Outreach', accentColor: '#0e6b40' },
  { slug: 'partner-visits', label: 'Partner Visits', accentColor: '#7e22ce' },
]

export interface GalleryFilterState {
  year: string // 'all' | '2024' | '2025' | '2026'
  date: string // '' or 'YYYY-MM-DD'
  dateMode: GalleryDateMode
  mediaType: 'all' | GalleryMediaType
  sortBy: GallerySortBy
}

export const DEFAULT_GALLERY_FILTERS: GalleryFilterState = {
  year: 'all',
  date: '',
  dateMode: 'after',
  mediaType: 'all',
  sortBy: 'newest',
}

export interface GalleryPhotoItem {
  id: string
  title: string
  /** Canonical partner school name for school-based filtering & sorting */
  schoolName?: string
  /** Optional visible title under the gallery card; omitted when an upload has no title. */
  cardTitle?: string
  subtitle: string
  community: string
  districtKey: string
  districtShort: string
  districtName: string
  districtLogo: string
  districtAccent: string
  /** Built-in section ('schools' | 'workshop') or any admin-created custom category slug */
  category: 'schools' | 'workshop' | (string & {})
  /** All assigned category slugs (supports multi-category media) */
  categories?: string[]
  mediaType: GalleryMediaType
  duration?: string
  pillar: Exclude<GalleryPillarFilter, 'all'>
  uploadedAt: string // YYYY-MM-DD
  img: string
  videoUrl?: string
  caption: string
  featured?: boolean
  year: string
}

export interface StoryMediaPhoto {
  img: string
  caption: string
  date?: string
}

export interface JourneyStoryItem {
  id: string
  title: string
  /** Admin-assigned story category used for on-page category filtering */
  storyCategory: string
  /** Slug of the admin-assigned story category (for matching sidebar categories) */
  storyCategorySlug?: string
  schoolName: string
  community: string
  districtKey: string
  districtShort: string
  districtName: string
  districtLogo: string
  pillar: string
  pillarKey: Exclude<GalleryPillarFilter, 'all'>
  uploadedAt: string
  year: string
  beforeImg: string
  afterImg: string
  beforeImages: StoryMediaPhoto[]
  afterImages: StoryMediaPhoto[]
  beforeDate: string
  afterDate: string
  beforeSummary: string
  afterSummary: string
  beforeStory: string
  intervention: string
  afterStory: string
  impactMetric?: string
  quote?: {
    text: string
    author: string
    role: string
  }
}

// Simulate real-world gallery uploads where some photos carry a title and others are untitled
const UNTITLED_CARD_IDS = new Set([
  'ahanta-west-1',
  'shama-0',
  'stma-1',
  'ekma-1',
  'nzema-east-0',
  'ellembele-1',
  'workshop-classroom',
])

// Realistic spread of upload dates, themes, and video highlights across the 3-year project timeline
const SCHOOL_UPLOAD_DATES = [
  '2024-06-18',
  '2024-09-12',
  '2024-11-04',
  '2025-01-22',
  '2025-02-19',
  '2025-03-14',
  '2025-04-28',
  '2025-06-05',
  '2025-08-19',
  '2025-10-11',
  '2025-11-27',
  '2026-01-15',
  '2026-02-09',
  '2026-03-21',
] as const

const SCHOOL_PILLARS: Exclude<GalleryPillarFilter, 'all'>[] = [
  'infrastructure',
  'training',
  'infrastructure',
  'stem',
  'stem',
  'infrastructure',
  'events',
  'infrastructure',
  'stem',
  'events',
  'infrastructure',
  'training',
  'infrastructure',
  'events',
]

const VIDEO_DURATIONS: Record<string, string> = {
  'stma-0': '1:42',
  'shama-1': '1:18',
  'ekma-0': '2:05',
}

const SCHOOL_PHOTOS: GalleryPhotoItem[] = DISTRICTS.flatMap((district, dIdx) =>
  district.schools.map((school, sIdx) => {
    const flatIdx = dIdx * 2 + sIdx
    const id = `${district.key}-${sIdx}`
    const uploadedAt = SCHOOL_UPLOAD_DATES[flatIdx % SCHOOL_UPLOAD_DATES.length]
    const year = uploadedAt.slice(0, 4)
    const duration = VIDEO_DURATIONS[id]

    return {
      id,
      title: school.name,
      schoolName: school.name,
      cardTitle: UNTITLED_CARD_IDS.has(id) ? undefined : school.name,
      subtitle: `${district.short} • ${school.community}`,
      community: school.community,
      districtKey: district.key,
      districtShort: district.short,
      districtName: district.name,
      districtLogo: district.logo,
      districtAccent: district.accent,
      category: 'schools' as const,
      mediaType: duration ? ('video' as const) : ('image' as const),
      duration,
      pillar: SCHOOL_PILLARS[flatIdx % SCHOOL_PILLARS.length],
      uploadedAt,
      img: school.img,
      caption: `Participating Bright Start partner public school in ${school.community}, ${district.name}, receiving STEM materials, teacher capacity coaching, and classroom support.`,
      featured: (dIdx === 2 && sIdx === 0) || (dIdx === 0 && sIdx === 0),
      year,
    }
  })
)

const WORKSHOP_PHOTOS: GalleryPhotoItem[] = [
  {
    id: 'workshop-chalkboard',
    title: 'Numeracy & Problem Solving Workshop',
    cardTitle: 'Numeracy & Problem Solving Workshop',
    subtitle: 'Western Region • Classroom Focus',
    community: 'Coastal Western Region',
    districtKey: 'stma',
    districtShort: 'STMA',
    districtName: 'Sekondi-Takoradi Metropolitan Assembly',
    districtLogo: '/images/districts/stma.png',
    districtAccent: '#28458b',
    category: 'workshop',
    mediaType: 'video',
    duration: '1:54',
    pillar: 'training',
    uploadedAt: '2026-02-24',
    img: '/hero-student.png',
    caption:
      'Early-grade learners developing foundational mathematics confidence through guided chalkboard exercises and interactive STEM lessons.',
    featured: true,
    year: '2026',
  },
  {
    id: 'workshop-classroom',
    title: 'Active Early-Grade Educator Coaching Session',
    subtitle: 'Western Region • Teacher Facilitation',
    community: 'Western Region Coastal Corridor',
    districtKey: 'ahanta-west',
    districtShort: 'Ahanta-West',
    districtName: 'Ahanta-West Municipal Assembly',
    districtLogo: '/images/districts/ahanta-west.png',
    districtAccent: '#15803d',
    category: 'workshop',
    mediaType: 'image',
    pillar: 'training',
    uploadedAt: '2025-05-16',
    img: '/teach.png',
    caption:
      'Educators trained under the Bright Start capacity-building program leading engaging, resource-rich classroom sessions.',
    year: '2025',
  },
  {
    id: 'workshop-lab',
    title: 'Hands-On Engineering & Lab Practical Workshop',
    cardTitle: 'Hands-On Engineering & Lab Practical Workshop',
    subtitle: 'STEM Workshop • Practical Discovery',
    community: 'Sekondi-Takoradi Hub',
    districtKey: 'ekma',
    districtShort: 'EKMA',
    districtName: 'Effia-Kwesimintsim Municipal Assembly',
    districtLogo: '/images/districts/ekma.png',
    districtAccent: '#7e22ce',
    category: 'workshop',
    mediaType: 'video',
    duration: '2:18',
    pillar: 'stem',
    uploadedAt: '2025-09-08',
    img: '/STEM.jpg',
    caption:
      'Applied technical learning tools and practical science instrumentation empowering students to experiment beyond textbooks.',
    year: '2025',
  },
  {
    id: 'workshop-circuits',
    title: 'Electronics & Circuit Prototyping Workshop',
    cardTitle: 'Electronics & Circuit Prototyping Workshop',
    subtitle: 'STEM Kit • Applied Physics',
    community: 'Western Region STEM Hub',
    districtKey: 'shama',
    districtShort: 'Shama',
    districtName: 'Shama District Assembly',
    districtLogo: '/images/districts/shama.png',
    districtAccent: '#0e6b40',
    category: 'workshop',
    mediaType: 'image',
    pillar: 'stem',
    uploadedAt: '2026-03-04',
    img: '/ste.jpg',
    caption:
      'Breadboard prototyping and hands-on circuit workshops introducing learners to electrical engineering fundamentals.',
    year: '2026',
  },
]

const CUSTOM_CATEGORY_PHOTOS: GalleryPhotoItem[] = [
  {
    id: 'custom-stem-fair-1',
    title: 'Western Region Inter-School STEM Exhibition',
    cardTitle: 'Western Region Inter-School STEM Exhibition',
    subtitle: 'STMA • STEM Fairs',
    community: 'Sekondi-Takoradi',
    districtKey: 'stma',
    districtShort: 'STMA',
    districtName: 'Sekondi-Takoradi Metropolitan Assembly',
    districtLogo: '/images/districts/stma.png',
    districtAccent: '#28458b',
    category: 'stem-fairs',
    mediaType: 'image',
    pillar: 'events',
    uploadedAt: '2026-02-18',
    img: '/STEM.jpg',
    caption:
      'Students presenting prototype circuits and science experiments during the regional Bright Start STEM exhibition.',
    year: '2026',
  },
  {
    id: 'custom-community-1',
    title: 'Coastal Community Stakeholder Durbar',
    cardTitle: 'Coastal Community Stakeholder Durbar',
    subtitle: 'Ahanta-West • Community Outreach',
    community: 'Cape Three Points',
    districtKey: 'ahanta-west',
    districtShort: 'Ahanta-West',
    districtName: 'Ahanta-West Municipal Assembly',
    districtLogo: '/images/districts/ahanta-west.png',
    districtAccent: '#15803d',
    category: 'community-outreach',
    mediaType: 'image',
    pillar: 'events',
    uploadedAt: '2025-11-12',
    img: '/images/schools/cape3.jpg',
    caption:
      'Parents, chiefs, GES leaders, and STCCI coordinators celebrating classroom upgrades and student progress.',
    year: '2025',
  },
  {
    id: 'custom-partner-visit-1',
    title: 'Jubilee & TEN Partners Field Monitoring Visit',
    cardTitle: 'Jubilee & TEN Partners Field Monitoring Visit',
    subtitle: 'Shama • Partner Visits',
    community: 'Abuesi',
    districtKey: 'shama',
    districtShort: 'Shama',
    districtName: 'Shama District Assembly',
    districtLogo: '/images/districts/shama.png',
    districtAccent: '#0e6b40',
    category: 'partner-visits',
    mediaType: 'image',
    pillar: 'events',
    uploadedAt: '2026-01-24',
    img: '/images/schools/abuesi.jpg',
    caption:
      'Sponsor representatives touring renovated early-grade classrooms and observing interactive STEM lessons.',
    year: '2026',
  },
]

export const GALLERY_ITEMS: GalleryPhotoItem[] = [
  ...SCHOOL_PHOTOS,
  ...WORKSHOP_PHOTOS,
  ...CUSTOM_CATEGORY_PHOTOS,
]

export const JOURNEY_STORIES: JourneyStoryItem[] = [
  {
    id: 'story-stjohn-stem',
    title: 'From Textbook-Only Lessons to Active STEM Discovery',
    storyCategory: 'STEM & Labs',
    schoolName: 'St. John The Baptist Catholic Primary (Essaman)',
    community: 'Essaman',
    districtKey: 'stma',
    districtShort: 'STMA',
    districtName: 'Sekondi-Takoradi Metropolitan Assembly',
    districtLogo: '/images/districts/stma.png',
    pillar: 'STEM Materials & Training',
    pillarKey: 'stem',
    uploadedAt: '2025-10-12',
    year: '2025',
    beforeImg: '/images/schools/stjohn.jpg',
    afterImg: '/STEM.jpg',
    beforeImages: [
      {
        img: '/images/schools/stjohn.jpg',
        caption: 'Baseline campus exterior and general classrooms prior to STEM kit deployment.',
        date: 'Early 2024',
      },
      {
        img: '/images/schools/apewosika.jpg',
        caption: 'Traditional lecture-style classroom setup with limited apparatus for group experiments.',
        date: 'Early 2024',
      },
    ],
    afterImages: [
      {
        img: '/STEM.jpg',
        caption: 'Pupils conducting structured hands-on science and engineering experiments in teams.',
        date: '2025',
      },
      {
        img: '/ste.jpg',
        caption: 'Practical circuit and measurement modules integrated into weekly GES science lessons.',
        date: '2025',
      },
      {
        img: '/teach.png',
        caption: 'Coached educators facilitating collaborative lab discovery across early grades.',
        date: '2025',
      },
    ],
    beforeDate: 'Early 2024',
    afterDate: '2025',
    beforeSummary:
      'Science and mathematics lessons relied purely on chalk-and-talk with no practical apparatus for group experiments.',
    afterSummary:
      'Students now work in structured lab teams using distributed STEM kits alongside teachers coached on hands-on facilitation.',
    beforeStory:
      'During the baseline field visit in Essaman, teachers reported strong student curiosity in science but lacked practical apparatus and structured lesson plans to demonstrate core concepts.',
    intervention:
      'STCCI coordinated educator STEM workshops, onboarded teachers onto the Bright Start Digital LMS Portal, and supplied hands-on classroom experiment kits tailored to the GES curriculum.',
    afterStory:
      'Class participation and weekly quiz scores rose steadily as pupils transitioned from passive memorization to conducting live demonstrations and collaborative problem-solving.',
    impactMetric: '210+ Pupils Reached',
    quote: {
      text: 'When our pupils can hold the equipment and test an idea themselves, the whole classroom comes alive.',
      author: 'STEM Lead Educator',
      role: 'St. John The Baptist Primary, Essaman',
    },
  },
  {
    id: 'story-abuesi-classroom',
    title: 'Re-Energizing Early-Grade Phonics & Numeracy Spaces',
    storyCategory: 'Teacher Training',
    schoolName: 'Abuesi Methodist Basic School (A & B)',
    community: 'Abuesi',
    districtKey: 'shama',
    districtShort: 'Shama',
    districtName: 'Shama District Assembly',
    districtLogo: '/images/districts/shama.png',
    pillar: 'Teacher Capacity Building',
    pillarKey: 'training',
    uploadedAt: '2025-07-22',
    year: '2025',
    beforeImg: '/images/schools/shama-junction.jpg',
    afterImg: '/images/schools/abuesi.jpg',
    beforeImages: [
      {
        img: '/images/schools/shama-junction.jpg',
        caption: 'Initial baseline facility assessment across partner schools in Shama District.',
        date: '2024 Baseline',
      },
      {
        img: '/images/schools/whindo.jpg',
        caption: 'Sparse classroom walls and rigid row layouts prior to early-grade coaching.',
        date: '2024 Baseline',
      },
    ],
    afterImages: [
      {
        img: '/images/schools/abuesi.jpg',
        caption: 'Bright, color-coded group learning tables supporting interactive phonics and numeracy.',
        date: '2025',
      },
      {
        img: '/teach.png',
        caption: 'Teachers guiding small-group reading and counting stations after Bright Start coaching.',
        date: '2025',
      },
    ],
    beforeDate: '2024 Baseline',
    afterDate: '2025',
    beforeSummary:
      'Classrooms lacked collaborative seating layouts and visual teaching aids for active early-grade group learning.',
    afterSummary:
      'Bright, color-coded collaborative tables and visual STEM charts now support group-based numeracy and literacy sessions.',
    beforeStory:
      'Baseline assessments across Shama District highlighted overcrowded row seating and limited visual aids, making interactive early-grade instruction difficult for teachers.',
    intervention:
      'Through Bright Start teacher capacity workshops and classroom resource support, educators reorganized instruction around collaborative learning tables and guided activity sheets.',
    afterStory:
      'Early-grade pupils now engage in daily peer exercises with improved attendance and stronger foundational reading and numeracy readiness.',
    impactMetric: '14 Educators Coached',
    quote: {
      text: 'The new group setup and teaching guides helped our teachers reach every child, not only the front row.',
      author: 'Headteacher',
      role: 'Abuesi Methodist Basic School',
    },
  },
  {
    id: 'story-tanokrom-circuits',
    title: 'Introducing Practical Electronics & Applied Physics',
    storyCategory: 'STEM & Labs',
    schoolName: 'Tanokrom M/A Basic School (A & B)',
    community: 'Tanokrom',
    districtKey: 'ekma',
    districtShort: 'EKMA',
    districtName: 'Effia-Kwesimintsim Municipal Assembly',
    districtLogo: '/images/districts/ekma.png',
    pillar: 'Teaching & Learning Materials',
    pillarKey: 'stem',
    uploadedAt: '2026-01-30',
    year: '2026',
    beforeImg: '/images/schools/tanokrom.jpg',
    afterImg: '/ste.jpg',
    beforeImages: [
      {
        img: '/images/schools/tanokrom.jpg',
        caption: 'Tanokrom M/A Basic School campus block during the Mid-2024 baseline audit.',
        date: 'Mid 2024',
      },
      {
        img: '/images/schools/gethsemane.jpg',
        caption: 'Science periods conducted strictly from chalkboards without physical circuit kits.',
        date: 'Mid 2024',
      },
    ],
    afterImages: [
      {
        img: '/ste.jpg',
        caption: 'JHS students wiring and testing live breadboard circuits during weekly STEM sessions.',
        date: '2026',
      },
      {
        img: '/STEM.jpg',
        caption: 'Modular applied physics apparatus enabling team-based troubleshooting exercises.',
        date: '2026',
      },
    ],
    beforeDate: 'Mid 2024',
    afterDate: '2026',
    beforeSummary:
      'Students studied electricity and circuits exclusively from blackboard diagrams without ever wiring a real component.',
    afterSummary:
      'Learners now build working circuits on breadboards during weekly STEM practical sessions tracked via the portal.',
    beforeStory:
      'Teachers at Tanokrom noted that electricity topics were consistently the hardest for JHS learners to grasp because students had never seen or handled real circuit components.',
    intervention:
      'Bright Start delivered modular electronics kits and trained district STEM coordinators to run structured breadboard prototyping workshops with school science leads.',
    afterStory:
      'Students now wire simple circuits independently, troubleshoot connections in teams, and demonstrate significantly higher confidence in applied science assessments.',
    impactMetric: '18 Electronics Kits Deployed',
  },
  {
    id: 'story-cape3-foundation',
    title: 'Strengthening Coastal Classroom Foundations & Coaching',
    storyCategory: 'Infrastructure',
    schoolName: 'Cape 3 Points M/A Basic School',
    community: 'Cape Three Points',
    districtKey: 'ahanta-west',
    districtShort: 'Ahanta-West',
    districtName: 'Ahanta-West Municipal Assembly',
    districtLogo: '/images/districts/ahanta-west.png',
    pillar: 'Infrastructural Support',
    pillarKey: 'infrastructure',
    uploadedAt: '2024-11-18',
    year: '2024',
    beforeImg: '/images/schools/cape3.jpg',
    afterImg: '/teach.png',
    beforeImages: [
      {
        img: '/images/schools/cape3.jpg',
        caption: 'Coastal erosion and weathered corridors documented during the initial site inspection.',
        date: '2024 Baseline',
      },
      {
        img: '/images/schools/Brawire.jpg',
        caption: 'Exterior block wear along the Atlantic corridor before structural reinforcement.',
        date: '2024 Baseline',
      },
    ],
    afterImages: [
      {
        img: '/teach.png',
        caption: 'Refreshed classrooms hosting interactive educator-led STEM lessons.',
        date: '2025',
      },
      {
        img: '/images/schools/abuesi.jpg',
        caption: 'Welcoming, organized learning environment equipped with structured teaching aids.',
        date: '2025',
      },
    ],
    beforeDate: '2024 Baseline',
    afterDate: '2025',
    beforeSummary:
      'Coastal wear and weathered walkways affected daily access and classroom readiness for young learners.',
    afterSummary:
      'Upgraded learning spaces and vibrant classroom facilitation now give coastal pupils a safe, inspiring start every morning.',
    beforeStory:
      'Located along the Atlantic coastline in Ahanta-West, Cape 3 Points Basic School faced accelerated structural wear and needed both safer facilities and fresh teaching resources.',
    intervention:
      'Working with Jubilee & TEN Partners and STCCI field engineers, the project paired targeted facility upgrades with continuous educator coaching and structured classroom materials.',
    afterStory:
      'Today, pupils gather in bright, engaging classrooms equipped with structured STEM guides and strong community backing from parents and district leaders.',
    impactMetric: '6 Classrooms Upgraded',
  },
  {
    id: 'story-ankobra-numeracy',
    title: 'Building Confident Problem Solvers at the Chalkboard',
    storyCategory: 'Teacher Training',
    schoolName: 'Ankobra Catholic Basic School',
    community: 'Ankobra',
    districtKey: 'ellembele',
    districtShort: 'Ellembele',
    districtName: 'Ellembelle District Assembly',
    districtLogo: '/images/districts/ellembele.png',
    pillar: 'Teacher Capacity Building',
    pillarKey: 'training',
    uploadedAt: '2025-11-06',
    year: '2025',
    beforeImg: '/images/schools/ankobra.jpg',
    afterImg: '/hero-student.png',
    beforeImages: [
      {
        img: '/images/schools/ankobra.jpg',
        caption: 'Ankobra Catholic Basic School block at baseline prior to numeracy coaching rollout.',
        date: '2024 Baseline',
      },
      {
        img: '/images/schools/santaso.jpg',
        caption: 'Initial baseline visit assessing primary mathematics resources across Ellembelle.',
        date: '2024 Baseline',
      },
    ],
    afterImages: [
      {
        img: '/hero-student.png',
        caption: 'Primary pupils confidently solving arithmetic problems aloud at the chalkboard.',
        date: '2025',
      },
      {
        img: '/teach.png',
        caption: 'Guided step-by-step numeracy check-ins supported by Bright Start lesson guides.',
        date: '2025',
      },
    ],
    beforeDate: '2024 Baseline',
    afterDate: '2025',
    beforeSummary:
      'Students hesitated to solve math problems publicly and lacked structured weekly numeracy practice.',
    afterSummary:
      'Guided numeracy coaching and LMS lesson plans transformed daily math periods into active student-led demonstrations.',
    beforeStory:
      'At Ankobra Catholic Basic School, teachers sought practical strategies to help hesitant primary learners build confidence with foundational arithmetic and word problems.',
    intervention:
      'Educators attended Bright Start numeracy facilitation workshops and adopted step-by-step lesson guides with interactive classroom check-ins.',
    afterStory:
      'Learners now volunteer eagerly at the chalkboard, explain their reasoning aloud, and show consistent progress across termly assessments.',
    impactMetric: '165+ Pupils Engaged',
  },
  {
    id: 'story-effasu-campus',
    title: 'Revitalizing Learning Spaces Along the Western Corridor',
    storyCategory: 'Infrastructure',
    schoolName: 'Effasu M/A Primary and JHS',
    community: 'Effasu',
    districtKey: 'jomoro',
    districtShort: 'Jomoro',
    districtName: 'Jomoro Municipal Assembly',
    districtLogo: '/images/districts/jomoro.png',
    pillar: 'Infrastructural Support',
    pillarKey: 'infrastructure',
    uploadedAt: '2026-02-14',
    year: '2026',
    beforeImg: '/images/schools/efasu.jpg',
    afterImg: '/images/schools/ayebie.jpg',
    beforeImages: [
      {
        img: '/images/schools/efasu.jpg',
        caption: 'Aging classroom facades and worn roofing observed during the 2024 Jomoro baseline.',
        date: '2024 Baseline',
      },
      {
        img: '/images/schools/Brawire.jpg',
        caption: 'Limited protected storage space for science kits prior to refurbishment.',
        date: '2024 Baseline',
      },
    ],
    afterImages: [
      {
        img: '/images/schools/ayebie.jpg',
        caption: 'Refurbished, weather-resilient campus classrooms serving Primary and JHS learners.',
        date: '2026',
      },
      {
        img: '/STEM.jpg',
        caption: 'Organized STEM resource storage enabling uninterrupted weekly lab practicals.',
        date: '2026',
      },
    ],
    beforeDate: '2024 Baseline',
    afterDate: '2026',
    beforeSummary:
      'Aging classroom blocks and limited science storage made year-round practical lessons difficult.',
    afterSummary:
      'Freshly supported campus spaces and organized STEM resource storage now serve both Primary and JHS cohorts.',
    beforeStory:
      'In Jomoro Municipal, Effasu M/A Primary and JHS needed durable classroom upkeep and safe storage for newly supplied STEM teaching materials.',
    intervention:
      'STCCI and project engineers partnered with local school leadership to refurbish learning spaces and equip teachers with protected storage and digital guides.',
    afterStory:
      'Teachers and pupils now enjoy a welcoming, weather-resilient campus that supports uninterrupted STEM sessions throughout the academic term.',
    impactMetric: 'Primary & JHS Supported',
  },
]
