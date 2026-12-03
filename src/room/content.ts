/**
 * Every word the room can show. Kept apart from the 3D scene so copy edits
 * never mean touching geometry.
 */

export type Block =
  | { kind: 'lede'; text: string }
  | { kind: 'stat'; value: string; label: string }
  | {
      kind: 'entry';
      title: string;
      when?: string;
      body?: string;
      bullets?: string[];
      tags?: string[];
      /** an onward link, e.g. a project's case study */
      more?: { label: string; href: string };
    }
  | { kind: 'tags'; title: string; tags: string[] }
  | { kind: 'link'; label: string; value: string; href: string }
  /** opens the brief dialog over the room, instead of leaving for a page */
  | { kind: 'brief'; label: string; value: string };

export type Section = {
  /** matches the mesh id in the scene */
  id: SectionId;
  /** the object you clicked, named as an object */
  object: string;
  title: string;
  /** this section's own URL, e.g. /projects */
  slug: string;
  /** one sentence; becomes the meta description for that URL */
  blurb: string;
  blocks: Block[];
};

export type SectionId =
  | 'laptop'
  | 'whiteboard'
  | 'corkboard'
  | 'pegboard'
  | 'shelf'
  | 'bookcase'
  | 'camera'
  | 'polaroids'
  | 'phone';

/** The deployed portfolio. Shared by the book object and the SEO build. */
export const SITE_URL = 'https://misbahsakin.vercel.app';

/** Copy for the little floor sign in the room. */
export const CAUTION_BOARD = {
  headline: 'CAUTION',
  title: 'WORK IN\nPROGRESS',
  footer: 'UPDATES\nCOMING SOON',
};

/** One line shown under each object's label while it is hovered or focused. */
export const HINTS: Record<SectionId, string> = {
  laptop: 'How I work — and what I own end to end.',
  whiteboard: 'Four roles on a real timeline. Hover a bar for the dates.',
  corkboard: 'Fourteen products, one case study each.',
  pegboard: 'The tools I reach for every day.',
  shelf: 'A few numbers I am proud of.',
  bookcase: 'Where the foundation came from.',
  camera: 'Six years behind the camera before product.',
  polaroids: 'People I organised with. Click a photo to flip it.',
  phone: 'The fastest way to reach me.',
};

/** The short note written on the back of each polaroid. */
export const POLAROID_NOTES: Record<string, string> = {
  'HULT PRIZE': 'Campus chapter — a business idea competition I helped organise.',
  IEEE: 'Student branch work: events, volunteers, and a lot of late nights.',
  BANGLALINK: 'Campus ambassador — talks, drives and on-ground coordination.',
  JOYODDHONEY: 'Festival committee — the first event I helped run at scale.',
  'PITHA UTSHAB': 'One of the biggest student festivals I worked on.',
  SPRIHA: 'Volunteer team — 500+ people through a single event.',
};

/** A one-line "what I used it for" shown when a tool chip is hovered. */
export const TOOL_NOTES: Record<string, string> = {
  JIRA: 'Sprint planning, backlog health and release tracking.',
  ClickUp: 'Task and doc tracking for cross-functional delivery.',
  Notion: 'PRDs, meeting notes and the team knowledge base.',
  Figma: 'Wireframes, design review and handoff to engineering.',
  Miro: 'Workshops, journey maps and rough-then-structured ideas.',
  Trello: 'Lightweight boards for small delivery work.',
  Confluence: 'Decision records and product documentation.',
  GitHub: 'Issue triage and release coordination with engineering.',
  Postman: 'API checks while validating requirements.',
  Superset: 'Dashboards for product health and reporting.',
  Claude: 'Drafting, summarising and pressure-testing requirements.',
  Cursor: 'Small scripts and data wrangling during discovery.',
  Gemini: 'Research summaries and first-pass analysis.',
  'Google AI Studio': 'Prototyping AI-assisted product ideas.',
  'GitHub Copilot': 'Faster review of routine code changes.',
  Perplexity: 'Source-checking and quick competitive research.',
  'DaVinci Resolve': 'Editing the films that came before product.',
  'Power BI': 'Reporting dashboards for stakeholders.',
  SQL: 'Pulling the numbers behind a product decision.',
};

export const EASTER_EGG_FACT =
  'I directed the feature film that won Best Feature at ANIMATIBA 2021 in Curitiba, Brazil.';

export const PROFILE = {
  name: 'Md Misbahul Islam',
  role: 'Product Manager',
  place: 'Dhaka, Bangladesh',
  email: 'misbahsakin1@gmail.com',
  phone: '+880 1601-802857',
  linkedin: 'https://linkedin.com/in/misbahsakin',
  resume:
    'https://drive.google.com/file/d/1Yl1A1TrHsxdUDfN9YKd0TDZNtoNHwxIF/view?usp=drivesdk',
};

