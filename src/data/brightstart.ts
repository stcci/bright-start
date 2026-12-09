export interface School {
  name: string
  img: string
  community: string
}

export interface District {
  key: string
  short: string
  name: string
  capital: string
  logo: string
  accent: string
  schools: School[]
}

export const HERO_STATS = [
  { value: '3', label: 'Years of Impact', accent: false },
  { value: '7', label: 'Coastal Districts', accent: false },
  { value: '14', label: 'Partner Schools', accent: false },
  { value: '1,000+', label: 'Students Reached', accent: true },
]

export const PILLARS = [
  {
    tag: '01 • Capacity Building',
    title: 'Teacher Capacity Building',
    description:
      'Empowering educators with modern teaching methodologies, STEM-focused training, and continuous professional development to enhance classroom effectiveness.',
    icon: 'users' as const,
  },
  {
    tag: '02 • Learning Materials',
    title: 'Teaching & Learning Materials',
    description:
      'Providing essential educational resources, STEM kits, digital tools, and up-to-date learning materials to create enriched, hands-on learning environments.',
    icon: 'book' as const,
  },
  {
    tag: '03 • Infrastructure',
    title: 'Infrastructural Support',
    description:
      'Building, renovating, and equipping classrooms, science labs, and learning spaces to create safe, conducive environments that foster creativity and innovation.',
    icon: 'building' as const,
  },
]

export const DISTRICTS: District[] = [
  {
    key: 'ahanta-west',
    short: 'Ahanta-West',
    name: 'Ahanta-West Municipal Assembly',
    capital: 'Agona Nkwanta',
    logo: '/images/districts/ahanta-west.png',
    accent: '#15803d',
    schools: [
      {
        name: 'Cape 3 Points M/A Basic School',
        img: '/images/schools/cape3.jpg',
        community: 'Cape Three Points',
      },
      {
        name: 'Miemia M/A Basic School',
        img: '/images/schools/miemia.jpg',
        community: 'Miemia',
      },
    ],
  },
  {
    key: 'shama',
    short: 'Shama',
    name: 'Shama District Assembly',
    capital: 'Shama',
    logo: '/images/districts/shama.png',
    accent: '#0e6b40',
    schools: [
      {
        name: 'Shama Junction D/A Primary School',
        img: '/images/schools/shama-junction.jpg',
        community: 'Shama Junction',
      },
      {
        name: 'Abuesi Methodist Basic School (A & B)',
        img: '/images/schools/abuesi.jpg',
        community: 'Abuesi',
      },
    ],
  },
  {
    key: 'stma',
    short: 'STMA',
    name: 'Sekondi-Takoradi Metropolitan Assembly',
    capital: 'Sekondi-Takoradi',
    logo: '/images/districts/stma.png',
    accent: '#28458b',
    schools: [
      {
        name: 'St. John The Baptist Catholic Primary (Essaman)',
        img: '/images/schools/stjohn.jpg',
        community: 'Essaman',
      },
      {
        name: 'Gethsemane M/A Basic School',
        img: '/images/schools/gethsemane.jpg',
        community: 'Sekondi-Takoradi',
      },
    ],
  },
  {
    key: 'ekma',
    short: 'EKMA',
    name: 'Effia-Kwesimintsim Municipal Assembly',
    capital: 'Kwesimintsim',
    logo: '/images/districts/ekma.png',
    accent: '#7e22ce',
    schools: [
      {
        name: 'Tanokrom M/A Basic School (A & B)',
        img: '/images/schools/tanokrom.jpg',
        community: 'Tanokrom',
      },
      {
        name: 'Whindo Methodist Primary/KG School',
        img: '/images/schools/whindo.jpg',
        community: 'Whindo',
      },
    ],
  },
  {
    key: 'nzema-east',
    short: 'Nzema-East',
    name: 'Nzema-East Municipal Assembly',
    capital: 'Axim',
    logo: '/images/districts/nzema-east.png',
    accent: '#b45309',
    schools: [
      {
        name: 'Brawire/Akyinim M/A Basic School',
        img: '/images/schools/Brawire.jpg',
        community: 'Brawire • Akyinim',
      },
      {
        name: 'Apewosika M/A Basic School',
        img: '/images/schools/apewosika.jpg',
        community: 'Apewosika',
      },
    ],
  },
  {
    key: 'ellembele',
    short: 'Ellembele',
    name: 'Ellembelle District Assembly',
    capital: 'Nkroful',
    logo: '/images/districts/ellembele.png',
    accent: '#0369a1',
    schools: [
      {
        name: 'Ankobra Catholic Basic School',
        img: '/images/schools/ankobra.jpg',
        community: 'Ankobra',
      },
      {
        name: 'Santaso M/A Primary/JHS School',
        img: '/images/schools/santaso.jpg',
        community: 'Santaso',
      },
    ],
  },
  {
    key: 'jomoro',
    short: 'Jomoro',
    name: 'Jomoro Municipal Assembly',
    capital: 'Half Assini',
    logo: '/images/districts/jomoro.png',
    accent: '#ea580c',
    schools: [
      {
        name: 'Nana Ayebie Amihere M/A Basic School',
        img: '/images/schools/ayebie.jpg',
        community: 'Half Assini',
      },
      {
        name: 'Effasu M/A Primary and JHS',
        img: '/images/schools/efasu.jpg',
        community: 'Effasu',
      },
    ],
  },
]

