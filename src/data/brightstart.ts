export interface School {
  name: string;
  img: string;
}

export interface District {
  key: string;
  short: string;
  name: string;
  schools: School[];
}

export const HERO_STATS = [
  { value: '3', label: 'Years of Impact', accent: false },
  { value: '7', label: 'Coastal Districts', accent: false },
  { value: '14', label: 'Partner Schools', accent: false },
  { value: '1,000+', label: 'Students Reached', accent: true },
];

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
];

export const DISTRICTS: District[] = [
  {
    key: 'ahanta-west',
    short: 'Ahanta-West',
    name: 'Ahanta-West District',
    schools: [
      { name: 'Cape 3 Points M/A Basic School', img: '/images/schools/cape3.jpg' },
      { name: 'Miemia M/A Basic School', img: '/images/schools/miemia.jpg' },
    ],
  },
  {
    key: 'shama',
    short: 'Shama',
    name: 'Shama District',
    schools: [
      { name: 'Shama Junction D/A Primary School', img: '/images/schools/shama-junction.jpg' },
      { name: 'Abuesi Methodist Basic School (A & B)', img: '/images/schools/abuesi.jpg' },
    ],
  },
  {
    key: 'stma',
    short: 'STMA',
    name: 'Sekondi-Takoradi Metropolitan Assembly (STMA)',
    schools: [
      { name: 'St. John The Baptist Catholic Primary (Essaman)', img: '/images/schools/stjohn.jpg' },
      { name: 'Gethsemane M/A Basic School', img: '/images/schools/gethsemane.jpg' },
    ],
  },
  {
    key: 'ekma',
    short: 'EKMA',
    name: 'Effia-Kwesimintsim Municipal Assembly (EKMA)',
    schools: [
      { name: 'Tanokrom M/A Basic School (A & B)', img: '/images/schools/tanokrom.jpg' },
      { name: 'Whindo Methodist Primary/KG School', img: '/images/schools/whindo.jpg' },
    ],
  },
  {
    key: 'nzema-east',
    short: 'Nzema-East',
    name: 'Nzema-East District',
    schools: [
      { name: 'Brawire/Akyinim M/A Basic School', img: '/images/schools/Brawire.jpg' },
      { name: 'Apewosika M/A Basic School', img: '/images/schools/apewosika.jpg' },
    ],
  },
  {
    key: 'ellembele',
    short: 'Ellembele',
    name: 'Ellembele District',
    schools: [
      { name: 'Ankobra Catholic Basic School', img: '/images/schools/ankobra.jpg' },
      { name: 'Santaso M/A Primary/JHS School', img: '/images/schools/santaso.jpg' },
    ],
  },
  {
    key: 'jomoro',
    short: 'Jomoro',
    name: 'Jomoro District',
    schools: [
      { name: 'Nana Ayebie Amihere M/A Basic School', img: '/images/schools/ayebie.jpg' },
      { name: 'Effasu M/A Primary and JHS', img: '/images/schools/efasu.jpg' },
    ],
  },
];

export const PARTNERS = [
  { name: 'Tullow Ghana', logo: '/tullow.PNG', url: 'https://www.tullowoil.com' },
  { name: 'Kosmos Energy', logo: '/kosmos.png', url: 'https://www.kosmosenergy.com/' },
  { name: 'PetroSA', logo: '/petrosa.png', url: 'https://www.petrosa.co.za/' },
  { name: 'GNPC', logo: '/gnpc.png', url: 'https://www.gnpcghana.com/' },
  { name: 'Explorco', logo: '/explorco.png', url: undefined },
];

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
];
