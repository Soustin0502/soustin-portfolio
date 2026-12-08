import type { Content } from '../content/types'

export interface Issue {
  tab: TabId
  /** Project id when the issue belongs to a project. */
  target?: string
  message: string
}

export type TabId = 'identity' | 'hero' | 'about' | 'work' | 'projects' | 'capabilities' | 'journey' | 'contact' | 'navigation' | 'seo' | 'publish'

const URL_RE = /^(https?:\/\/|mailto:)\S+$/i
const PATH_RE = /^(\/|https?:\/\/)\S+$/i
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/
const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

/** Problems that would break the site or look broken. Saving is blocked while any exist. */
export function validate(c: Content): Issue[] {
  const out: Issue[] = []
  const need = (ok: unknown, tab: TabId, message: string, target?: string) => {
    if (!ok) out.push({ tab, message, target })
  }

  need(c.site.name.trim(), 'identity', 'Full name is empty.')
  need(c.site.firstName.trim() && c.site.lastName.trim(), 'identity', 'First and last name are used for the big hero title — fill both.')
  need(!c.site.email || EMAIL_RE.test(c.site.email), 'contact', `"${c.site.email}" is not a valid email address.`)
  c.site.socials.forEach((s) => {
    need(s.label.trim(), 'contact', 'A social link has no label.')
    need(!s.url || URL_RE.test(s.url), 'contact', `${s.label || 'Social'} link must start with https://`)
  })
  need(c.site.heroCta.trim(), 'hero', 'The hero button needs a label.')
  need(c.about.headline.length, 'about', 'The About headline is empty.')
  need(!c.about.photo || PATH_RE.test(c.about.photo), 'about', 'The About photo must be a path like /uploads/photo.webp or a full URL.')

  const ids = new Set<string>()
  c.projects.forEach((p, i) => {
    const name = p.title.trim() || `Project ${i + 1}`
    need(p.title.trim(), 'projects', `${name}: title is empty.`, p.id)
    need(SLUG_RE.test(p.id), 'projects', `${name}: the URL id must be lowercase letters, numbers and dashes.`, p.id)
    need(!ids.has(p.id), 'projects', `${name}: another project already uses the id "${p.id}".`, p.id)
    ids.add(p.id)
    need(p.summary.trim(), 'projects', `${name}: one-line summary is empty.`, p.id)
    need(p.category.trim(), 'projects', `${name}: category is empty.`, p.id)
    need(HEX_RE.test(p.accent), 'projects', `${name}: accent colour must be a hex value like #FFB347.`, p.id)
    need(!p.links.github || URL_RE.test(p.links.github), 'projects', `${name}: GitHub link must start with https://`, p.id)
    need(!p.links.live || URL_RE.test(p.links.live), 'projects', `${name}: live link must start with https://`, p.id)
    need(p.media.screenshots.every((s) => PATH_RE.test(s)), 'projects', `${name}: a screenshot path is invalid.`, p.id)
    need(p.tech.every((t) => t.label.trim()), 'projects', `${name}: a tool has no name.`, p.id)
  })

  const gids = new Set<string>()
  c.capabilities.groups.forEach((g) => {
    need(g.title.trim(), 'capabilities', 'A capability group has no title.')
    need(!gids.has(g.id), 'capabilities', `Two capability groups share the id "${g.id}".`)
    gids.add(g.id)
    need(g.items.every((i) => i.label.trim()), 'capabilities', `${g.title || 'A group'}: a skill has no name.`)
  })

  const mids = new Set<string>()
  c.journey.items.forEach((m) => {
    need(m.title.trim(), 'journey', 'A milestone has no title.')
    need(!mids.has(m.id), 'journey', `Two milestones share the id "${m.id}".`)
    mids.add(m.id)
  })

  c.sections.forEach((s) => need(s.label.trim(), 'navigation', `Section "${s.id}" needs a label.`))
  need(c.seo.title.trim(), 'seo', 'The page title is empty.')
  need(c.seo.description.trim(), 'seo', 'The search description is empty.')
  need(!c.seo.siteUrl || /^https?:\/\/\S+$/i.test(c.seo.siteUrl), 'seo', 'The live site address must start with https://')
  need(!c.seo.image || PATH_RE.test(c.seo.image), 'seo', 'The share image must be a path like /uploads/share.webp or a full URL.')
  return out
}

/** Gentle nudges — not blocking. */
export function seoHints(c: Content): string[] {
  const h: string[] = []
  if (c.seo.title.length > 65) h.push(`Title is ${c.seo.title.length} characters; search results usually cut off around 60.`)
  if (c.seo.description.length > 165) h.push(`Description is ${c.seo.description.length} characters; aim for 120–160.`)
  if (c.settings.showPlaceholders) h.push('"To add" placeholders are visible on the site. Switch them off in Settings before sharing it widely.')
  return h
}

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
