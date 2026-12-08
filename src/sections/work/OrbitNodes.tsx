/**
 * DOM layer of the orbit: accessible buttons positioned on an ellipse around
 * the halo, with energy connectors back to the ring. Positions are written
 * per frame (no React renders); filter changes tween each node's angle and
 * visibility so the remaining projects re-balance smoothly.
 *
 * Layout rules, applied every frame:
 *   1. place each card on the orbit ellipse
 *   2. keep it clear of the section's text ([data-orbit-avoid]) and navbar
 *   3. push apart any cards that would overlap each other
 */
import { useEffect, useRef } from 'react'
import { projects } from '../../data/projects'
import { useStore } from '../../lib/store'
import { gsap, EASE } from '../../lib/motion'
import { ProjectNode } from './ProjectNode'
import { RING_ASPECT, assignSlots, ringRadiusPx, universe, universeSignals } from './universe'

/** Keep cards clear of the fixed navbar. */
const NAV_CLEARANCE = 88
/** Minimum vertical gap between two cards. */
const CARD_GAP = 22

interface NodeState {
  angle: number
  vis: number
  spread: number
  hidden: boolean
}

interface Placed {
  id: string
  node: HTMLButtonElement
  line?: SVGGElement
  s: NodeState
  a: number
  x: number
  y: number
  w: number
  h: number
  hw: number
  hh: number
  isHover: boolean
}

interface Zone {
  l: number
  t: number
  r: number
  b: number
}

interface OrbitNodesProps {
  visibleIds: string[]
  reduced: boolean
  active: boolean
  /** Becomes true when the section first enters view. */
  entered: boolean
  onOpen: (id: string, el: HTMLElement, angle: number) => void
}