export const SECTIONS: Record<SectionId, Section> = {
  laptop: {
    id: 'laptop',
    object: 'The laptop',
    title: 'Product manager',
    slug: 'about',
    blurb:
      'Product manager for SaaS and fintech in Dhaka, with a QA background and two years owning delivery end to end.',
    blocks: [
      {
        kind: 'lede',
        text: 'I own SaaS and fintech products end to end — discovery, requirements, roadmap, delivery, launch, and the iteration nobody puts on the roadmap. I came up through QA, so I know exactly where a vague requirement ends up.',
      },
      { kind: 'stat', value: '2+', label: 'years owning product' },
      { kind: 'stat', value: '10 Cr+', label: 'BDT (~$800k) moving daily through features I shipped' },
      { kind: 'stat', value: '30%', label: 'faster delivery after recutting the backlog' },
      { kind: 'stat', value: '7+', label: 'engineers, designers and QA led at once' },
      {
        kind: 'entry',
        title: 'How I work',
        bullets: [
          'Write the PRD before the ticket — ambiguity gets expensive downstream.',
          'Prioritise with numbers where they exist and stated assumptions where they do not.',
          'Sit close to engineering, UX, and QA. A roadmap is only as real as the sprint.',
          'Watch product health after launch, not just before it.',
        ],
      },
    ],
  },

  whiteboard: {
    id: 'whiteboard',
    object: 'The roadmap wall',
    title: 'Experience',
    slug: 'experience',
    blurb:
      'Product roles at Riseup Labs and Sheba Platform, from trainee QA to B2B product manager, and what each one delivered.',
    blocks: [
      {
        kind: 'entry',
        title: 'Product Manager, B2B',
        when: 'Riseup Labs · Dhaka · Dec 2025 — present',
        body: 'B2B product strategy and execution for enterprise clients, from first conversation to shipped release.',
        bullets: [
          'Own the product lifecycle from discovery to launch, aligning client requirements with business objectives.',
          'Define and execute roadmaps, cutting delivery timelines 30% through Agile frameworks.',
          'Work with engineering, QA, and stakeholders to raise solution accuracy 15%.',
          'Translate enterprise client requirements into scalable product features.',
        ],
        tags: ['B2B Strategy', 'Roadmapping', 'Agile Delivery', 'Stakeholder Management'],
      },
      {
        kind: 'entry',
        title: 'Product Manager',
        when: 'Sheba Platform Limited · Dhaka · Oct 2024 — Nov 2025',
        body: 'Led cross-functional delivery on fintech and consumer platforms, lifting user engagement 40%.',
        bullets: [
          'Owned roadmap and execution, reducing delivery timelines 30%.',
          'Partnered with engineering and QA on scalable solutions, improving accuracy 15%.',
          'Drove cross-functional collaboration across fintech, raising project success rates 10%.',
        ],
        tags: ['Product Strategy', 'Agile Delivery', 'Data-Driven Decisions'],
      },
      {
        kind: 'entry',
        title: 'Associate Product Manager',
        when: 'Sheba Platform Limited · Dhaka · Apr 2024 — Sep 2024',
        bullets: [
          'Managed project timelines, reducing delivery times 30% with Agile methods.',
          'Drove adoption of new engineering tooling, improving project accuracy 15%.',
          'Collaborated across teams on fintech products, lifting success rates 10%.',
        ],
        tags: ['User Research', 'Roadmapping', 'Product Planning'],
      },
      {
        kind: 'entry',
        title: 'Trainee QA',
        when: 'Riseup Labs · Dhaka · 2023',
        body: 'Six-month intensive QA program, then real projects under senior guidance.',
        bullets: [
          'Hands-on SDLC and STLC: requirement analysis, test planning, execution, defect management.',
          'Built working expertise across testing tools and frameworks.',
        ],
        tags: ['Manual Testing', 'Test Case Design', 'JIRA', 'SQL'],
      },
      // aTech (motion graphics, 2022–23) lives in Creative, not twice on one CV.
    ],
  },

  corkboard: {
    id: 'corkboard',
    object: 'The wall of notes',
    title: 'Projects',
    slug: 'projects',
    blurb:
      'Fourteen products — from Sheba Pay and Sheba Manager to AI early-warning systems, a media platform and mobile games — each with a product case study.',
    blocks: [
      {
        kind: 'entry',
        title: 'Sheba Pay — enterprise payments',
        when: 'Fintech · payments at scale',
        body: 'Corporate transaction platform built for volume and reliability.',
        bullets: [
          '10 Cr+ BDT (~$800k) in daily transactions at 99.9% reliability.',
          'Aligned three cross-functional teams and cut processing issues 30%.',
        ],
        more: { label: 'Read the case study', href: '/work/sheba-pay' },
      },
      {
        kind: 'entry',
        title: 'Sheba Manager — business management',
        when: 'B2B SaaS',
        body: 'One platform for employee operations, access control, and internal workflows.',
        bullets: [
          'Serves 10,000+ enterprise users with role-based access control.',
          'Designed 10+ operational workflows for employee and business processes.',
        ],
        more: { label: 'Read the case study', href: '/work/sheba-manager' },
      },
      {
        kind: 'entry',
        title: 'Graphoskop — research tool',
        when: 'Research · analytics and visualisation',
        body: 'A research platform that turns study data into decisions.',
        bullets: [
          'Delivered 12 core visualisation and measurement modules.',
          'Turned stakeholder requirements into features that lifted reporting efficiency 65%.',
        ],
        more: { label: 'Read the case study', href: '/work/graphoskop' },
      },
      {
        kind: 'entry',
        title: 'Microfinance Loan Engine',
        when: 'NGO · lending automation',
        body: 'Digital loan processing from application through approval to repayment.',
        bullets: [
          'Designed 15 end-to-end loan lifecycle workflows.',
          'Improved processing turnaround 40% by reworking the flow.',
        ],
        more: { label: 'Read the case study', href: '/work/loan-engine' },
      },
      {
        kind: 'entry',
        title: 'PMOps',
        when: 'AI · product workspace · internal tool',
        body: 'Where a PM defines scope and keeps meeting notes, decisions, and comms in one place. In daily use for the team’s own product work.',
        bullets: ['Builds and maintains tasks and backlog straight from meetings and inputs.'],
        more: { label: 'Read the case study', href: '/work/pmops' },
      },
      {
        kind: 'entry',
        title: 'Midnight Arcade',
        when: 'Mobile game · real-reward platformer · in development',
        body: 'A 1980s-styled 2D platformer — the first microgame in an app where skill earns real rewards.',
        bullets: [
          '30 levels across three milestones, with anti-cheat and MFA-protected withdrawals.',
          'Built to a 150 MB store limit and Android 9 / iOS 15 minimum devices.',
        ],
        more: { label: 'Read the case study', href: '/work/midnight-arcade' },
      },
      {
        kind: 'entry',
        title: 'AI-integrated media & business platform',
        when: 'Riseup Labs · streaming, AI, automation, ERP · in delivery',
        body: 'Four connected products for one media group, phased from discovery to multi-city rollout.',
        more: { label: 'Read the case study', href: '/work/media-ecosystem' },
      },
      {
        kind: 'entry',
        title: 'Voice early warnings',
        when: 'Riseup Labs · AI · climate',
        body: 'Weather bulletins turned into spoken alerts in three low-resource languages.',
        more: { label: 'Read the case study', href: '/work/voice-early-warnings' },
      },
      {
        kind: 'entry',
        title: 'Weather bulletin automation',
        when: 'Riseup Labs · public sector · MVP delivered',
        body: 'Forecast in, finished Arabic bulletin out, published to four channels — in a six-week MVP.',
        more: { label: 'Read the case study', href: '/work/weather-bulletins' },
      },
      {
        kind: 'entry',
        title: 'Manuscript analysis for the web',
        when: 'Riseup Labs · research',
        body: 'A legacy desktop plugin with no spec, rebuilt as a secure web app for researchers.',
        more: { label: 'Read the case study', href: '/work/manuscript-analysis' },
      },
      {
        kind: 'entry',
        title: 'Interactive nautical chart catalogue',
        when: 'Riseup Labs · e-commerce · GIS',
        body: 'Plot a route on a map; every chart it crosses goes in the basket.',
        more: { label: 'Read the case study', href: '/work/nautical-charts' },
      },
      {
        kind: 'entry',
        title: 'Solitaire game rebuild',
        when: 'Riseup Labs · mobile game · in delivery',
        body: 'A published card game rewritten from Flutter to Unity, then extended with social and campaign features.',
        more: { label: 'Read the case study', href: '/work/solitaire-rebuild' },
      },
      {
        kind: 'entry',
        title: 'Privacy-first social calendar',
        when: 'Riseup Labs · consumer iOS · delivered',
        body: 'Plan real-world plans with friends, private by default — iOS app, guest web RSVP and admin console in about eleven weeks.',
        more: { label: 'Read the case study', href: '/work/social-calendar' },
      },
      {
        kind: 'entry',
        title: 'AI CV screening and applicant tracking',
        when: 'Riseup Labs · HR tech · AI · delivered',
        body: 'AI does the first read of 5,000 CVs at a time; HR makes every decision, with a full audit trail.',
        more: { label: 'Read the case study', href: '/work/ai-hiring-platform' },
      },
    ],
  },

  pegboard: {
    id: 'pegboard',
    object: 'The pegboard',
    title: 'Skills & tools',
    slug: 'skills',
    blurb:
      'Product management, quality assurance, delivery tooling, data and AI tools used day to day.',
    blocks: [
      {
        kind: 'tags',
        title: 'Product management',
        tags: [
          'Product Strategy',
          'Roadmapping',
          'Product Discovery',
          'User Research',
          'PRDs',
          'Prioritisation',
          'Agile / Scrum',
          'Sprint Planning',
          'Backlog Refinement',
          'KPI Definition',
          'Stakeholder Communication',
        ],
      },
      {
        kind: 'tags',
        title: 'Quality assurance',
        tags: [
          'Manual Testing',
          'Test Case Design',
          'QAT / UAT Documentation',
          'API Testing',
          'Performance Testing',
          'Defect Management',
        ],
      },
      {
        kind: 'tags',
        title: 'Delivery tools',
        tags: ['JIRA', 'ClickUp', 'Notion', 'Figma', 'Miro', 'Slack', 'Trello', 'Confluence', 'GitHub', 'Postman'],
      },
      {
        kind: 'tags',
        title: 'Data',
        tags: ['Power BI', 'Superset', 'Product Analytics', 'A/B Testing', 'SQL'],
      },
      {
        kind: 'tags',
        title: 'AI tools',
        tags: ['Claude', 'Cursor', 'ChatGPT', 'Gemini', 'Google AI Studio', 'GitHub Copilot', 'Perplexity', 'Lovable', 'Bolt.new'],
      },
      {
        kind: 'tags',
        title: 'Creative',
        tags: ['Premiere Pro', 'After Effects', 'Photoshop', 'Illustrator', 'DaVinci Resolve', 'Final Cut'],
      },
    ],
  },

  shelf: {
    id: 'shelf',
    object: 'The shelf',
    title: 'Awards & recognition',
    slug: 'awards',
    blurb:
      'AI Excellence Award, 40% product adoption growth, a 60% cut in defect rate, and cross-functional teams of seven or more.',
    blocks: [
      {
        kind: 'lede',
        text: 'What the work was measured by, rather than what it was called.',
      },
      {
        kind: 'entry',
        title: 'AI Excellence Award',
        when: 'Riseup Labs · Q1 2026',
        body: 'For AI prototypes and innovation projects.',
      },
      {
        kind: 'entry',
        title: 'Product adoption up 40%',
        when: 'Sheba Platform',
        body: 'Led the strategy behind a sustained lift in daily and monthly active users.',
      },
      {
        kind: 'entry',
        title: 'Defect rate down 60%',
        when: 'Quality assurance',
        body: 'Testing practice that cut defects while shortening the cycle — QA rounds went from two weeks to five days.',
      },
      {
        kind: 'entry',
        title: 'Team leadership',
        when: 'Across multiple projects',
        body: 'Ran cross-functional teams of 7+ — mobile, backend, and UI/UX — without losing a delivery date.',
      },
      { kind: 'stat', value: '40%', label: 'user growth' },
      { kind: 'stat', value: '60%', label: 'fewer defects' },
      { kind: 'stat', value: '64%', label: 'shorter QA cycle — two weeks to five days' },
      { kind: 'stat', value: '7+', label: 'people led at once' },
    ],
  },

  bookcase: {
    id: 'bookcase',
    object: 'The bookcase',
    title: 'Education & certifications',
    slug: 'education',
    blurb:
      'B.Sc. in Electronics and Telecommunication Engineering from CUET, plus product, Scrum and Six Sigma certifications.',
    blocks: [
      {
        kind: 'entry',
        title: 'B.Sc. Electronics & Telecommunication Engineering',
        when: 'Chittagong University of Engineering & Technology · 2019 — 2024',
        body: 'Majored in Telecommunication. Thesis on antenna design — the engineering background is why conversations with engineers tend to go quickly.',
        tags: ['Telecommunication', 'Networking', 'Software Development', 'GPA 3.19 / 4.0'],
      },
      {
        kind: 'entry',
        title: 'Higher Secondary Certificate',
        when: 'Cantonment Public School and College, Rangpur · 2018',
        tags: ['Science', 'IoT Projects', 'GPA 5.00 / 5.00'],
      },
      {
        kind: 'entry',
        title: 'Secondary School Certificate',
        when: 'Police Lines School and College, Rangpur · 2016',
        tags: ['Science', 'Club & ECA', 'GPA 5.00 / 5.00'],
      },
      {
        kind: 'entry',
        title: 'Product & process',
        bullets: [
          'Professional Diploma in Digital Products Management — MTF Institute of Management, Technology & Finance, 2025',
          'Product Owner Certification — Agile Enterprise Coach London, 2025',
          'Lean Six Sigma Yellow Belt, accredited — OPEXLEADER, 2025',
        ],
      },
      {
        kind: 'entry',
        title: 'Technical',
        bullets: [
          'Power BI Essential Training — Career Club, 2024',
          'SDLC and STLC — QA Academy, 2023',
          'Basic API Implementation — AppLink, 2022',
        ],
      },
    ],
  },

  camera: {
    id: 'camera',
    object: 'The camera',
    title: 'Creative & film',
    slug: 'creative',
    blurb:
      'Six years of design, motion graphics and film before product — including directing the feature film that won Best Feature at ANIMATIBA Brazil.',
    blocks: [
      {
        kind: 'lede',
        text: 'Six years of design and film before product management. It is why I can sit in a room with designers and be useful rather than decorative — and why a feature film I directed is on this CV next to a payment platform.',
      },
      {
        kind: 'entry',
        title: 'Motion Graphics and Video Editor',
        when: 'aTech · Remote · 2022 — 2023',
        bullets: [
          'Edited promotional videos and documentaries for a range of clients.',
          'Produced motion graphics and visual effects, running several projects at once against tight deadlines.',
        ],
        tags: ['Premiere Pro', 'After Effects', 'Color Grading', 'Motion Graphics'],
      },
      {
        kind: 'entry',
        title: 'Graphic Design & Video Editor',
        when: '2016 — 2022',
        bullets: [
          'HTM Records, Bangladesh · 2019 — 2022',
          'Graphic Design Director, CUET Model United Nations Club · 2021',
        ],
        tags: ['Photoshop', 'Illustrator', 'DaVinci Resolve', 'Final Cut'],
      },
      {
        kind: 'entry',
        title: 'Best Feature Film — director',
        when: 'ANIMATIBA 2021 · Festival Internacional de Animação de Curitiba, Brazil',
        body: 'I directed the feature film that won the award.',
      },
      {
        kind: 'entry',
        title: 'UNFPA Award',
      },
      {
        kind: 'entry',
        title: 'Official Selection',
        when: "International Children's Film Festival · 2018 — 2019",
      },
    ],
  },

  polaroids: {
    id: 'polaroids',
    object: 'The photo wall',
    title: 'Community & organising',
    slug: 'community',
    blurb:
      'HULT Prize, IEEE, Banglalink campus ambassador and festival organising: 500+ people managed at a single event, across 15+ voluntary projects.',
    blocks: [
      {
        kind: 'lede',
        text: 'Running events is product management with a harder deadline and no way to ship a patch afterwards. Most of what I know about stakeholders, I learned here first.',
      },
      {
        kind: 'entry',
        title: 'Campus leadership',
        when: '2021 — 2024',
        bullets: [
          'Campus Ambassador, AppLink (Banglalink)',
          'IT Secretary, HULT Prize Competition',
          'Design Coordinator, IEEE Face the Case 2.0',
          'Organising Secretary, Joyoddhoney, CUET',
        ],
      },
      {
        kind: 'entry',
        title: 'Events & coordination',
        when: '2016 — 2022',
        bullets: [
          'Chief Coordinator, Pitha Utshab 2022, Bangladesh Navy',
          'Coordinator, Alpona Utshab 1426, Rangpur · 2019',
          'Project Coordinator, Project Notun Jama, Spriha (NGO), Rangpur · 2017 — 2019',
        ],
      },
      { kind: 'stat', value: '500+', label: 'people managed at a single event' },
      { kind: 'stat', value: '15+', label: 'voluntary projects' },
    ],
  },

  phone: {
    id: 'phone',
    object: 'The phone',
    title: 'Start a conversation',
    slug: 'contact',
    blurb:
      'Get in touch about product roles and delivery ownership — email, phone, LinkedIn and a short brief form.',
    blocks: [
      {
        kind: 'lede',
        text: 'Open to product roles and to teams who need someone to own delivery. Email is fastest — I usually reply within 24 to 48 hours.',
      },
      { kind: 'link', label: 'Email', value: PROFILE.email, href: `mailto:${PROFILE.email}` },
      { kind: 'link', label: 'Phone', value: PROFILE.phone, href: `tel:${PROFILE.phone.replace(/[\s-]/g, '')}` },
      { kind: 'link', label: 'LinkedIn', value: 'linkedin.com/in/misbahsakin', href: PROFILE.linkedin },
      { kind: 'link', label: 'Résumé', value: 'View résumé', href: PROFILE.resume },
      { kind: 'brief', label: 'Message form', value: 'Send a brief' },
    ],
  },
};

