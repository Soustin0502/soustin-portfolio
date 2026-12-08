/**
 * The projects wheel for smaller screens: a rotary dial. Project cards hang
 * from the rim of a large wheel whose top arc rises beneath the figure;
 * swipe (or use the arrows / keyboard) to turn it. The active project rests
 * at the top, and the halo's highlight orbits the ring as the wheel turns,
 * so the 3D scene answers the hand.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { projects } from '../../data/projects'
import { gsap, EASE } from '../../lib/motion'
import { useReducedMotion } from '../../lib/hooks'
import { ArrowLeft, ArrowRight, ArrowUpRight } from '../../components/Icons'
import { CoverArt } from './CoverArt'
import { universeSignals } from './universe'

const TOP = 26 // px from the top of the dial to the crest of the wheel
const GAP = 30 // px of rim between neighbouring cards

interface OrbitDialProps {
  visibleIds: string[]
  onOpen: (id: string, el: HTMLElement, angle: number) => void
}

const mod = (v: number, n: number) => ((v % n) + n) % n

export function OrbitDial({ visibleIds, onOpen }: OrbitDialProps) {
  const items = useMemo(() => projects.filter((p) => visibleIds.includes(p.id)), [visibleIds])
  const n = items.length
  const reduced = useReducedMotion()
  const wrap = useRef<HTMLDivElement>(null)
  const ticks = useRef<SVGGElement>(null)
  const cards = useRef<(HTMLButtonElement | null)[]>([])
  const st = useRef({ rot: 0, R: 420, step: 0.6, w: 375 })
  const drag = useRef<{ x0: number; rot0: number; moved: boolean; lastX: number; lastT: number; v: number } | null>(null)
  const suppressClick = useRef(false)
  const [active, setActive] = useState(0)
  /** Measured wheel geometry for the SVG (positions update per frame via refs). */
  const [geo, setGeo] = useState({ w: 375, R: 420 })

  const layout = useCallback(() => {
    const { rot, R, step, w } = st.current
    const cx = w / 2
    cards.current.forEach((el, i) => {
      if (!el || i >= n) return
      let d = i - rot
      if (n > 1) d = mod(d + n / 2, n) - n / 2
      const a = d * step
      const ad = Math.abs(d)
      const x = cx + R * Math.sin(a) - el.offsetWidth / 2
      const y = TOP + R * (1 - Math.cos(a))
      const scale = 1 - Math.min(ad, 2) * 0.12
      const opacity = ad > 1.65 ? 0 : 1 - Math.min(ad, 1.65) * 0.45
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${a.toFixed(4)}rad) scale(${scale.toFixed(3)})`
      el.style.opacity = opacity.toFixed(3)
      el.style.zIndex = String(100 - Math.round(ad * 10))
      el.style.pointerEvents = opacity < 0.08 ? 'none' : 'auto'
      el.dataset.active = ad < 0.5 ? 'true' : 'false'
    })
    const deg = (-rot * step * 180) / Math.PI
    ticks.current?.setAttribute('transform', `rotate(${deg.toFixed(3)})`)
    // the halo highlight orbits the ring as the wheel turns
    universeSignals.focusAngle = Math.PI / 2 + (rot / Math.max(n, 1)) * Math.PI * 2
    universeSignals.focusStrength = n ? 1 : 0
  }, [n])

  // measure the wheel for the current width
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const measure = () => {
      const w = el.clientWidth
      const card = cards.current[0]?.offsetWidth ?? Math.min(288, w * 0.72)
      const R = Math.min(Math.max(w * 1.15, 400), 900)
      st.current.w = w
      st.current.R = R
      st.current.step = (card + GAP) / R
      setGeo((g) => (g.w === w && g.R === R ? g : { w, R }))
      layout()
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [layout])

  // new filter result: return to the first project
  useEffect(() => {
    gsap.killTweensOf(st.current)
    st.current.rot = 0
    setActive(0)
    layout()
  }, [items, layout])

  useEffect(() => () => {
    universeSignals.focusStrength = 0
  }, [])

  const settle = useCallback(
    (target: number) => {
      const snapped = Math.round(target)
      setActive(n ? mod(snapped, n) : 0)
      gsap.to(st.current, {
        rot: snapped,
        duration: reduced ? 0 : 0.75,
        ease: EASE.out,
        overwrite: true,
        onUpdate: layout,
      })
    },
    [layout, n, reduced],
  )

  const goTo = useCallback(
    (i: number) => {
      if (!n) return
      let d = i - st.current.rot
      d = mod(d + n / 2, n) - n / 2
      settle(st.current.rot + d)
    },
    [n, settle],
  )

  const onPointerDown = (e: ReactPointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    gsap.killTweensOf(st.current)
    drag.current = { x0: e.clientX, rot0: st.current.rot, moved: false, lastX: e.clientX, lastT: performance.now(), v: 0 }
  }
  const onPointerMove = (e: ReactPointerEvent) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x0
    if (!d.moved && Math.abs(dx) > 6) {
      d.moved = true
      try {
        wrap.current?.setPointerCapture(e.pointerId)
      } catch {
        /* pointer already released (e.g. cancelled touch) — dragging still works */
      }
    }
    if (!d.moved) return
    const { R, step } = st.current
    const now = performance.now()
    const dt = Math.max(1, now - d.lastT)
    d.v = (e.clientX - d.lastX) / dt
    d.lastX = e.clientX
    d.lastT = now
    st.current.rot = d.rot0 - dx / (R * step)
    layout()
  }
  const onPointerUp = () => {
    const d = drag.current
    drag.current = null
    if (!d?.moved) return
    suppressClick.current = true
    requestAnimationFrame(() => (suppressClick.current = false))
    const fling = (-d.v * 220) / (st.current.R * st.current.step)
    settle(st.current.rot + Math.max(-1.5, Math.min(1.5, fling)))
  }

  if (!n) return null
  const current = items[active] ?? items[0]

  return (
    <div className="relative">
      <div
        ref={wrap}
        role="group"
        aria-roledescription="carousel"
        data-cursor="Drag"
        aria-label="Projects wheel — swipe or use the arrow keys to turn"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            e.preventDefault()
            goTo(active + 1)
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault()
            goTo(active - 1)
          }
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="relative h-[322px] cursor-grab touch-pan-y select-none overflow-hidden focus-visible:outline-offset-[-4px] active:cursor-grabbing sm:h-[380px]"
      >
        {/* the wheel: rim, rotating graduations, fixed crest marker */}
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
          <defs>
            <linearGradient id="dial-fade" x1="0" x2="1">
              <stop offset="0" stopColor="#FFB347" stopOpacity="0" />
              <stop offset="0.5" stopColor="#FFB347" stopOpacity="0.9" />
              <stop offset="1" stopColor="#FFB347" stopOpacity="0" />
            </linearGradient>
          </defs>
          <circle
            cx={geo.w / 2}
            cy={TOP + geo.R}
            r={geo.R}
            fill="none"
            stroke="url(#dial-fade)"
            strokeWidth="1.2"
            style={{ filter: 'drop-shadow(0 0 6px rgb(255 179 71 / 0.6))' }}
          />
          <g transform={`translate(${geo.w / 2} ${TOP + geo.R})`}>
            <g ref={ticks}>
              {Array.from({ length: 180 }, (_, k) => {
                const major = k % 5 === 0
                return (
                  <line
                    key={k}
                    x1={0}
                    y1={-geo.R + 4}
                    x2={0}
                    y2={-geo.R + (major ? 16 : 9)}
                    stroke="#F1E9DC"
                    strokeOpacity={major ? 0.35 : 0.16}
                    transform={`rotate(${k * 2})`}
                  />
                )
              })}
            </g>
          </g>
          <path d={`M ${geo.w / 2 - 6} 6 L ${geo.w / 2 + 6} 6 L ${geo.w / 2} 16 Z`} fill="#FFB347" />
        </svg>

        {items.map((p, i) => (
          <button
            key={p.id}
            ref={(el) => {
              cards.current[i] = el
            }}
            type="button"
            data-node-id={p.id}
            onFocus={() => goTo(i)}
            onClick={(e) => {
              if (suppressClick.current) return
              if (i === active) onOpen(p.id, e.currentTarget, universeSignals.focusAngle)
              else goTo(i)
            }}
            aria-label={i === active ? `Open ${p.title} — ${p.category}` : `Turn to ${p.title}`}
            aria-current={i === active ? 'true' : undefined}
            className="group absolute left-0 top-0 w-[min(288px,72vw)] origin-top border border-line-strong bg-ink-2/90 text-left backdrop-blur-md transition-[border-color,box-shadow] duration-500 will-change-transform data-[active=true]:border-gold/80 data-[active=true]:shadow-[0_0_36px_rgb(255_179_71/0.3)]"
          >
            <span className="block aspect-[16/10] overflow-hidden">
              <CoverArt project={p} />
            </span>
            <span className="flex items-start justify-between gap-3 px-3.5 py-3">
              <span className="min-w-0">
                <span className="t-condensed block truncate text-[21px] text-ivory">{p.title}</span>
                <span className="mt-0.5 block truncate text-[11px] text-stone">{p.category}</span>
              </span>
              <span className="t-label pt-1 text-[10px] text-gold">{String(projects.indexOf(p) + 1).padStart(2, '0')}</span>
            </span>
          </button>
        ))}
      </div>

      {/* readout + controls */}
      <div className="gutter mt-2 flex items-center justify-between gap-4">
        <button type="button" onClick={() => goTo(active - 1)} aria-label="Previous project" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line-strong text-ivory/80 active:border-gold">
          <ArrowLeft />
        </button>
        <div className="min-w-0 text-center" aria-live="polite">
          <p className="t-label text-[10px] text-stone">
            <span className="text-gold">{String(active + 1).padStart(2, '0')}</span> / {String(n).padStart(2, '0')}
          </p>
          <p className="mt-1.5 text-[13px] leading-snug text-ivory/80">{current.summary}</p>
          <button
            type="button"
            onClick={(e) => onOpen(current.id, e.currentTarget, universeSignals.focusAngle)}
            className="t-nav mt-3 inline-flex items-center gap-2 border-b border-gold pb-1 text-[12px] text-gold"
          >
            Enter {current.title} <ArrowUpRight width={14} height={14} />
          </button>
        </div>
        <button type="button" onClick={() => goTo(active + 1)} aria-label="Next project" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line-strong text-ivory/80 active:border-gold">
          <ArrowRight />
        </button>
      </div>
    </div>
  )
}
