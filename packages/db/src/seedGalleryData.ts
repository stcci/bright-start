export interface SeedS3Asset {
  localPath: string
  objectKey: string
  mime: string
}

export const SEED_S3_ASSETS: SeedS3Asset[] = [
  // School covers
  { localPath: 'images/schools/cape3.jpg', objectKey: 'schools/cape3.jpg', mime: 'image/jpeg' },
  { localPath: 'images/schools/shama-junction.jpg', objectKey: 'schools/shama-junction.jpg', mime: 'image/jpeg' },
  { localPath: 'images/schools/abuesi.jpg', objectKey: 'schools/abuesi.jpg', mime: 'image/jpeg' },
  { localPath: 'images/schools/stjohn.jpg', objectKey: 'schools/stjohn.jpg', mime: 'image/jpeg' },
  { localPath: 'images/schools/gethsemane.jpg', objectKey: 'schools/gethsemane.jpg', mime: 'image/jpeg' },
  { localPath: 'images/schools/tanokrom.jpg', objectKey: 'schools/tanokrom.jpg', mime: 'image/jpeg' },
  { localPath: 'images/schools/whindo.jpg', objectKey: 'schools/whindo.jpg', mime: 'image/jpeg' },
  { localPath: 'images/schools/Brawire.jpg', objectKey: 'schools/Brawire.jpg', mime: 'image/jpeg' },
  { localPath: 'images/schools/apewosika.jpg', objectKey: 'schools/apewosika.jpg', mime: 'image/jpeg' },
  { localPath: 'images/schools/ankobra.jpg', objectKey: 'schools/ankobra.jpg', mime: 'image/jpeg' },
  { localPath: 'images/schools/santaso.jpg', objectKey: 'schools/santaso.jpg', mime: 'image/jpeg' },
  { localPath: 'images/schools/ayebie.jpg', objectKey: 'schools/ayebie.jpg', mime: 'image/jpeg' },
  { localPath: 'images/schools/efasu.jpg', objectKey: 'schools/efasu.jpg', mime: 'image/jpeg' },
  // District logos
  { localPath: 'images/districts/ahanta-west.png', objectKey: 'districts/ahanta-west.png', mime: 'image/png' },
  { localPath: 'images/districts/shama.png', objectKey: 'districts/shama.png', mime: 'image/png' },
  { localPath: 'images/districts/stma.png', objectKey: 'districts/stma.png', mime: 'image/png' },
  { localPath: 'images/districts/ekma.png', objectKey: 'districts/ekma.png', mime: 'image/png' },
  { localPath: 'images/districts/nzema-east.png', objectKey: 'districts/nzema-east.png', mime: 'image/png' },
  { localPath: 'images/districts/ellembele.png', objectKey: 'districts/ellembele.png', mime: 'image/png' },
  { localPath: 'images/districts/jomoro.png', objectKey: 'districts/jomoro.png', mime: 'image/png' },
  // Partner photos
  { localPath: 'images/partners/tullow.jpg', objectKey: 'partners/tullow.jpg', mime: 'image/jpeg' },
  { localPath: 'images/partners/kosmos.jpg', objectKey: 'partners/kosmos.jpg', mime: 'image/jpeg' },
  { localPath: 'images/partners/petrosa.jpg', objectKey: 'partners/petrosa.jpg', mime: 'image/jpeg' },
  { localPath: 'images/partners/gnpc.jpg', objectKey: 'partners/gnpc.jpg', mime: 'image/jpeg' },
  { localPath: 'images/partners/explorco.jpg', objectKey: 'partners/explorco.jpg', mime: 'image/jpeg' },
  // Partner logos
  { localPath: 'tullow.PNG', objectKey: 'partners/logos/tullow.png', mime: 'image/png' },
  { localPath: 'kosmos.png', objectKey: 'partners/logos/kosmos.png', mime: 'image/png' },
  { localPath: 'petrosa.png', objectKey: 'partners/logos/petrosa.png', mime: 'image/png' },
  { localPath: 'gnpc.png', objectKey: 'partners/logos/gnpc.png', mime: 'image/png' },
  { localPath: 'explorco.png', objectKey: 'partners/logos/explorco.png', mime: 'image/png' },
  { localPath: 'stcci.png', objectKey: 'partners/logos/stcci.png', mime: 'image/png' },
  // Gallery & Story images
  { localPath: 'STEM.jpg', objectKey: 'gallery/STEM.jpg', mime: 'image/jpeg' },
  { localPath: 'STEM.jpg', objectKey: 'gallery/workshop-lab.jpg', mime: 'image/jpeg' },
  { localPath: 'ste.jpg', objectKey: 'gallery/ste.jpg', mime: 'image/jpeg' },
  { localPath: 'teach.png', objectKey: 'gallery/teach.png', mime: 'image/png' },
  { localPath: 'hero-student.png', objectKey: 'gallery/hero-student.png', mime: 'image/png' },
]

