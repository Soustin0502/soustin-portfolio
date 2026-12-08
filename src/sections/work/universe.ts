/**
 * Project universe — shared state, geometry and layout maths.
 * The DOM orbit (nodes, filters, panel) and the WebGL scene both read from
 * here so they stay spatially consistent.
 */
import { createStore } from '../../lib/store'
import { projects, matchesFilters, type Discipline, type TechGroup } from '../../data/projects'
import auraGeometry from './auraGeometry.json'

/* ─────────────── scene constants (world units) ─────────────── */
export const SCENE = {
  fov: 30,
  baseDistance: 12,
  /** Nominal (vertical) radius of the artwork's ring, projected as if at ringZ. */
  ringRadius: 2.25,
  ringZ: -0.6,
  /** Depth of the artwork backdrop; the figure stands in front at z = 0. */
  artworkZ: -3,
}

/** The artwork's ring is slightly elliptical — width / height. */
export const RING_ASPECT = auraGeometry.ring.rx / auraGeometry.ring.ry
export { auraGeometry }

const tanHalf = Math.tan((SCENE.fov * Math.PI) / 360)

/**
 * Layout mode, set by the Work section. In compact mode (< 1024px, the
 * wheel layout) the artwork is the hero of the frame: the camera moves in
 * until the ring nearly spans the width.
 */
export const viewMode = { compact: false }

/** Camera distance that frames the halo for the current layout and aspect. */
export function cameraDistance(aspect: number) {
  const a = Math.max(aspect, 0.3)
  if (viewMode.compact) {
    const fitWidth = (SCENE.ringRadius * RING_ASPECT * 0.98) / (tanHalf * a)
    return Math.max(9.4, fitWidth)
  }
  const fitWidth = (SCENE.ringRadius * 1.28) / (tanHalf * a)
  return Math.max(SCENE.baseDistance, fitWidth)
}

/** Projected halo radius in CSS px for a canvas of the given size. */
export function ringRadiusPx(width: number, height: number) {
  const d = cameraDistance(width / height) - SCENE.ringZ
  const visibleHeight = 2 * d * tanHalf
  return (SCENE.ringRadius / visibleHeight) * height
}

/* ─────────────── state ─────────────── */
type Filters = { discipline: Discipline | 'all'; tech: TechGroup | 'all' }

const FILTER_KEY = 'sr-universe-filters'

function loadFilters(): Filters {
  try {
    const raw = sessionStorage.getItem(FILTER_KEY)
    if (raw) return { discipline: 'all', tech: 'all', ...JSON.parse(raw) }
  } catch {
    /* storage unavailable */
  }
  return { discipline: 'all', tech: 'all' }
}

export const universe = createStore({
  ...loadFilters(),
  hovered: null as string | null,
  selected: null as string | null,
  /** Screen-space origin of the portal transition (px). */
  origin: { x: 0, y: 0 },
})

universe.subscribe(() => {
  const { discipline, tech } = universe.get()
  try {
    sessionStorage.setItem(FILTER_KEY, JSON.stringify({ discipline, tech }))
  } catch {
    /* ignore */
  }
})

export function visibleProjects(discipline: Filters['discipline'], tech: Filters['tech']) {
  return projects.filter((p) => matchesFilters(p, discipline, tech))
}

/**
 * Per-frame signals for the 3D scene (mutated imperatively, never rendered).
 * Angles are in screen space: 0 = right, +π/2 = down.
 */
export const universeSignals = {
  focusAngle: 0,
  focusStrength: 0,
  /** 0..1 — camera travel into the selected project. */
  enter: 0,
  enterAngle: 0,
  /** 0..1 — scene assembly when the section first appears. */
  intro: 0,
}

if (import.meta.env.DEV) Object.assign(window, { __universe: { signals: universeSignals, store: universe } })

/* ─────────────── orbit layout ─────────────── */

/** Hand-balanced slots (degrees, screen space) keep the head and filters clear. */
const SLOTS: Record<number, number[]> = {
  1: [-12],
  2: [-6, 186],
  3: [-20, 28, 180],
  4: [-20, 28, 152, 200],
  5: [-40, 10, 60, 150, 210],
  6: [-40, 0, 40, 140, 180, 220],
}

export function slotAngles(count: number): number[] {
  const preset = SLOTS[count]
  const deg = preset ?? Array.from({ length: count }, (_, i) => -90 + 180 / count + (360 / count) * i)
  return deg.map((d) => (d * Math.PI) / 180)
}

/** Fill unused slots with the closest free angle so nodes travel short arcs. */
export function assignSlots(ids: string[], previous: Map<string, number>): Map<string, number> {
  const slots = slotAngles(ids.length)
  const result = new Map<string, number>()
  const free = [...slots]
  // Keep order stable: projects keep their relative order around the orbit.
  ids.forEach((id, i) => {
    const target = free[i]
    const prev = previous.get(id)
    if (prev === undefined) {
      result.set(id, target)
      return
    }
    // shortest angular path
    let delta = target - prev
    delta = Math.atan2(Math.sin(delta), Math.cos(delta))
    result.set(id, prev + delta)
  })
  return result
}