/** Order used by the keyboard/mobile navigation. */
export const SECTION_ORDER: SectionId[] = [
  'laptop',
  'whiteboard',
  'corkboard',
  'pegboard',
  'shelf',
  'bookcase',
  'camera',
  'polaroids',
  'phone',
];

/** URL slug -> section id, for routing. */
export const BY_SLUG: Record<string, SectionId> = Object.fromEntries(
  SECTION_ORDER.map((id) => [SECTIONS[id].slug, id]),
) as Record<string, SectionId>;

export const NAV_LABEL: Record<SectionId, string> = {
  laptop: 'About',
  whiteboard: 'Experience',
  corkboard: 'Projects',
  pegboard: 'Skills',
  shelf: 'Awards',
  bookcase: 'Education',
  camera: 'Creative',
  polaroids: 'Community',
  phone: 'Contact',
};

/* ------------------------------------------------------------------ *
 * Case studies — one page each, at /work/<slug>.
 *
 * Text here is drawn only from the facts above. Optional fields with no
 * verified value (a product link, a video embed) are left out, not guessed.
 *
 * Art lives in public/work/<slug>/, generated by `npm run art` from this file
 * and the palette in room.css: cover.svg plus 01.svg and 02.svg. It is abstract
 * case-study artwork, not screenshots. To use real imagery, drop files in the
 * same folder and point cover/gallery below at them. Missing assets show as
 * labelled slots in `npm run dev` and are hidden from the live site.
 *
 * `video` takes an EMBED url, not a share link:
 *   YouTube  https://www.youtube.com/embed/VIDEO_ID
 *   Loom     https://www.loom.com/embed/VIDEO_ID
 *   Vimeo    https://player.vimeo.com/video/VIDEO_ID
 * ------------------------------------------------------------------ */