export function OrbitNodes({ visibleIds, reduced, active, entered, onOpen }: OrbitNodesProps) {
  const hovered = useStore(universe, (s) => s.hovered)
  const container = useRef<HTMLDivElement>(null)
  const nodes = useRef(new Map<string, HTMLButtonElement>())
  const lines = useRef(new Map<string, SVGGElement>())
  const state = useRef(new Map<string, NodeState>())
  const hoveredRef = useRef<string | null>(null)
  hoveredRef.current = hovered

  // initialise per-node state once
  if (state.current.size === 0) {
    const initial = assignSlots(visibleIds, new Map())
    for (const p of projects) {
      state.current.set(p.id, {
        angle: initial.get(p.id) ?? 0,
        vis: 0,
        spread: reduced ? 1 : 0,
        hidden: !visibleIds.includes(p.id),
      })
    }
  }

  // entrance: fly out from the figure
  useEffect(() => {
    if (!entered) return
    const tweens: gsap.core.Tween[] = []
    let i = 0
    for (const p of projects) {
      const s = state.current.get(p.id)!
      if (s.hidden) continue
      tweens.push(
        gsap.to(s, {
          vis: 1,
          spread: 1,
          duration: reduced ? 0.01 : 1.6,
          delay: reduced ? 0 : 0.5 + i * 0.12,
          ease: EASE.out,
        }),
      )
      i++
    }
    return () => tweens.forEach((t) => t.kill())
  }, [entered, reduced])

  // filter changes: animate out / re-slot / animate in
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const prev = new Map<string, number>()
    state.current.forEach((s, id) => prev.set(id, s.angle))
    const targets = assignSlots(visibleIds, prev)
    const tl = gsap.timeline()
    for (const p of projects) {
      const s = state.current.get(p.id)!
      if (!visibleIds.includes(p.id)) {
        s.hidden = true
        tl.to(s, { vis: 0, duration: reduced ? 0.01 : 0.55, ease: 'power2.in' }, 0)
        continue
      }
      const target = targets.get(p.id)!
      if (s.hidden) {
        // re-entering: appear at its new slot
        s.angle = target
        s.hidden = false
        tl.to(s, { vis: 1, spread: 1, duration: reduced ? 0.01 : 0.9, ease: EASE.out }, reduced ? 0 : 0.45)
      } else {
        tl.to(s, { angle: target, duration: reduced ? 0.01 : 1.2, ease: EASE.inOut }, reduced ? 0 : 0.2)
      }
    }
    return () => {
      tl.progress(1).kill()
    }
  }, [visibleIds, reduced])

  // per-frame placement
  useEffect(() => {
    const el = container.current
    if (!el || !active) return
    let t = 0
    // No-go zones (heading, filters, count) in container coordinates with a
    // margin; re-measured periodically for resizes and the header's reveal.
    let avoid: Zone[] = []
    let frame = 0
    const measureAvoid = () => {
      const c = el.getBoundingClientRect()
      const zones = el.closest('section')?.querySelectorAll<HTMLElement>('[data-orbit-avoid]') ?? []
      avoid = Array.from(zones).map((z) => {
        const r = z.getBoundingClientRect()
        return { l: r.left - c.left - 18, t: r.top - c.top - 16, r: r.right - c.left + 18, b: r.bottom - c.top + 16 }
      })
    }
    const hitsZone = (p: Placed, y: number) =>
      avoid.some((z) => p.x + p.hw > z.l && p.x - p.hw < z.r && y + p.hh > z.t && y - p.hh < z.b)

    const tick = (_time: number, deltaMs: number) => {
      t += reduced ? 0 : deltaMs / 1000
      if (frame++ % 30 === 0) measureAvoid()
      const W = el.clientWidth
      const H = el.clientHeight
      const cx = W / 2
      const cy = H / 2
      const r = ringRadiusPx(W, H)
      const rRingX = r * RING_ASPECT
      const rx = Math.min(Math.max(r * 1.62, rRingX + 140), W / 2 - 128)
      const ry = Math.min(r * 0.98, H / 2 - 110)
      const colX = rx * 0.94
      const enter = universeSignals.enter
      const minY = (p: Placed) => NAV_CLEARANCE + p.hh
      const maxY = (p: Placed) => H - p.hh

      // 1. orbit positions
      const placed: Placed[] = []
      let k = 0
      state.current.forEach((s, id) => {
        const node = nodes.current.get(id)
        if (!node) return
        const isHover = hoveredRef.current === id
        const sway = reduced || isHover ? 0 : Math.sin(t * 0.18 + k * 1.7) * 0.035
        const a = s.angle + sway
        const spread = 0.25 + 0.75 * s.spread
        const w = node.offsetWidth
        const h = node.offsetHeight
        const scale = 0.85 + 0.15 * s.vis
        placed.push({
          id,
          node,
          line: lines.current.get(id),
          s,
          a,
          // cards sit in two aligned columns either side of the artwork;
          // their connectors still meet the ring at the card's orbit angle
          x: cx + Math.sign(Math.cos(s.angle) || 1) * colX * spread,
          y: cy + Math.sin(a) * ry * spread + (reduced ? 0 : Math.sin(t * 0.6 + k) * 4),
          w,
          h,
          hw: (w * scale) / 2,
          hh: (h * scale) / 2,
          isHover,
        })
        k++
      })

      // 2 + 3. clear of text, then apart from each other (a few relaxation passes)
      const live = placed.filter((p) => p.s.vis > 0.05)
      for (let pass = 0; pass < 4; pass++) {
        for (const p of live) {
          for (const z of avoid) {
            if (p.x + p.hw > z.l && p.x - p.hw < z.r && p.y + p.hh > z.t && p.y - p.hh < z.b) {
              p.y = p.y < (z.t + z.b) / 2 ? z.t - p.hh : z.b + p.hh
            }
          }
          p.y = Math.min(Math.max(p.y, minY(p)), maxY(p))
        }
        for (let i = 0; i < live.length; i++) {
          for (let j = i + 1; j < live.length; j++) {
            const [up, down] = live[i].y <= live[j].y ? [live[i], live[j]] : [live[j], live[i]]
            const ox = Math.min(up.x + up.hw, down.x + down.hw) - Math.max(up.x - up.hw, down.x - down.hw)
            const oy = up.y + up.hh + CARD_GAP - (down.y - down.hh)
            if (ox <= 0 || oy <= 0) continue
            // move whichever card is free to move; split the difference if both are
            const upBlocked = hitsZone(up, up.y - oy / 2) || up.y - oy / 2 < minY(up)
            const downBlocked = hitsZone(down, down.y + oy / 2) || down.y + oy / 2 > maxY(down)
            if (upBlocked && !downBlocked) down.y += oy
            else if (downBlocked && !upBlocked) up.y -= oy
            else {
              up.y -= oy / 2
              down.y += oy / 2
            }
          }
        }
      }

      // write
      for (const p of placed) {
        const vis = p.s.vis * (1 - enter)
        const scale = 0.85 + 0.15 * p.s.vis
        p.node.style.transform = `translate3d(${(p.x - p.w / 2).toFixed(1)}px, ${(p.y - p.h / 2).toFixed(1)}px, 0) scale(${scale.toFixed(3)})`
        p.node.style.opacity = vis.toFixed(3)
        p.node.style.zIndex = p.isHover ? '5' : ''
        p.node.style.visibility = vis < 0.01 ? 'hidden' : 'visible'
        p.node.style.filter = p.s.vis < 0.98 ? `blur(${((1 - p.s.vis) * 6).toFixed(1)}px)` : ''
        p.node.dataset.angle = String(p.a)
        if (p.line) {
          const ax = cx + Math.cos(p.a) * rRingX
          const ay = cy + Math.sin(p.a) * r
          // connect to the card edge that faces the ring
          const bx = p.x < cx ? p.x + p.w / 2 - 4 : p.x - p.w / 2 + 4
          const by = p.y
          p.line.setAttribute('opacity', (vis * (p.isHover ? 1 : 0.55)).toFixed(3))
          const path = p.line.firstElementChild as SVGLineElement
          path.setAttribute('x1', ax.toFixed(1))
          path.setAttribute('y1', ay.toFixed(1))
          path.setAttribute('x2', bx.toFixed(1))
          path.setAttribute('y2', by.toFixed(1))
          const dot = p.line.lastElementChild as SVGCircleElement
          dot.setAttribute('cx', ax.toFixed(1))
          dot.setAttribute('cy', ay.toFixed(1))
        }
        if (p.isHover) universeSignals.focusAngle = p.a
      }
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [active, reduced])

  const setHover = (id: string, on: boolean) => {
    if (on) {
      universe.set({ hovered: id })
      universeSignals.focusAngle = state.current.get(id)?.angle ?? 0
      universeSignals.focusStrength = 1
    } else if (universe.get().hovered === id) {
      universe.set({ hovered: null })
      universeSignals.focusStrength = 0
    }
  }

  return (
    <div ref={container} className="pointer-events-none absolute inset-0 z-10">
      <svg aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible">
        {projects.map((p) => (
          <g
            key={p.id}
            ref={(g) => {
              if (g) lines.current.set(p.id, g)
              else lines.current.delete(p.id)
            }}
            opacity="0"
          >
            <line stroke={hovered === p.id ? '#FFD58A' : '#FFB347'} strokeWidth={hovered === p.id ? 1.2 : 0.8} strokeDasharray={hovered === p.id ? undefined : '2 4'} />
            <circle r={hovered === p.id ? 4 : 2.5} fill="#FFD58A" style={{ filter: 'drop-shadow(0 0 6px #FFB347)' }} />
          </g>
        ))}
      </svg>
      {projects.map((p, i) => {
        const s = state.current.get(p.id)!
        return (
          <ProjectNode
            key={p.id}
            ref={(n) => {
              if (n) nodes.current.set(p.id, n)
              else nodes.current.delete(p.id)
            }}
            project={p}
            index={i}
            hovered={hovered === p.id}
            dimmed={hovered !== null && hovered !== p.id}
            // accessibility follows the filter immediately; the visual exit is animated
            hidden={!visibleIds.includes(p.id)}
            onHover={(on) => setHover(p.id, on)}
            onOpen={(el) => onOpen(p.id, el, Number(el.dataset.angle ?? s.angle))}
          />
        )
      })}
    </div>
  )
}
