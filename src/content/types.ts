/**
 * Shape of `content.json` — everything the admin panel (/admin/) can edit.
 * Missing facts stay `null` (or empty lists) and render as "to add" markers
 * while `settings.showPlaceholders` is on.
 */

export type SocialId = 'github' | 'linkedin' | 'instagram' | 'behance' | 'x' | 'dribbble' | 'youtube' | 'website'

export interface SocialLink {
  id: SocialId
  label: string
  /** Display handle without the @, e.g. "soustin". */
  handle: string | null
  url: string | null
}

export type SectionId = 'top' | 'about' | 'work' | 'capabilities' | 'journey' | 'contact'

export type Discipline = 'development' | 'design' | 'creative-technology' | 'experiments'
export type TechGroup = 'react' | 'python' | 'typescript' | 'framer' | 'figma' | 'supabase' | 'other'
export type CoverStyle = 'civic' | 'signal' | 'bistro' | 'gallery'

export interface TechItem {
  label: string
  group: TechGroup
}

export interface Project {
  id: string
  title: string
  tagline: string | null
  /** One-line description shown on the orbit node. */
  summary: string
  /** Display category, e.g. "Development / Civic Technology". */
  category: string
  disciplines: Discipline[]
  tech: TechItem[]
  year: string | null
  context: string | null
  overview: string | null
  description: string | null
  role: string | null
  problem: string | null
  solution: string | null
  features: string[]
  /** Honest caveats about what the project is / isn't. */
  note: string | null
  links: { github: string | null; live: string | null }
  media: {
    /** Generated concept cover used until real screenshots are added. */
    cover: CoverStyle
    /** Paths under /public, e.g. "/uploads/civiclens-1.webp". */
    screenshots: string[]
  }
  /** Accent used for the node glow and the cover art. */
  accent: string
}

export interface Milestone {
  id: string
  title: string
  context: string | null
  date: string | null
  body: string | null
  tags: string[]
  projectId?: string
}

export interface CapabilityItem {
  label: string
  /** Extra evidence beyond projects whose tech uses this label: project ids or "site". */
  evidence: string[]
}

export interface CapabilityGroupContent {
  id: string
  title: string
  note: string
  items: CapabilityItem[]
}

export interface Content {
  settings: { showPlaceholders: boolean }
  seo: { title: string; description: string; shareDescription: string; /** 1200×630 link-preview image. */ image: string; /** Full address of the live site, e.g. https://name.github.io/repo/ */ siteUrl: string }
  site: {
    name: string
    firstName: string
    lastName: string
    descriptor: string[]
    roleLine: string[]
    intro: string
    statement: { lead: string[]; bridge: string; focus: string[] }
    details: { label: string; value: string }[]
    email: string | null
    socials: SocialLink[]
    heroCta: string
    /** Describes the hero portrait for screen readers. */
    portraitAlt: string
  }
  sections: { id: SectionId; label: string; inNav: boolean }[]
  about: {
    kicker: string
    headline: string[]
    pull: string
    blocks: { title: string; body: string }[]
    photo: string
    photoAlt: string
    photoCaption: string
  }
  work: { title: string[]; caption: string; captionTouch: string }
  projects: Project[]
  capabilities: { title: string[]; intro: string; groups: CapabilityGroupContent[] }
  journey: { aside: string; title: string[]; intro: string; items: Milestone[] }
  contact: { aside: string; title: string[]; primaryLabel: string; credit: string }
  /** Words in the scrolling band between About and Work. */
  band: string[]
  /** Small interface labels used around the site. */
  labels: Labels
}

export interface Labels {
  workHint: string
  workCount: string
  workEmptyTitle: string
  workEmptyBody: string
  workEmptyReset: string
  filterDiscipline: string
  filterTech: string
  projectOverview: string
  projectCategory: string
  projectTech: string
  projectRole: string
  projectLinks: string
  projectGithub: string
  projectLive: string
  projectProblemSection: string
  projectProblem: string
  projectApproach: string
  projectFeatures: string
  projectMedia: string
  projectNext: string
  capabilitiesSite: string
  contactSayHello: string
  contactElsewhere: string
  contactGithubFallback: string
  contactBackToTop: string
}
