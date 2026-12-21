// All copy and data for the site lives here.

export const site = {
  name: 'Shayan Khan',
  short: 'Shayan K.',
  role: 'Web designer & front-end developer',
  // Not on the old portfolio yet. Fill these in and they appear automatically.
  city: '',
  timeZone: '', // e.g. 'Asia/Karachi'; empty = the visitor's own clock
  tzLabel: '',
  email: '',
  phone: '',
  year: '2026',
  since: '2020',
  resume: 'https://drive.google.com/file/d/1B6_pvfLHG_Pn7pGXIclPThPvh-lRVQEb/view?usp=sharing',
  // primary contact links (left side of the contact card)
  contacts: [
    { label: 'LinkedIn', text: '/in/shayan31', href: 'https://linkedin.com/in/shayan31' },
    {
      label: 'Résumé',
      text: 'View the PDF',
      href: 'https://drive.google.com/file/d/1B6_pvfLHG_Pn7pGXIclPThPvh-lRVQEb/view?usp=sharing',
    },
  ],
  socials: [
    { label: 'GitHub', handle: '@ishayankhan', href: 'https://github.com/ishayankhan' },
    { label: 'Instagram', handle: '@ranashayankhan', href: 'https://www.instagram.com/ranashayankhan' },
    { label: 'Facebook', handle: 'Shayan Khan', href: 'https://www.facebook.com/share/12GgycPbxRt/?mibextid=wwXIfr' },
  ],
}

export const nav: { id: string; label: string; menu?: false }[] = [
  { id: 'intro', label: 'Intro' },
  { id: 'manifesto', label: 'Approach' },
  { id: 'services', label: 'Services' },
  { id: 'stack', label: 'Toolkit', menu: false }, // shown in the dock, not the big menu
  { id: 'experience', label: 'Experience' },
  { id: 'work', label: 'Work' },
  { id: 'contact', label: 'Contact' },
]

export const specs: { k: string; v: string; live?: 'clock' }[] = [
  { k: 'Discipline', v: 'Web design & front-end development' },
  { k: 'Building since', v: site.since },
  { k: 'Stack', v: 'React, Tailwind CSS, Framer Motion' },
  { k: 'Platforms', v: 'Webflow, WordPress, Wix' },
  { k: 'Workflow', v: 'Vibe coding with Claude' },
  { k: 'Local time', v: '', live: 'clock' },
  { k: 'Availability', v: 'Select projects each year' },
]

export const services = [
  {
    title: 'Web design',
    tags: ['Webflow', 'Wix', 'Responsive'],
    body: 'Sites designed around the brand and the visitor, laid out to look right on every screen and built so the owner can keep them up to date.',
  },
  {
    title: 'Front-end',
    tags: ['React', 'Tailwind CSS', 'Framer Motion'],
    body: 'Fast, interactive interfaces in React. Clean components, considered motion and the small details that make a page feel finished.',
  },
  {
    title: 'CMS builds',
    tags: ['WordPress', 'Webflow CMS', 'On-page SEO'],
    body: 'Business websites on the platform that suits the team running them, tuned for performance and set up to be found on search.',
  },
  {
    title: 'Vibe coding',
    tags: ['Claude', 'Rapid prototypes', 'AI-assisted'],
    body: 'Ideas turned into working builds quickly by pairing with Claude. I direct, review and refine; the AI helps me move at the speed of the idea.',
  },
]

/** Tools shown as floating glass icons. `glyph` picks one of the 3D marks in three/StackScene. */
export const stack = [
  { name: 'HTML', glyph: 'html' },
  { name: 'CSS', glyph: 'css' },
  { name: 'JavaScript', glyph: 'js' },
  { name: 'React', glyph: 'atom' },
  { name: 'Tailwind CSS', glyph: 'wind' },
  { name: 'Framer Motion', glyph: 'spring' },
  { name: 'Git', glyph: 'git' },
  { name: 'GitHub', glyph: 'fork' },
  { name: 'WordPress', glyph: 'page' },
  { name: 'Webflow', glyph: 'bezier' },
  { name: 'Wix', glyph: 'drag' },
  { name: 'Claude', glyph: 'sparks' },
]

export const experience = [
  {
    role: 'Vibe coder',
    org: 'With Claude',
    span: 'Ongoing',
    body: 'AI-assisted development with Claude: prototyping, building and shipping front-ends faster, with a human eye on every decision.',
  },
  {
    role: 'Webflow designer',
    org: 'Webflow',
    span: '1 year',
    body: 'Designing and building responsive Webflow sites, from layout and interactions through to CMS structure and launch.',
  },
  {
    role: 'Front-end developer',
    org: 'Self-taught',
    span: 'Ongoing',
    body: 'Learning in public and building with React, Tailwind CSS and Framer Motion, with a soft spot for interactive, animated interfaces.',
  },
  {
    role: 'Freelance Wix designer',
    org: 'Fiverr',
    span: '2+ years',
    body: 'Custom Wix websites for clients across industries, shaped around each brand and built to turn visitors into customers.',
  },
  {
    role: 'WordPress developer',
    org: 'Tenz Soft',
    span: '1 year',
    body: 'Built and maintained responsive WordPress sites, with hands-on work in on-page SEO and performance tuning.',
  },
]

export type Project = {
  title: string
  /** wordmark on the generated poster */
  big: string
  small?: string
  kind: string
  href: string
  bg: string
  fg: string
  accent: string
  pattern: 'waves' | 'dots' | 'ui' | 'rings' | 'stripes' | 'blobs' | 'grid'
}

export const projects: Project[] = [
  { title: 'BrainWave', big: 'BrainWave', kind: 'React · AI', href: 'https://ishayankhan.github.io/Brainwave/', bg: '#17102e', fg: '#efeaff', accent: '#c6ff3d', pattern: 'ui' },
  { title: 'Fitness Website', big: 'Fitness', small: 'Website', kind: 'React · RapidAPI', href: 'https://monumental-horse-dc21f2.netlify.app/', bg: '#161616', fg: '#f1f1ee', accent: '#ffd23d', pattern: 'stripes' },
  { title: 'Spisak Agency', big: 'Spisak', small: 'Agency', kind: 'Wix · Agency', href: 'https://spisakagency.com/', bg: '#1437ff', fg: '#eaf0ff', accent: '#9df2ff', pattern: 'waves' },
  { title: 'Al-Faisal Racks', big: 'Al-Faisal', small: 'Racks', kind: 'WordPress · Industry', href: 'https://alfaisalracks.com/', bg: '#efe6d2', fg: '#191816', accent: '#2f6bff', pattern: 'grid' },
  { title: 'The Wellness Brothers', big: 'Wellness', small: 'Brothers', kind: 'Wix · Health', href: 'https://thewellnessbrothers.com/', bg: '#0f2a1c', fg: '#e6f2d5', accent: '#c6ff3d', pattern: 'rings' },
  { title: 'Khans Balti House', big: 'Khans', small: 'Balti House', kind: 'WordPress · Restaurant', href: 'https://khansbaltihouse.ie/', bg: '#f3c9b5', fg: '#2a0f08', accent: '#5b2bff', pattern: 'blobs' },
  { title: 'DAFL', big: 'DAFL', kind: 'Wix · Sports', href: 'https://www.dubaifootball.com/', bg: '#c9b6ff', fg: '#17102e', accent: '#ff5fa2', pattern: 'dots' },
]
