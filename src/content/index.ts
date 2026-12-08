import bundled from './content.json'
import type { Content } from './types'
import { mergeContent } from './merge'

export type * from './types'

/** localStorage key the admin panel writes its unsaved draft to. */
export const DRAFT_KEY = 'sr-admin-draft'

/**
 * The site's content. Normally the bundled `content.json`; when the page is
 * opened as the admin's live preview (`/?preview`), the admin's unsaved
 * draft is used instead — only in that browser, never for visitors.
 */
function load(): Content {
  const base = bundled as unknown as Content
  if (typeof window === 'undefined') return base
  if (!new URLSearchParams(window.location.search).has('preview')) return base
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY)
    if (raw) return mergeContent(base, JSON.parse(raw) as Partial<Content>)
  } catch {
    /* corrupt draft — fall back to the published content */
  }
  return base
}

export const content: Content = load()
export const isPreview = content !== bundled && typeof window !== 'undefined'
