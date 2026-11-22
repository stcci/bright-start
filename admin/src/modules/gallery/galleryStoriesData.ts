import type { LinkedCategoryItem } from '@/modules/gallery/galleryCategoriesData'

export type StoryVisibility = 'public' | 'private'

export type StoryPillar =
  | 'Teacher Capacity Building'
  | 'Teaching & Learning Materials'
  | 'Infrastructural Support'

export const STORY_PILLAR_OPTIONS: StoryPillar[] = [
  'Teacher Capacity Building',
  'Teaching & Learning Materials',
  'Infrastructural Support',
]

export interface StoryPhotoEntry {
  id: string
  img: string
  caption: string
  date?: string
}

export interface StoryQuote {
  text: string
  author: string
  role: string
}

export interface StoryRecord {
  id: string
  title: string
  /** Linked Story Category ID (from storyCategories), or null if uncategorized */
  categoryId: string | null
  schoolName: string
  districtShort: string
  community: string
  pillar: StoryPillar
  beforeDate: string
  afterDate: string
  beforeImages: StoryPhotoEntry[]
  afterImages: StoryPhotoEntry[]
  beforeSummary: string
  afterSummary: string
  beforeStory: string
  intervention: string
  afterStory: string
  impactMetric?: string
  quote?: StoryQuote
  visibility: StoryVisibility
  updatedAt: string
  updatedLabel: string
}

