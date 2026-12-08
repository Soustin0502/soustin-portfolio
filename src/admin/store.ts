import { useCallback, useRef, useState } from 'react'
import type { Content } from '../content/types'

/** Same key the site reads in preview mode (src/content/index.ts). */
export const DRAFT_KEY = 'sr-admin-draft'
export const DIRTY_KEY = 'sr-admin-dirty'

interface History {
  past: Content[]
  present: Content | null
  future: Content[]
}

export type Edit = (fn: (draft: Content) => void) => void

/**
 * Editable content with undo / redo. `edit` receives a mutable copy; quick
 * successive edits (typing) are merged into a single undo step.
 */
export function useContentHistory() {
  const [h, setH] = useState<History>({ past: [], present: null, future: [] })
  const last = useRef(0)

  const edit: Edit = useCallback((fn) => {
    const now = Date.now()
    const merge = now - last.current < 800
    last.current = now
    setH((s) => {
      if (!s.present) return s
      const next = structuredClone(s.present)
      fn(next)
      return { past: merge ? s.past : [...s.past.slice(-100), s.present], present: next, future: [] }
    })
  }, [])

  const reset = useCallback((c: Content) => {
    last.current = 0
    setH({ past: [], present: c, future: [] })
  }, [])

  const undo = useCallback(() => {
    last.current = 0
    setH((s) => (s.past.length && s.present ? { past: s.past.slice(0, -1), present: s.past[s.past.length - 1], future: [s.present, ...s.future] } : s))
  }, [])

  const redo = useCallback(() => {
    last.current = 0
    setH((s) => (s.future.length && s.present ? { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1) } : s))
  }, [])

  return { content: h.present, edit, reset, undo, redo, canUndo: h.past.length > 0, canRedo: h.future.length > 0 }
}