export const CUSTOM_SEED_CATEGORIES = [
  { scope: 'gallery' as const, slug: 'stem-fairs', name: 'STEM Fairs', accentColor: '#7e22ce', sortOrder: 10 },
  { scope: 'gallery' as const, slug: 'partner-visits', name: 'Partner Visits', accentColor: '#0e6b40', sortOrder: 11 },
  { scope: 'gallery' as const, slug: 'community-outreach', name: 'Community Outreach', accentColor: '#28458b', sortOrder: 12 },
  { scope: 'gallery' as const, slug: 'workshop', name: 'Workshop', accentColor: '#e58d0b', sortOrder: 13 },
  { scope: 'stories' as const, slug: 'stem-labs', name: 'STEM & Labs', accentColor: '#28458b', sortOrder: 10 },
  { scope: 'stories' as const, slug: 'teacher-training', name: 'Teacher Training', accentColor: '#e58d0b', sortOrder: 11 },
  { scope: 'stories' as const, slug: 'infrastructure', name: 'Infrastructure', accentColor: '#0e6b40', sortOrder: 12 },
] as const

export interface SeedMediaAsset {
  title: string | null
  caption: string
  schoolName: string
  mediaType: 'image' | 'video'
  objectKey: string
  durationSeconds: number | null
  fileSizeBytes: number
  visibility: 'public' | 'private'
  uploadedAt: string
  categorySlugs: string[]
}