export type CaseStudy = {
  slug: string;
  title: string;
  tagline: string;
  status?: 'Live' | 'Delivered' | 'In development' | 'In delivery' | 'Internal tool';
  /** who it was for, described without naming them (most work is under NDA) */
  client?: string;
  role: string;
  period?: string;
  link?: { label: string; href: string };
  problem: string;
  approach: string[];
  outcome: string[];
  metrics: { value: string; label: string }[];
  stack: string[];
  cover?: string;
  /** generated art by default; point at real screenshots when available */
  gallery: { src: string; alt: string }[];
  video?: string;
  /**
   * Illustrative before/after comparison, drawn from the metrics above.
   * It is not a screenshot; the UI labels it as an illustration.
   */
  comparison?: {
    before: string[];
    after: string[];
    caption: string;
  };
};

export const CASE_STUDIES: CaseStudy[] = [
  {
    slug: 'sheba-pay',
    title: 'Sheba Pay',
    tagline: 'Enterprise payments built for volume and reliability.',
    role: 'Product Manager',
    status: 'Live',
    period: 'Sheba Platform · 2024 — 2025',
    problem:
      'Corporate clients needed to move large daily volumes through one transaction platform without failures or manual follow-up.',
    approach: [
      'Aligned three cross-functional teams around the platform’s volume and reliability goals.',
    ],
    outcome: [
      '10 Cr+ BDT (~$800k) in daily transactions at 99.9% reliability.',
      'Processing issues cut by 30%.',
    ],
    metrics: [
      { value: '10 Cr+', label: 'BDT moved daily' },
      { value: '99.9%', label: 'transaction reliability' },
      { value: '30%', label: 'fewer processing issues' },
    ],
    stack: ['Fintech', 'Payments', 'JIRA', 'Agile Delivery'],
    comparison: {
      before: ['Transactions split across queues', 'Manual reconciliation', 'No shared reliability view'],
      after: ['One transaction platform', '99.9% reliability', '30% fewer processing issues'],
      caption: 'Illustrative before / after — drawn from the measured outcome.',
    },
    cover: '/work/sheba-pay/cover.svg',
    gallery: [
      { src: '/work/sheba-pay/01.svg', alt: 'Sheba Pay — abstract system map' },
      { src: '/work/sheba-pay/02.svg', alt: 'Sheba Pay — abstract outcome study' },
    ],
  },
  {
    slug: 'sheba-manager',
    title: 'Sheba Manager',
    tagline: 'One platform for employee operations, access control and internal workflows.',
    role: 'Product Manager',
    status: 'Live',
    period: 'Sheba Platform · 2024 — 2025',
    problem:
      'Businesses ran employee operations, permissions and internal processes across separate tools, with no single place to control access.',
    approach: [
      'Designed 10+ operational workflows covering employee and business processes.',
      'Gave enterprise users role-based access control across the platform.',
    ],
    outcome: ['Serves 10,000+ enterprise users with role-based access control.'],
    metrics: [
      { value: '10,000+', label: 'enterprise users' },
      { value: '10+', label: 'operational workflows' },
    ],
    stack: ['B2B SaaS', 'Access control', 'Workflow design'],
    comparison: {
      before: ['Employee tools in separate silos', 'Permissions handled ad hoc', 'No shared workflow view'],
      after: ['One workspace for 10,000+ users', 'Role-based access control', '10+ operational workflows'],
      caption: 'Illustrative before / after — drawn from the measured outcome.',
    },
    cover: '/work/sheba-manager/cover.svg',
    gallery: [
      { src: '/work/sheba-manager/01.svg', alt: 'Sheba Manager — abstract system map' },
      { src: '/work/sheba-manager/02.svg', alt: 'Sheba Manager — abstract outcome study' },
    ],
  },
  {
    slug: 'graphoskop',
    title: 'Graphoskop',
    tagline: 'A research platform that turns study data into decisions.',
    role: 'Product Manager',
    problem:
      'Researchers had study data but no fast way to visualise and measure it, so reporting was slow and manual.',
    approach: [
      'Turned stakeholder requirements into a scoped set of visualisation and measurement modules.',
      'Delivered 12 core modules.',
    ],
    outcome: ['Reporting efficiency up 65%.'],
    metrics: [
      { value: '12', label: 'core modules delivered' },
      { value: '65%', label: 'more efficient reporting' },
    ],
    stack: ['Research', 'Analytics', 'Data visualisation'],
    comparison: {
      before: ['Study data in spreadsheets', 'Reporting built by hand', 'Slow turnaround to decisions'],
      after: ['12 scoped visualisation modules', 'One place to measure results', '65% more efficient reporting'],
      caption: 'Illustrative before / after — drawn from the measured outcome.',
    },
    cover: '/work/graphoskop/cover.svg',
    gallery: [
      { src: '/work/graphoskop/01.svg', alt: 'Graphoskop — abstract system map' },
      { src: '/work/graphoskop/02.svg', alt: 'Graphoskop — abstract outcome study' },
    ],
  },
  {
    slug: 'loan-engine',
    title: 'Microfinance Loan Engine',
    tagline: 'Digital loan processing from application through approval to repayment.',
    role: 'Product Manager',
    problem:
      'An NGO lender processed loans through a slow, largely manual flow from application to repayment.',
    approach: [
      'Mapped and redesigned the full loan lifecycle as 15 end-to-end workflows.',
      'Reworked the processing flow end to end.',
    ],
    outcome: ['Processing turnaround improved 40%.'],
    metrics: [
      { value: '15', label: 'loan lifecycle workflows' },
      { value: '40%', label: 'faster turnaround' },
    ],
    stack: ['Fintech', 'NGO lending', 'Workflow automation'],
    cover: '/work/loan-engine/cover.svg',
    gallery: [
      { src: '/work/loan-engine/01.svg', alt: 'Loan engine — abstract system map' },
      { src: '/work/loan-engine/02.svg', alt: 'Loan engine — abstract outcome study' },
    ],
  },
  {
    slug: 'pmops',
    title: 'PMOps',
    tagline: 'An AI product workspace: scope, notes, decisions and backlog in one place.',
    status: 'Internal tool',
    role: 'Product owner',
    problem:
      'Meeting notes, decisions and comms lived in different places, so the backlog drifted away from what was actually agreed.',
    approach: [
      'One workspace where a PM defines scope and keeps notes, decisions and comms together.',
      'Tasks and backlog are built and maintained straight from meetings and inputs.',
    ],
    outcome: ['In daily use for the team’s own product work.'],
    metrics: [],
    stack: ['AI', 'Product operations'],
    cover: '/work/pmops/cover.svg',
    gallery: [
      { src: '/work/pmops/01.svg', alt: 'PMOps — abstract system map' },
      { src: '/work/pmops/02.svg', alt: 'PMOps — abstract outcome study' },
    ],
  },
  {
    slug: 'midnight-arcade',
    title: 'Midnight Arcade',
    tagline:
      'A 1980s-styled 2D platformer — the first microgame in a mobile app where skill earns real rewards.',
    status: 'In development',
    client: 'An indie game studio in Dhaka',
    role: 'Product Manager · Riseup Labs',
    period: 'Feb 2026 — Dec 2026',
    problem:
      'A game where players can win tokens worth real money has to be fun, fair and hard to cheat at the same time — and still fit a phone, the app stores’ rules and an eight-month plan.',
    approach: [
      'Split delivery into three milestones: core app and level 1; then events, payouts, competitive mode and levels 2–10 as the first release; then levels 11–30.',
      'Treated trust as a feature: server-side validation, encryption, action logs and multi-factor authentication on every withdrawal.',
      'Designed the economy around two currencies — coins bought in-app and tokens earned through play — with a free mode and a paid-entry competitive mode.',
      'Held the build to hard platform limits: a 150 MB store cap, Android 9 / iOS 15 minimum devices, and restorable purchases for Apple.',
      'Ran the vendor–client loop: task tracking, status meetings and progress reports between the studio and the dev team.',
    ],
    outcome: [
      'First release scoped at 10 levels; the full game at 30.',
      'Success bar: about a minute per level for an average player, with rewards that feel achievable but earned.',
    ],
    metrics: [
      { value: '30', label: 'levels planned' },
      { value: '3', label: 'delivery milestones' },
      { value: '8 mo', label: 'delivery plan' },
    ],
    stack: ['Unity 6', 'Android', 'iOS', 'Firebase', 'Unity Ads', 'Unity IAP', 'OAuth 2.0 + MFA'],
    cover: '/work/midnight-arcade/cover.svg',
    gallery: [
      { src: '/work/midnight-arcade/01.svg', alt: 'Midnight Arcade — abstract system map' },
      { src: '/work/midnight-arcade/02.svg', alt: 'Midnight Arcade — abstract outcome study' },
    ],
  },
  /* ---- Client work at Riseup Labs. Drawn from the project contracts:
     clients are described, not named, and nothing financial or legal is
     included. Each one needs your confirmation before it goes live. ---- */
  {
    slug: 'media-ecosystem',
    title: 'AI-integrated media & business platform',
    tagline:
      'Four connected products for one media group: streaming with live sports, enterprise AI, workflow automation and an ERP.',
    status: 'In delivery',
    client: 'A media group launching in Bangladesh, with global rollout plans',
    role: 'Product Manager · Riseup Labs',
    period: 'Aug 2026 — Jan 2027',
    problem:
      'The client wanted a streaming service, an AI layer, automation and an ERP at once — far more than one release could hold, and much of it dependent on third parties: content rights, payment merchants, TV-platform SDKs and AI providers.',
    approach: [
      'Tagged every scope item as Committed, Discovery-dependent, Optional or Third-party-dependent, so the plan only promised what the team controlled.',
      'Phased the programme — discovery, core launch, growth, enterprise scale — with a review gate between phases and a pilot market before the multi-city rollout.',
      'Kept AI providers behind swappable adapters with human approval and audit, so no single vendor became a dependency.',
      'Ran weekly reporting on progress, risks, dependencies and decisions needed from the client; owned change control, UAT and acceptance.',
    ],
    outcome: [
      'Service targets agreed up front: 99.5% monthly uptime, critical issues fixed within 8 hours, recovery within 4 hours.',
      'Separate acceptance criteria and test gates per module — playback, ERP, AI agents, automation, security and performance.',
    ],
    metrics: [
      { value: '4', label: 'products in one platform' },
      { value: '99.5%', label: 'uptime target' },
      { value: '4', label: 'delivery phases' },
    ],
    stack: [
      'Web',
      'Android',
      'iOS',
      'Smart TV',
      'HLS + DRM',
      'LLM orchestration',
      'Workflow automation',
      'ERP',
      'AWS',
    ],
    cover: '/work/media-ecosystem/cover.svg',
    gallery: [
      { src: '/work/media-ecosystem/01.svg', alt: 'Media platform — abstract system map' },
      { src: '/work/media-ecosystem/02.svg', alt: 'Media platform — abstract outcome study' },
    ],
  },
  {
    slug: 'voice-early-warnings',
    title: 'Voice early warnings in low-resource languages',
    tagline:
      'AI that turns official weather bulletins into spoken alerts in three under-served languages.',
    client: 'A non-profit working with a national weather authority in East Africa',
    role: 'Product Manager · Riseup Labs',
    period: 'From Jun 2026',
    problem:
      'Weather warnings were published as dense PDF bulletins in formal Arabic, which many of the communities most at risk could not read — and two of the target languages had almost no speech data to train on.',
    approach: [
      'Proved each language separately before building the full system: an Arabic demo first, then a three-language proof of concept, then the MVP.',
      'Gated every phase on the client’s inputs being ready, because the language data needed several validation rounds with native speakers.',
      'Kept a human in the loop: an LLM simplifies the bulletin, but nothing is voiced and released without review and approval in the dashboard.',
      'Defined acceptance in the users’ terms — native speakers sign off each language, and five random bulletins chosen by the client must convert end to end.',
    ],
    outcome: [
      'A pipeline from PDF intake through summarising, localising and text-to-speech to MP3/WAV export, with an API ready for future integration.',
      'Built to work with fewer than 50 hours of recordings per language.',
    ],
    metrics: [
      { value: '3', label: 'low-resource languages' },
      { value: '5', label: 'bulletins in the acceptance test' },
      { value: '<50 h', label: 'training audio per language' },
    ],
    stack: ['Python', 'FastAPI', 'LLMs', 'Text-to-speech', 'PyTorch', 'PostgreSQL', 'Docker'],
    cover: '/work/voice-early-warnings/cover.svg',
    gallery: [
      { src: '/work/voice-early-warnings/01.svg', alt: 'Early-warning dashboard — abstract system map' },
      { src: '/work/voice-early-warnings/02.svg', alt: 'Early-warning dashboard — abstract outcome study' },
    ],
  },
  {
    slug: 'weather-bulletins',
    title: 'Weather bulletin automation (MVP)',
    tagline:
      'A morning of formatting becomes minutes: forecasts in, finished Arabic bulletins out, published to every channel.',
    status: 'Delivered',
    client: 'A national meteorological authority, through a development partner',
    role: 'Product Manager · Riseup Labs',
    period: 'Sep 2026 — Nov 2026',
    problem:
      'Forecasters spent hours each morning hand-formatting bulletins — maps, tables for every state and city, Arabic layout — before posting them channel by channel.',
    approach: [
      'Fixed a six-week MVP as three two-week sprints, each ending in a working build shown to the client and the forecasters.',
      'Made a human approval gate mandatory: nothing publishes without a reviewer’s sign-off, and every version is kept.',
      'Set the bar as fidelity: each generated bulletin is checked side by side against the current one and accepted only when the forecasters confirm it matches.',
      'Wrote an explicit out-of-scope list — model ingestion, AI interpretation, audio, extra social channels — to protect the timeline, while leaving integration points for later.',
      'Used official channel APIs only, with an assisted mode where none existed.',
    ],
    outcome: [
      'One workflow from forecast entry to PDF/image export and scheduled publishing to WhatsApp, Facebook, the website and email.',
      'UAT run with forecasters on real bulletin data; release only with no critical or high-severity defects open.',
    ],
    metrics: [
      { value: '6 wk', label: 'MVP, in 3 sprints' },
      { value: '18 · 28', label: 'states · cities auto-tabulated' },
      { value: '4', label: 'publishing channels' },
    ],
    stack: ['React', 'TypeScript', 'Django', 'FastAPI', 'PostGIS', 'Celery', 'WhatsApp Business API', 'Docker'],
    cover: '/work/weather-bulletins/cover.svg',
    gallery: [
      { src: '/work/weather-bulletins/01.svg', alt: 'Bulletin workbench — abstract system map' },
      { src: '/work/weather-bulletins/02.svg', alt: 'Bulletin workbench — abstract outcome study' },
    ],
  },
  {
    slug: 'manuscript-analysis',
    title: 'Manuscript analysis plugin, rebuilt for the web',
    tagline:
      'A student-written desktop tool for measuring medieval letterforms, turned into a secure web app for researchers.',
    client: 'A national research institute in France',
    role: 'Product Manager · Riseup Labs',
    period: 'Nov 2025 — Feb 2026',
    problem:
      'Researchers depended on a desktop plugin written by a student, with no specification, that had to move into the institute’s manuscript-viewing platform without losing any of its calculations.',
    approach: [
      'Started with scoping workshops — functional and technical — and turned what the researchers did by hand into epics, user stories and a prioritised roadmap.',
      'Took ownership of the legacy code before writing new code, so the web version reproduced the original results exactly.',
      'Caught and resolved contradictory requirements in the brief (whether login was needed at all) before they reached development.',
      'Agreed a phased scope that let lower-priority features move to a later release without blocking the core.',
      'Ran weekly sprints and weekly client reviews, with Figma mockups ahead of build.',
    ],
    outcome: [
      'Image upload and server-side processing for up to 200 images per session, with XLS/CSV export.',
      'Sensitive logic kept on the server, with role-based access, backups and in-app plugin updates.',
    ],
    metrics: [
      { value: '200', label: 'images per session' },
      { value: '3 mo', label: 'delivery' },
      { value: '3', label: 'phases: scope, build, deploy' },
    ],
    stack: ['Java', 'ImageJ', 'Web app', 'Figma', 'Trello'],
    cover: '/work/manuscript-analysis/cover.svg',
    gallery: [
      { src: '/work/manuscript-analysis/01.svg', alt: 'Manuscript analysis — abstract system map' },
      { src: '/work/manuscript-analysis/02.svg', alt: 'Manuscript analysis — abstract outcome study' },
    ],
  },
  {
    slug: 'nautical-charts',
    title: 'Interactive nautical chart catalogue',
    tagline:
      'A Shopify app where sailors plot a route on a map and every chart it crosses lands in the basket.',
    client: 'A US nautical chart retailer',
    role: 'Product Manager · Riseup Labs',
    period: 'Nov 2025 — Feb 2026',
    problem:
      'Customers had to work out for themselves which of thousands of charts, from seven national hydrographic offices, covered their voyage — then find and buy each one.',
    approach: [
      'Framed the product around the customer’s real task — planning a route — rather than browsing a catalogue.',
      'Scoped three ways to select charts: plot waypoints, draw an area, or upload a standard RTZ route file.',
      'Split purchase paths: paper charts through Shopify checkout, digital charts through a quote request.',
      'Held the build to the client’s security bar — encryption at rest and in transit, least-privilege access, MFA — and to each data provider’s usage terms.',
    ],
    outcome: [
      'A custom Shopify app with map, route tools, basket integration and an admin dashboard for catalogue, routes and orders.',
      'Delivered against milestone acceptance, with a deployment guide, QA documentation and post-launch support.',
    ],
    metrics: [
      { value: '7', label: 'hydrographic data sources' },
      { value: '3', label: 'ways to select charts' },
      { value: '3 mo', label: 'delivery' },
    ],
    stack: ['Shopify app', 'GIS / maps', 'Chart data APIs', 'RTZ routes'],
    cover: '/work/nautical-charts/cover.svg',
    gallery: [
      { src: '/work/nautical-charts/01.svg', alt: 'Chart catalogue — abstract system map' },
      { src: '/work/nautical-charts/02.svg', alt: 'Chart catalogue — abstract outcome study' },
    ],
  },
  {
    slug: 'solitaire-rebuild',
    title: 'Solitaire game rebuild: Flutter to Unity',
    tagline:
      'A full rewrite of a published mobile card game, then a second phase of social and campaign features.',
    status: 'In delivery',
    client: 'A US mobile game publisher',
    role: 'Product Manager · Riseup Labs',
    period: 'Apr 2026 — Dec 2026',
    problem:
      'The published game had 40 logged issues — 25 of them in gameplay — and was unstable and visually inconsistent on its original framework.',
    approach: [
      'Used our QA audit of those 40 issues to back a full rewrite in Unity rather than patching, keeping the old app only as a reference.',
      'Started with a game design document written with the client, approved before any build, then one complete gameplay journey before scaling to every mode.',
      'Caught contradictory requirements early — screen orientation was specified three different ways — and locked decisions like the coin economy at kickoff.',
      'Phase two: locked eight new scope items (daily leaderboards, friend challenges, result sharing, a new campaign) and restructured campaigns into six separately purchasable packs with restore-purchase support.',
    ],
    outcome: [
      'Four game modes, 25-level campaigns, a shop and ranks, rebuilt with deterministic rules and tested on low- and high-end devices.',
      'Release readiness signed off against the locked scope, with the outstanding hint and stats issues verified before acceptance.',
    ],
    metrics: [
      { value: '40', label: 'legacy issues audited' },
      { value: '4', label: 'game modes rebuilt' },
      { value: '8', label: 'phase-two scope items' },
    ],
    stack: ['Unity', 'C#', 'Firebase', 'In-app purchases', 'Game Center', 'iOS', 'Android'],
    cover: '/work/solitaire-rebuild/cover.svg',
    gallery: [
      { src: '/work/solitaire-rebuild/01.svg', alt: 'Solitaire — abstract system map' },
      { src: '/work/solitaire-rebuild/02.svg', alt: 'Solitaire — abstract outcome study' },
    ],
  },
  {
    slug: 'social-calendar',
    title: 'Privacy-first social calendar for iOS',
    tagline:
      'A calendar-first app for planning real-world plans with friends — without turning into another social network.',
    status: 'Delivered',
    client: 'A consumer app startup',
    role: 'Product Manager · Riseup Labs',
    problem:
      'Coordinating plans meant juggling group chats, polls and calendars — and every app that solved it wanted to become a social feed. The client wanted the opposite: private by default, built around the calendar.',
    approach: [
      'Sequenced the MVP into four phases over about eleven weeks: personal calendar first, then social planning and guest RSVP, then shared views, chat and release, then the admin console.',
      'Let guests RSVP from a web page with one-time links — no app install needed — and designed revoke and resend from day one, because invite-link leakage was a named risk.',
      'Wrote acceptance criteria per phase that tested the promise, not just the feature: revoked links blocked, event chat archived 24 hours after the event, every admin action in an immutable log.',
      'Held the line on scope — no Android, payments or two-way calendar sync in the MVP — and shipped through TestFlight betas behind feature flags.',
      'Ran Scrum with one-to-two-week sprints, sprint-end and weekly demos, a shared Definition of Done and phase-level QA.',
    ],
    outcome: [
      'Delivered the iOS app, guest RSVP web page and admin console, with ongoing maintenance after launch.',
      'Admin KPI dashboards for DAU/MAU, retention and invite activity, plus moderation tools and PII masking.',
    ],
    metrics: [
      { value: '4', label: 'phases' },
      { value: '~11 wk', label: 'to full MVP' },
      { value: '3', label: 'surfaces: iOS, web RSVP, admin' },
    ],
    stack: ['Swift', 'SwiftUI', 'Laravel', 'Next.js', 'Firebase Cloud Messaging', 'Crashlytics', 'TestFlight'],
    cover: '/work/social-calendar/cover.svg',
    gallery: [
      { src: '/work/social-calendar/01.svg', alt: 'Social calendar — abstract system map' },
      { src: '/work/social-calendar/02.svg', alt: 'Social calendar — abstract outcome study' },
    ],
  },
  {
    slug: 'ai-hiring-platform',
    title: 'AI CV screening and applicant tracking',
    tagline:
      'An applicant tracking system where AI does the first read of thousands of CVs — and HR still makes every call.',
    status: 'Delivered',
    client: 'A large consumer-goods manufacturer in Bangladesh',
    role: 'Product Manager · Riseup Labs',
    problem:
      'HR was screening high volumes of CVs, in Bangla and English, by hand — slow, inconsistent between reviewers, and impossible to audit afterwards.',
    approach: [
      'Validated requirements with HR, IT and security together before building, then turned them into a finalised spec and backlog.',
      'Made the AI explainable and advisory: weighted criteria, a match score, red flags and skill gaps for every candidate, with a human review required before any rejection.',
      'Set acceptance on evidence — an AI accuracy validation report comparing the model against HR’s own decisions, and a performance test at 5,000 CVs.',
      'Built governance in from the start: versioned screening criteria, audit logs, consent and data-retention rules, and legal review of sensitive criteria such as age and gender.',
      'Ran sprint demos with stakeholders through delivery, and closed with training and handover.',
    ],
    outcome: [
      'Delivered the full path from requisition to hire: bulk CV upload with OCR and duplicate detection, AI shortlisting, a Kanban pipeline, a hiring-manager portal and interview scorecards.',
      'Analytics on time-to-hire and source performance, side-by-side comparison of 2–5 candidates, and exports for HR reporting.',
    ],
    metrics: [
      { value: '5,000', label: 'CVs per batch' },
      { value: '2', label: 'languages parsed' },
      { value: '100%', label: 'rejections reviewed by a human' },
    ],
    stack: ['React', 'TypeScript', 'Laravel', 'Python FastAPI', 'LLMs + OCR', 'PostgreSQL', 'Elasticsearch'],
    cover: '/work/ai-hiring-platform/cover.svg',
    gallery: [
      { src: '/work/ai-hiring-platform/01.svg', alt: 'Hiring platform — abstract system map' },
      { src: '/work/ai-hiring-platform/02.svg', alt: 'Hiring platform — abstract outcome study' },
    ],
  },
];