export interface PartnerProfile {
  key: string
  name: string
  short: string
  shortContext: string
  logo: string
  photo: string
  photoPos?: string
  darkLogoSurface?: boolean
  url: string
  accent: string
}

export const PARTNERS: PartnerProfile[] = [
  {
    key: 'tullow',
    name: 'Tullow Ghana',
    short: 'Tullow',
    shortContext: 'Lead Field Operator',
    logo: '/tullow.PNG',
    photo: '/images/partners/tullow.jpg',
    photoPos: 'object-top',
    url: 'https://www.tullowoil.com',
    accent: '#28458b',
  },
  {
    key: 'kosmos',
    name: 'Kosmos Energy',
    short: 'Kosmos',
    shortContext: 'Jubilee Pioneer',
    logo: '/kosmos.png',
    photo: '/images/partners/kosmos.jpg',
    photoPos: 'object-center',
    darkLogoSurface: true,
    url: 'https://www.kosmosenergy.com/',
    accent: '#0284c7',
  },
  {
    key: 'petrosa',
    name: 'PetroSA',
    short: 'PetroSA',
    shortContext: 'Deepwater JV Partner',
    logo: '/petrosa.png',
    photo: '/images/partners/petrosa.jpg',
    photoPos: 'object-[64%_50%]',
    url: 'https://www.petrosa.co.za/',
    accent: '#0e6b40',
  },
  {
    key: 'gnpc',
    name: 'GNPC',
    short: 'GNPC',
    shortContext: 'National Oil Company',
    logo: '/gnpc.png',
    photo: '/images/partners/gnpc.jpg',
    photoPos: 'object-top',
    url: 'https://www.gnpcghana.com/',
    accent: '#b45309',
  },
  {
    key: 'explorco',
    name: 'Explorco',
    short: 'Explorco',
    shortContext: 'Upstream E&P Arm',
    logo: '/explorco.png',
    photo: '/images/partners/explorco.jpg',
    photoPos: 'object-center',
    url: 'https://gnpcexplorco.com',
    accent: '#cc2222',
  },
]

export const STCCI_PROFILE = {
  name: 'Sekondi-Takoradi Chamber of Commerce & Industry',
  short: 'STCCI',
  logo: '/stcci.png',
  url: 'https://stcci.org',
  headlineTop: 'Implementing Bright Start',
  headlineBottom: "Across the 7 Coastal Districts in Ghana's Western Region.",
  summary:
    'As the implementing partner of the Bright Start Project, the Sekondi-Takoradi Chamber of Commerce & Industry (STCCI) leads on-the-ground coordination and delivery across the 7 coastal districts of the Western Region of Ghana.',
  efforts: [
    'Teacher Training & STEM Workshops',
    'Provision of Teaching & Learning Materials',
    'Infrastructure Support',
    'Learning Management System Coordination',
  ],
} as const

export const FAQS = [
  {
    q: 'What is the Bright Start Portal?',
    a: 'The Bright Start Portal is an interactive Learning Management System (LMS) designed to support STEM education by providing educators with structured lesson plans, quizzes, and digital teaching resources.',
  },
  {
    q: 'Who can access the portal?',
    a: 'The portal is accessible to Administrators, STEM Coordinators, Headteachers, Teachers, District Directors, and Regional Directors, each with specific permissions and responsibilities.',
  },
  {
    q: 'What features does the dashboard provide?',
    a: 'The dashboard offers an overview of user activity, uploaded files, quiz results, and total lessons, allowing admins and coordinators to monitor engagement and performance.',
  },
  {
    q: 'What are the different user roles and permissions?',
    a: 'Admins manage the portal and analytics; STEM Coordinators oversee lesson implementation per district; Headteachers and Teachers access STEM materials and assessments; District and Regional Directors monitor engagement.',
  },
  {
    q: 'How do I get technical support or reset my password?',
    a: 'Sign in and navigate to Account Settings to update your password, or contact the support team at stcci.ghana@gmail.com or +233 24 469 4781.',
  },
]
