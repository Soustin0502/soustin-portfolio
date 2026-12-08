/**
 * Copy for About, Capabilities and Journey — sourced from
 * `src/content/content.json` and edited in the admin panel (/admin/).
 */
import { content } from '../content'
import { projects, projectsUsing } from './projects'

export type { Milestone } from '../content'

export const about = content.about

/* ──────────────────────────── Capabilities ─────────────────────────── */

export interface Capability {
  label: string
  /** Project ids or "site" (this portfolio) where the skill is visibly used. */
  evidence: string[]
}

export interface CapabilityGroup {
  id: string
  title: string
  note: string
  items: Capability[]
}

/**
 * Evidence = projects whose tech list uses the skill, projects with a GitHub
 * link (for "GitHub"), plus anything picked explicitly in the admin.
 */
function evidenceFor(label: string, extra: string[]): string[] {
  const auto = projectsUsing(label).map((p) => p.id)
  if (label.toLowerCase() === 'github') auto.push(...projects.filter((p) => p.links.github).map((p) => p.id))
  return [...new Set([...auto, ...extra])].filter((id) => id === 'site' || projects.some((p) => p.id === id))
}

export const capabilityGroups: CapabilityGroup[] = content.capabilities.groups.map((g) => ({
  ...g,
  items: g.items.map((c) => ({ label: c.label, evidence: evidenceFor(c.label, c.evidence) })),
}))

export function evidenceLabel(id: string): string {
  if (id === 'site') return 'This website'
  return projects.find((p) => p.id === id)?.title ?? id
}

/* ────────────────────────────── Journey ────────────────────────────── */

export const journey = content.journey.items