export const SEED_MEDIA_ASSETS: SeedMediaAsset[] = [
  {
    title: 'Western Region Inter-School STEM Exhibition',
    caption: 'Students presenting prototype circuits and science experiments during the regional Bright Start STEM exhibition.',
    schoolName: 'St. John The Baptist Catholic Primary (Essaman)',
    mediaType: 'image',
    objectKey: 'gallery/STEM.jpg',
    durationSeconds: null,
    fileSizeBytes: 1_887_436,
    visibility: 'public',
    uploadedAt: '2026-02-18',
    categorySlugs: ['stem-fairs'],
  },
  {
    title: 'Jubilee & TEN Partners Field Monitoring Visit',
    caption: 'Sponsor representatives touring renovated early-grade classrooms and observing interactive STEM lessons.',
    schoolName: 'Abuesi Methodist Basic School (A & B)',
    mediaType: 'image',
    objectKey: 'schools/abuesi.jpg',
    durationSeconds: null,
    fileSizeBytes: 2_408_448,
    visibility: 'public',
    uploadedAt: '2026-01-24',
    categorySlugs: ['partner-visits'],
  },
  {
    title: 'Coastal Community Stakeholder Durbar',
    caption: 'Parents, chiefs, GES leaders, and STCCI coordinators celebrating classroom upgrades and student progress.',
    schoolName: 'Cape 3 Points M/A Basic School',
    mediaType: 'image',
    objectKey: 'schools/cape3.jpg',
    durationSeconds: null,
    fileSizeBytes: 2_163_712,
    visibility: 'public',
    uploadedAt: '2025-11-12',
    categorySlugs: ['community-outreach'],
  },
  {
    title: 'Numeracy & Problem Solving Workshop',
    caption: 'Early-grade learners developing foundational mathematics confidence through guided chalkboard exercises.',
    schoolName: 'Gethsemane M/A Basic School',
    mediaType: 'video',
    objectKey: 'gallery/hero-student.png',
    durationSeconds: 114,
    fileSizeBytes: 14_889_779,
    visibility: 'public',
    uploadedAt: '2026-02-24',
    categorySlugs: ['workshop'],
  },
  {
    title: 'Electronics & Circuit Prototyping Workshop',
    caption: 'Breadboard prototyping and hands-on circuit workshops introducing learners to electrical engineering fundamentals.',
    schoolName: 'Shama Junction D/A Primary School',
    mediaType: 'image',
    objectKey: 'gallery/ste.jpg',
    durationSeconds: null,
    fileSizeBytes: 1_677_721,
    visibility: 'public',
    uploadedAt: '2026-03-04',
    categorySlugs: ['workshop'],
  },
  {
    title: 'Hands-On Engineering & Lab Practical Workshop',
    caption: 'Applied technical learning tools and practical science instrumentation empowering students beyond textbooks.',
    schoolName: 'Tanokrom M/A Basic School (A & B)',
    mediaType: 'video',
    objectKey: 'gallery/workshop-lab.jpg',
    durationSeconds: 138,
    fileSizeBytes: 19_503_513,
    visibility: 'public',
    uploadedAt: '2025-09-08',
    categorySlugs: ['workshop'],
  },
  {
    title: null,
    caption: 'Educators trained under the Bright Start capacity-building program leading engaging, resource-rich sessions.',
    schoolName: 'Cape 3 Points M/A Basic School',
    mediaType: 'image',
    objectKey: 'gallery/teach.png',
    durationSeconds: null,
    fileSizeBytes: 1_258_291,
    visibility: 'public',
    uploadedAt: '2025-05-16',
    categorySlugs: ['workshop'],
  },
  {
    title: 'St. John The Baptist Catholic Primary Campus',
    caption: 'Campus walkthrough highlighting renovated early-grade classrooms and student STEM discovery tables.',
    schoolName: 'St. John The Baptist Catholic Primary (Essaman)',
    mediaType: 'video',
    objectKey: 'schools/stjohn.jpg',
    durationSeconds: 102,
    fileSizeBytes: 13_421_772,
    visibility: 'public',
    uploadedAt: '2026-03-21',
    categorySlugs: [],
  },
  {
    title: null,
    caption: 'Applied physics and practical lab spaces supporting both A & B streams at Tanokrom M/A Basic School.',
    schoolName: 'Tanokrom M/A Basic School (A & B)',
    mediaType: 'video',
    objectKey: 'schools/tanokrom.jpg',
    durationSeconds: 125,
    fileSizeBytes: 17_196_646,
    visibility: 'private',
    uploadedAt: '2026-02-09',
    categorySlugs: [],
  },
  {
    title: 'Ankobra Catholic Basic School Learning Space',
    caption: 'Early-grade reading and numeracy classroom equipped with Bright Start visual learning charts.',
    schoolName: 'Ankobra Catholic Basic School',
    mediaType: 'image',
    objectKey: 'schools/ankobra.jpg',
    durationSeconds: null,
    fileSizeBytes: 2_107_392,
    visibility: 'public',
    uploadedAt: '2026-01-15',
    categorySlugs: [],
  },
  {
    title: 'Effasu M/A Primary and JHS Courtyard',
    caption: 'Western corridor partner school serving both primary and junior high cohorts with STEM kits.',
    schoolName: 'Effasu M/A Primary and JHS',
    mediaType: 'image',
    objectKey: 'schools/efasu.jpg',
    durationSeconds: null,
    fileSizeBytes: 2_530_304,
    visibility: 'public',
    uploadedAt: '2025-11-27',
    categorySlugs: [],
  },
  {
    title: null,
    caption: 'Classroom documentation of teacher-led group experiments and STEM resource distribution.',
    schoolName: 'Whindo Methodist Primary/KG School',
    mediaType: 'image',
    objectKey: 'schools/whindo.jpg',
    durationSeconds: null,
    fileSizeBytes: 4_089_446,
    visibility: 'private',
    uploadedAt: '2025-10-11',
    categorySlugs: [],
  },
]

export interface SeedStory {
  slug: string
  title: string
  categorySlug: string | null
  schoolName: string
  beforeDateLabel: string
  afterDateLabel: string
  beforeSummary: string
  afterSummary: string
  beforeNarrative: string
  interventionSummary: string
  afterNarrative: string
  impactMetric: string | null
  quoteText: string | null
  quoteAuthor: string | null
  visibility: 'public' | 'private'
  beforePhotos: { objectKey: string; caption: string; dateLabel: string }[]
  afterPhotos: { objectKey: string; caption: string; dateLabel: string }[]
}

