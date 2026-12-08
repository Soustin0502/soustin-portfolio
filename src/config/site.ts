/**
 * Site configuration — identity, navigation and contact channels.
 *
 * Values come from `src/content/content.json`, edited through the admin
 * panel at /admin/. Anything `null` renders as a clearly marked placeholder
 * while placeholders are switched on (Admin → Settings).
 */
import { content } from '../content'
import type { SectionId } from '../content'

export type { SectionId, SocialId, SocialLink } from '../content'

/** Show dashed "to add" markers for missing content. Switch off before going live. */
export const SHOW_PLACEHOLDERS = content.settings.showPlaceholders

export const site = content.site

export interface SectionMeta {
  id: SectionId
  index: string
  label: string
  /** Appears in the top navigation. */
  inNav: boolean
}

/** Page order is fixed; the index is derived from it. */
const ORDER: SectionId[] = ['top', 'about', 'work', 'capabilities', 'journey', 'contact']

export const sections: SectionMeta[] = ORDER.map((id, i) => {
  const s = content.sections.find((x) => x.id === id)
  return { id, index: String(i).padStart(2, '0'), label: s?.label ?? id, inNav: id !== 'top' && (s?.inNav ?? true) }
})

/** Header links, in the order the page presents them. */
export const navOrder: SectionId[] = sections.filter((s) => s.inNav).map((s) => s.id)