export const INITIAL_STORIES: StoryRecord[] = [
  {
    id: 'story-stjohn-stem',
    title: 'From Textbook-Only Lessons to Active STEM Discovery',
    categoryId: 'sc-1',
    schoolName: 'St. John The Baptist Catholic Primary (Essaman)',
    districtShort: 'STMA',
    community: 'Essaman',
    pillar: 'Teaching & Learning Materials',
    beforeDate: 'Early 2024',
    afterDate: '2025',
    beforeImages: [
      {
        id: 'stjohn-b1',
        img: '/images/schools/stjohn.jpg',
        caption: 'Baseline campus exterior and general classrooms prior to STEM kit deployment.',
        date: 'Early 2024',
      },
      {
        id: 'stjohn-b2',
        img: '/images/schools/apewosika.jpg',
        caption: 'Traditional lecture-style classroom setup with limited apparatus for group experiments.',
        date: 'Early 2024',
      },
    ],
    afterImages: [
      {
        id: 'stjohn-a1',
        img: '/STEM.jpg',
        caption: 'Pupils conducting structured hands-on science and engineering experiments in teams.',
        date: '2025',
      },
      {
        id: 'stjohn-a2',
        img: '/ste.jpg',
        caption: 'Practical circuit and measurement modules integrated into weekly GES science lessons.',
        date: '2025',
      },
      {
        id: 'stjohn-a3',
        img: '/teach.png',
        caption: 'Coached educators facilitating collaborative lab discovery across early grades.',
        date: '2025',
      },
    ],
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
    visibility: 'public',
    updatedAt: '2026-02-18',
    updatedLabel: '5 days ago',
  },
  {
    id: 'story-tanokrom-circuits',
    title: 'Introducing Practical Electronics & Applied Physics',
    categoryId: 'sc-1',
    schoolName: 'Tanokrom M/A Basic School (A & B)',
    districtShort: 'EKMA',
    community: 'Tanokrom',
    pillar: 'Teaching & Learning Materials',
    beforeDate: 'Mid 2024',
    afterDate: '2026',
    beforeImages: [
      {
        id: 'tano-b1',
        img: '/images/schools/tanokrom.jpg',
        caption: 'Tanokrom M/A Basic School campus block during the Mid-2024 baseline audit.',
        date: 'Mid 2024',
      },
    ],
    afterImages: [
      {
        id: 'tano-a1',
        img: '/ste.jpg',
        caption: 'Learners wiring breadboards and testing simple DC circuits during weekly STEM labs.',
        date: '2026',
      },
      {
        id: 'tano-a2',
        img: '/STEM.jpg',
        caption: 'Applied physics demonstrations led by student teams across A & B streams.',
        date: '2026',
      },
    ],
    beforeSummary:
      'Applied physics topics were taught solely from blackboard diagrams without real electronic components.',
    afterSummary:
      'Learners now build working circuits on breadboards during weekly STEM practical sessions.',
    beforeStory:
      'At Tanokrom M/A Basic School, electricity and magnetism units were among the hardest for pupils to grasp because no components were available for practical demonstrations.',
    intervention:
      'Bright Start delivered modular electronics starter kits, facilitated teacher lab clinics, and provided step-by-step practical guides through the LMS.',
    afterStory:
      'Students now wire and troubleshoot circuits collaboratively, sparking a new after-school STEM club spanning both A and B streams.',
    impactMetric: '180+ Students Engaged',
    quote: {
      text: 'Building a real circuit on a breadboard made electricity click in a single afternoon.',
      author: 'Science Coordinator',
      role: 'Tanokrom M/A Basic School',
    },
    visibility: 'public',
    updatedAt: '2026-01-30',
    updatedLabel: '1 week ago',
  },
  {
    id: 'story-abuesi-classroom',
    title: 'Re-Energizing Early-Grade Phonics & Numeracy Spaces',
    categoryId: 'sc-2',
    schoolName: 'Abuesi Methodist Basic School (A & B)',
    districtShort: 'Shama',
    community: 'Abuesi',
    pillar: 'Teacher Capacity Building',
    beforeDate: '2024 Baseline',
    afterDate: '2025',
    beforeImages: [
      {
        id: 'abuesi-b1',
        img: '/images/schools/shama-junction.jpg',
        caption: 'Initial baseline facility assessment across partner schools in Shama District.',
        date: '2024 Baseline',
      },
      {
        id: 'abuesi-b2',
        img: '/images/schools/whindo.jpg',
        caption: 'Sparse classroom walls and rigid row layouts prior to early-grade coaching.',
        date: '2024 Baseline',
      },
    ],
    afterImages: [
      {
        id: 'abuesi-a1',
        img: '/images/schools/abuesi.jpg',
        caption: 'Bright, color-coded group learning tables supporting interactive phonics and numeracy.',
        date: '2025',
      },
      {
        id: 'abuesi-a2',
        img: '/teach.png',
        caption: 'Teachers guiding small-group reading and counting stations after Bright Start coaching.',
        date: '2025',
      },
    ],
    beforeSummary:
      'Classrooms lacked collaborative seating layouts and visual teaching aids for active early-grade group learning.',
    afterSummary:
      'Color-coded collaborative tables and visual STEM charts now support group-based numeracy sessions.',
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
    visibility: 'public',
    updatedAt: '2025-11-20',
    updatedLabel: '2 weeks ago',
  },
  {
    id: 'story-ankobra-numeracy',
    title: 'Building Confident Problem Solvers at the Chalkboard',
    categoryId: 'sc-2',
    schoolName: 'Ankobra Catholic Basic School',
    districtShort: 'Ellembele',
    community: 'Ankobra',
    pillar: 'Teacher Capacity Building',
    beforeDate: '2024 Baseline',
    afterDate: '2025',
    beforeImages: [
      {
        id: 'ankobra-b1',
        img: '/images/schools/ankobra.jpg',
        caption: 'Baseline numeracy classroom prior to structured coaching and visual manipulatives.',
        date: '2024 Baseline',
      },
    ],
    afterImages: [
      {
        id: 'ankobra-a1',
        img: '/hero-student.png',
        caption: 'Early-grade learner confidently working through guided chalkboard numeracy exercises.',
        date: '2025',
      },
      {
        id: 'ankobra-a2',
        img: '/teach.png',
        caption: 'Educators using structured lesson prompts to encourage peer participation.',
        date: '2025',
      },
    ],
    beforeSummary:
      'Early-grade math lessons struggled with low pupil participation and limited structured practice prompts.',
    afterSummary:
      'Guided numeracy coaching and LMS lesson plans transformed daily math periods into active demonstrations.',
    beforeStory:
      'In Ellembelle District, baseline observations showed many lower-primary pupils hesitated to work through arithmetic steps aloud or participate in problem-solving drills.',
    intervention:
      'Bright Start facilitators ran hands-on numeracy pedagogy clinics and equipped teachers with visual counting aids and weekly formative quiz templates.',
    afterStory:
      'Daily math sessions now center on guided pupil demonstrations, boosting classroom confidence and termly assessment scores.',
    impactMetric: '+34% Numeracy Confidence',
    visibility: 'public',
    updatedAt: '2025-10-08',
    updatedLabel: '3 weeks ago',
  },
  {
    id: 'story-cape3-foundation',
    title: 'Strengthening Coastal Classroom Foundations & Coaching',
    categoryId: 'sc-3',
    schoolName: 'Cape 3 Points M/A Basic School',
    districtShort: 'Ahanta-West',
    community: 'Cape Three Points',
    pillar: 'Infrastructural Support',
    beforeDate: '2024 Baseline',
    afterDate: '2025',
    beforeImages: [
      {
        id: 'cape3-b1',
        img: '/images/schools/cape3.jpg',
        caption: 'Coastal classroom exterior and veranda showing wear from salt-air exposure.',
        date: '2024 Baseline',
      },
    ],
    afterImages: [
      {
        id: 'cape3-a1',
        img: '/teach.png',
        caption: 'Refurbished, bright early-grade classroom ready for active teacher facilitation.',
        date: '2025',
      },
      {
        id: 'cape3-a2',
        img: '/images/schools/abuesi.jpg',
        caption: 'Clean learning surfaces and organized visual charts supporting daily lessons.',
        date: '2025',
      },
    ],
    beforeSummary:
      'Weathered coastal classrooms needed structural repair and fresh learning furniture for safe daily classes.',
    afterSummary:
      'Upgraded learning spaces and vibrant classroom facilitation now give coastal pupils a safe start.',
    beforeStory:
      'Salt-air humidity and aging finishes along the Cape Three Points coast created challenging classroom conditions for both teachers and early-grade learners.',
    intervention:
      'Jubilee & TEN Partners funded classroom refurbishment alongside STCCI-led teacher coaching and learning material distribution.',
    afterStory:
      'Pupils now learn in brighter, safer classrooms backed by energized educators and engaged coastal parents.',
    impactMetric: '4 Classrooms Upgraded',
    visibility: 'public',
    updatedAt: '2025-09-14',
    updatedLabel: '1 month ago',
  },
  {
    id: 'story-effasu-campus',
    title: 'Revitalizing Learning Spaces Along the Western Corridor',
    categoryId: 'sc-3',
    schoolName: 'Effasu M/A Primary and JHS',
    districtShort: 'Jomoro',
    community: 'Effasu',
    pillar: 'Infrastructural Support',
    beforeDate: '2024 Baseline',
    afterDate: '2026',
    beforeImages: [
      {
        id: 'effasu-b1',
        img: '/images/schools/efasu.jpg',
        caption: 'Effasu campus block before refurbishment and organized STEM storage installation.',
        date: '2024 Baseline',
      },
    ],
    afterImages: [
      {
        id: 'effasu-a1',
        img: '/STEM.jpg',
        caption: 'Organized science lab trays and group workstations serving Primary and JHS cohorts.',
        date: '2026',
      },
    ],
    beforeSummary:
      'Limited storage and worn classrooms restricted practical science lessons across Primary and JHS streams.',
    afterSummary:
      'Refurbished campus spaces and organized STEM storage now serve both Primary and JHS cohorts.',
    beforeStory:
      'In Jomoro Municipal, Effasu M/A Primary and JHS lacked dedicated storage cabinets and conducive lab desks to run repeatable science activities.',
    intervention:
      'Bright Start delivered infrastructural upgrades, secure STEM storage units, and teacher onboarding workshops for both Primary and JHS staff.',
    afterStory:
      'Both cohorts now share well-maintained learning spaces with quick access to practical teaching kits throughout the term.',
    impactMetric: '260+ Learners Served',
    visibility: 'public',
    updatedAt: '2025-08-19',
    updatedLabel: '1 month ago',
  },
  {
    id: 'story-shama-junction-reading',
    title: 'Closing Early Literacy Gaps with Guided Reading Kits',
    categoryId: null,
    schoolName: 'Shama Junction D/A Primary School',
    districtShort: 'Shama',
    community: 'Shama Junction',
    pillar: 'Teacher Capacity Building',
    beforeDate: '2024 Baseline',
    afterDate: '2026',
    beforeImages: [
      {
        id: 'shamaj-b1',
        img: '/images/schools/shama-junction.jpg',
        caption: 'Lower-primary classrooms at Shama Junction during the baseline literacy assessment.',
        date: '2024 Baseline',
      },
    ],
    afterImages: [
      {
        id: 'shamaj-a1',
        img: '/teach.png',
        caption: 'Guided small-group phonics practice using newly distributed early-grade readers.',
        date: '2026',
      },
    ],
    beforeSummary:
      'P1–P3 classrooms shared worn textbooks with minimal leveled phonics readers.',
    afterSummary:
      'Structured phonics workshops and weekly coaching check-ins improved P1–P3 reading fluency across classes.',
    beforeStory:
      'Teachers at Shama Junction D/A Primary highlighted a shortage of leveled early-grade storybooks and phonics flashcards during initial visits.',
    intervention:
      'Bright Start supplied classroom reading packs and paired teachers with literacy mentors for weekly coaching cycles.',
    afterStory:
      'Outcome verification underway after end-of-term reading fluency checks showed strong early gains.',
    impactMetric: '120+ Early Readers',
    visibility: 'private',
    updatedAt: '2026-02-26',
    updatedLabel: '2 days ago',
  },
  {
    id: 'story-gethsemane-stem',
    title: 'Equipping Coastal Classrooms for Hands-On Science',
    categoryId: null,
    schoolName: 'Gethsemane M/A Basic School',
    districtShort: 'STMA',
    community: 'Sekondi-Takoradi',
    pillar: 'Teaching & Learning Materials',
    beforeDate: '2025 Baseline',
    afterDate: '2026',
    beforeImages: [
      {
        id: 'geth-b1',
        img: '/images/schools/gethsemane.jpg',
        caption: 'Gethsemane M/A Basic School campus block ahead of STEM kit handover.',
        date: '2025 Baseline',
      },
    ],
    afterImages: [
      {
        id: 'geth-a1',
        img: '/ste.jpg',
        caption: 'Initial student science club testing solar and circuit starter modules.',
        date: '2026',
      },
    ],
    beforeSummary:
      'Science club activities were paused due to lack of hands-on trays and demonstration kits.',
    afterSummary:
      'New science trays, solar models, and teacher facilitation guides sparked weekly student science clubs.',
    beforeStory:
      'Gethsemane M/A Basic School educators wanted to restart weekly science clubs but needed durable hands-on apparatus.',
    intervention:
      'Bright Start supplied modular science trays, solar kits, and facilitation manuals aligned with GES upper-primary strands.',
    afterStory:
      'Awaiting final headteacher quote and additional After photos before making public in the gallery.',
    visibility: 'private',
    updatedAt: '2026-03-02',
    updatedLabel: 'Yesterday',
  },
]

/** Converts a full StoryRecord into a compact LinkedCategoryItem for Category detail & picker views. */
export function storyToLinkedCategoryItem(story: StoryRecord): LinkedCategoryItem {
  const cover = story.afterImages[0]?.img || story.beforeImages[0]?.img || '/STEM.jpg'
  return {
    id: story.id,
    title: story.title,
    hasTitle: true,
    schoolName: story.schoolName,
    subtitle: 'Before & After Impact Story',
    districtShort: story.districtShort,
    date: `${story.beforeDate} → ${story.afterDate}`,
    thumbnail: cover,
    visibility: story.visibility === 'private' ? 'private' : 'public',
    aspectClass: 'aspect-[4/3]',
    summary: story.afterSummary || story.beforeSummary || story.afterStory,
  }
}