export const SEED_STORIES: SeedStory[] = [
  {
    slug: 'from-textbook-only-lessons-to-active-stem-discovery',
    title: 'From Textbook-Only Lessons to Active STEM Discovery',
    categorySlug: 'stem-labs',
    schoolName: 'St. John The Baptist Catholic Primary (Essaman)',
    beforeDateLabel: 'Early 2024',
    afterDateLabel: '2025',
    beforeSummary: 'Science and mathematics lessons relied purely on chalk-and-talk with no practical apparatus for group experiments.',
    afterSummary: 'Students now work in structured lab teams using distributed STEM kits alongside teachers coached on hands-on facilitation.',
    beforeNarrative: 'During the baseline field visit in Essaman, teachers reported strong student curiosity in science but lacked practical apparatus and structured lesson plans to demonstrate core concepts.',
    interventionSummary: 'STCCI coordinated educator STEM workshops, onboarded teachers onto the Bright Start Digital LMS Portal, and supplied hands-on classroom experiment kits tailored to the GES curriculum.',
    afterNarrative: 'Class participation and weekly quiz scores rose steadily as pupils transitioned from passive memorization to conducting live demonstrations and collaborative problem-solving.',
    impactMetric: '210+ Pupils Reached',
    quoteText: 'When our pupils can hold the equipment and test an idea themselves, the whole classroom comes alive.',
    quoteAuthor: 'STEM Lead Educator, St. John The Baptist Primary, Essaman',
    visibility: 'public',
    beforePhotos: [
      { objectKey: 'schools/stjohn.jpg', caption: 'Baseline campus exterior and general classrooms prior to STEM kit deployment.', dateLabel: 'Early 2024' },
      { objectKey: 'schools/apewosika.jpg', caption: 'Traditional lecture-style classroom setup with limited apparatus for group experiments.', dateLabel: 'Early 2024' },
    ],
    afterPhotos: [
      { objectKey: 'gallery/STEM.jpg', caption: 'Pupils conducting structured hands-on science and engineering experiments in teams.', dateLabel: '2025' },
      { objectKey: 'gallery/ste.jpg', caption: 'Practical circuit and measurement modules integrated into weekly GES science lessons.', dateLabel: '2025' },
      { objectKey: 'gallery/teach.png', caption: 'Coached educators facilitating collaborative lab discovery across early grades.', dateLabel: '2025' },
    ],
  },
  {
    slug: 'introducing-practical-electronics-and-applied-physics',
    title: 'Introducing Practical Electronics & Applied Physics',
    categorySlug: 'stem-labs',
    schoolName: 'Tanokrom M/A Basic School (A & B)',
    beforeDateLabel: 'Mid 2024',
    afterDateLabel: '2026',
    beforeSummary: 'Applied physics topics were taught solely from blackboard diagrams without real electronic components.',
    afterSummary: 'Learners now build working circuits on breadboards during weekly STEM practical sessions.',
    beforeNarrative: 'At Tanokrom M/A Basic School, electricity and magnetism units were among the hardest for pupils to grasp because no components were available for practical demonstrations.',
    interventionSummary: 'Bright Start delivered modular electronics starter kits, facilitated teacher lab clinics, and provided step-by-step practical guides through the LMS.',
    afterNarrative: 'Students now wire and troubleshoot circuits collaboratively, sparking a new after-school STEM club spanning both A and B streams.',
    impactMetric: '180+ Students Engaged',
    quoteText: 'Building a real circuit on a breadboard made electricity click in a single afternoon.',
    quoteAuthor: 'Science Coordinator, Tanokrom M/A Basic School',
    visibility: 'public',
    beforePhotos: [
      { objectKey: 'schools/tanokrom.jpg', caption: 'Tanokrom M/A Basic School campus block during the Mid-2024 baseline audit.', dateLabel: 'Mid 2024' },
    ],
    afterPhotos: [
      { objectKey: 'gallery/ste.jpg', caption: 'Learners wiring breadboards and testing simple DC circuits during weekly STEM labs.', dateLabel: '2026' },
      { objectKey: 'gallery/STEM.jpg', caption: 'Applied physics demonstrations led by student teams across A & B streams.', dateLabel: '2026' },
    ],
  },
  {
    slug: 're-energizing-early-grade-phonics-and-numeracy-spaces',
    title: 'Re-Energizing Early-Grade Phonics & Numeracy Spaces',
    categorySlug: 'teacher-training',
    schoolName: 'Abuesi Methodist Basic School (A & B)',
    beforeDateLabel: '2024 Baseline',
    afterDateLabel: '2025',
    beforeSummary: 'Classrooms lacked collaborative seating layouts and visual teaching aids for active early-grade group learning.',
    afterSummary: 'Color-coded collaborative tables and visual STEM charts now support group-based numeracy sessions.',
    beforeNarrative: 'Baseline assessments across Shama District highlighted overcrowded row seating and limited visual aids, making interactive early-grade instruction difficult for teachers.',
    interventionSummary: 'Through Bright Start teacher capacity workshops and classroom resource support, educators reorganized instruction around collaborative learning tables and guided activity sheets.',
    afterNarrative: 'Early-grade pupils now engage in daily peer exercises with improved attendance and stronger foundational reading and numeracy readiness.',
    impactMetric: '14 Educators Coached',
    quoteText: 'The new group setup and teaching guides helped our teachers reach every child, not only the front row.',
    quoteAuthor: 'Headteacher, Abuesi Methodist Basic School',
    visibility: 'public',
    beforePhotos: [
      { objectKey: 'schools/shama-junction.jpg', caption: 'Initial baseline facility assessment across partner schools in Shama District.', dateLabel: '2024 Baseline' },
      { objectKey: 'schools/whindo.jpg', caption: 'Sparse classroom walls and rigid row layouts prior to early-grade coaching.', dateLabel: '2024 Baseline' },
    ],
    afterPhotos: [
      { objectKey: 'schools/abuesi.jpg', caption: 'Bright, color-coded group learning tables supporting interactive phonics and numeracy.', dateLabel: '2025' },
      { objectKey: 'gallery/teach.png', caption: 'Teachers guiding small-group reading and counting stations after Bright Start coaching.', dateLabel: '2025' },
    ],
  },
  {
    slug: 'building-confident-problem-solvers-at-the-chalkboard',
    title: 'Building Confident Problem Solvers at the Chalkboard',
    categorySlug: 'teacher-training',
    schoolName: 'Ankobra Catholic Basic School',
    beforeDateLabel: '2024 Baseline',
    afterDateLabel: '2025',
    beforeSummary: 'Early-grade math lessons struggled with low pupil participation and limited structured practice prompts.',
    afterSummary: 'Guided numeracy coaching and LMS lesson plans transformed daily math periods into active demonstrations.',
    beforeNarrative: 'In Ellembelle District, baseline observations showed many lower-primary pupils hesitated to work through arithmetic steps aloud or participate in problem-solving drills.',
    interventionSummary: 'Bright Start facilitators ran hands-on numeracy pedagogy clinics and equipped teachers with visual counting aids and weekly formative quiz templates.',
    afterNarrative: 'Daily math sessions now center on guided pupil demonstrations, boosting classroom confidence and termly assessment scores.',
    impactMetric: '+34% Numeracy Confidence',
    quoteText: null,
    quoteAuthor: null,
    visibility: 'public',
    beforePhotos: [
      { objectKey: 'schools/ankobra.jpg', caption: 'Baseline numeracy classroom prior to structured coaching and visual manipulatives.', dateLabel: '2024 Baseline' },
    ],
    afterPhotos: [
      { objectKey: 'gallery/hero-student.png', caption: 'Early-grade learner confidently working through guided chalkboard numeracy exercises.', dateLabel: '2025' },
      { objectKey: 'gallery/teach.png', caption: 'Educators using structured lesson prompts to encourage peer participation.', dateLabel: '2025' },
    ],
  },
  {
    slug: 'strengthening-coastal-classroom-foundations-and-coaching',
    title: 'Strengthening Coastal Classroom Foundations & Coaching',
    categorySlug: 'infrastructure',
    schoolName: 'Cape 3 Points M/A Basic School',
    beforeDateLabel: '2024 Baseline',
    afterDateLabel: '2025',
    beforeSummary: 'Weathered coastal classrooms needed structural repair and fresh learning furniture for safe daily classes.',
    afterSummary: 'Upgraded learning spaces and vibrant classroom facilitation now give coastal pupils a safe start.',
    beforeNarrative: 'Salt-air humidity and aging finishes along the Cape Three Points coast created challenging classroom conditions for both teachers and early-grade learners.',
    interventionSummary: 'Jubilee & TEN Partners funded classroom refurbishment alongside STCCI-led teacher coaching and learning material distribution.',
    afterNarrative: 'Pupils now learn in brighter, safer classrooms backed by energized educators and engaged coastal parents.',
    impactMetric: '4 Classrooms Upgraded',
    quoteText: null,
    quoteAuthor: null,
    visibility: 'public',
    beforePhotos: [
      { objectKey: 'schools/cape3.jpg', caption: 'Coastal classroom exterior and veranda showing wear from salt-air exposure.', dateLabel: '2024 Baseline' },
    ],
    afterPhotos: [
      { objectKey: 'gallery/teach.png', caption: 'Refurbished, bright early-grade classroom ready for active teacher facilitation.', dateLabel: '2025' },
      { objectKey: 'schools/abuesi.jpg', caption: 'Clean learning surfaces and organized visual charts supporting daily lessons.', dateLabel: '2025' },
    ],
  },
  {
    slug: 'revitalizing-learning-spaces-along-the-western-corridor',
    title: 'Revitalizing Learning Spaces Along the Western Corridor',
    categorySlug: 'infrastructure',
    schoolName: 'Effasu M/A Primary and JHS',
    beforeDateLabel: '2024 Baseline',
    afterDateLabel: '2026',
    beforeSummary: 'Limited storage and worn classrooms restricted practical science lessons across Primary and JHS streams.',
    afterSummary: 'Refurbished campus spaces and organized STEM storage now serve both Primary and JHS cohorts.',
    beforeNarrative: 'In Jomoro Municipal, Effasu M/A Primary and JHS lacked dedicated storage cabinets and conducive lab desks to run repeatable science activities.',
    interventionSummary: 'Bright Start delivered infrastructural upgrades, secure STEM storage units, and teacher onboarding workshops for both Primary and JHS staff.',
    afterNarrative: 'Both cohorts now share well-maintained learning spaces with quick access to practical teaching kits throughout the term.',
    impactMetric: '260+ Learners Served',
    quoteText: null,
    quoteAuthor: null,
    visibility: 'public',
    beforePhotos: [
      { objectKey: 'schools/efasu.jpg', caption: 'Effasu campus block before refurbishment and organized STEM storage installation.', dateLabel: '2024 Baseline' },
    ],
    afterPhotos: [
      { objectKey: 'gallery/STEM.jpg', caption: 'Organized science lab trays and group workstations serving Primary and JHS cohorts.', dateLabel: '2026' },
    ],
  },
  {
    slug: 'closing-early-literacy-gaps-with-guided-reading-kits',
    title: 'Closing Early Literacy Gaps with Guided Reading Kits',
    categorySlug: null,
    schoolName: 'Shama Junction D/A Primary School',
    beforeDateLabel: '2024 Baseline',
    afterDateLabel: '2026',
    beforeSummary: 'P1–P3 classrooms shared worn textbooks with minimal leveled phonics readers.',
    afterSummary: 'Structured phonics workshops and weekly coaching check-ins improved P1–P3 reading fluency across classes.',
    beforeNarrative: 'Teachers at Shama Junction D/A Primary highlighted a shortage of leveled early-grade storybooks and phonics flashcards during initial visits.',
    interventionSummary: 'Bright Start supplied classroom reading packs and paired teachers with literacy mentors for weekly coaching cycles.',
    afterNarrative: 'Outcome verification underway after end-of-term reading fluency checks showed strong early gains.',
    impactMetric: '120+ Early Readers',
    quoteText: null,
    quoteAuthor: null,
    visibility: 'private',
    beforePhotos: [
      { objectKey: 'schools/shama-junction.jpg', caption: 'Lower-primary classrooms at Shama Junction during the baseline literacy assessment.', dateLabel: '2024 Baseline' },
    ],
    afterPhotos: [
      { objectKey: 'gallery/teach.png', caption: 'Guided small-group phonics practice using newly distributed early-grade readers.', dateLabel: '2026' },
    ],
  },
  {
    slug: 'equipping-coastal-classrooms-for-hands-on-science',
    title: 'Equipping Coastal Classrooms for Hands-On Science',
    categorySlug: null,
    schoolName: 'Gethsemane M/A Basic School',
    beforeDateLabel: '2025 Baseline',
    afterDateLabel: '2026',
    beforeSummary: 'Science club activities were paused due to lack of hands-on trays and demonstration kits.',
    afterSummary: 'New science trays, solar models, and teacher facilitation guides sparked weekly student science clubs.',
    beforeNarrative: 'Gethsemane M/A Basic School educators wanted to restart weekly science clubs but needed durable hands-on apparatus.',
    interventionSummary: 'Bright Start supplied modular science trays, solar kits, and facilitation manuals aligned with GES upper-primary strands.',
    afterNarrative: 'Awaiting final headteacher quote and additional After photos before making public in the gallery.',
    impactMetric: null,
    quoteText: null,
    quoteAuthor: null,
    visibility: 'private',
    beforePhotos: [
      { objectKey: 'schools/gethsemane.jpg', caption: 'Gethsemane M/A Basic School campus block ahead of STEM kit handover.', dateLabel: '2025 Baseline' },
    ],
    afterPhotos: [
      { objectKey: 'gallery/ste.jpg', caption: 'Initial student science club testing solar and circuit starter modules.', dateLabel: '2026' },
    ],
  },
]
