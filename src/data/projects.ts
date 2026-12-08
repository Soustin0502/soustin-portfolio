/**
 * Project universe — the single source of truth for the Work section.
 *
 * Projects live in `src/content/content.json` and are added, edited and
 * reordered from the admin panel (/admin/ → Projects). Nodes, filters,
 * counts, capability evidence and the expanded panel all derive from them.
 */
import { content } from '../content'
import type { Discipline, Project, TechGroup } from '../content'

export type { CoverStyle, Discipline, Project, TechGroup, TechItem } from '../content'

export { DISCIPLINES, TECH_FILTERS } from '../content/options'

export const projects: Project[] = content.projects

export function matchesFilters(p: Project, discipline: Discipline | 'all', tech: TechGroup | 'all') {
  const d = discipline === 'all' || p.disciplines.includes(discipline)
  const t = tech === 'all' || p.tech.some((x) => x.group === tech)
  return d && t
}

export function projectsUsing(label: string): Project[] {
  const key = label.toLowerCase()
  return projects.filter((p) => p.tech.some((t) => t.label.toLowerCase() === key))
}
