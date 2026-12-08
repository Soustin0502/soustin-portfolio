import type { Content } from './types'

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/**
 * Overlays `over` on `base`, one level deep — so a draft saved before a new
 * field existed still gets that field from `base` instead of breaking.
 */
export function mergeContent(base: Content, over: Partial<Content>): Content {
  const b = base as unknown as Record<string, unknown>
  const out: Record<string, unknown> = { ...b }
  for (const [k, v] of Object.entries(over)) out[k] = isObj(b[k]) && isObj(v) ? { ...b[k], ...v } : (v ?? b[k])
  return out as unknown as Content
}
