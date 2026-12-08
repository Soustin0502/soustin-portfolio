import { useEffect, useRef } from 'react'
import { gsap, damp } from '../lib/motion'
import { useInView, useReducedMotion } from '../lib/hooks'
import { content } from '../content'

const WORDS = content.band.length ? content.band : content.site.descriptor

/**
 * A band of oversized type between chapters. It drifts on its own and
 * answers the reader: scrolling faster speeds it up, scrolling back reverses
 * it, and quick scrolls lean the letters into the motion. Decorative only.
 */
export function VelocityBand() {
  const root = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const inView = useInView(root, { rootMargin: '10% 0px' })

  useEffect(() => {
    const el = track.current
    if (!el || reduced || !inView) return
    let x = 0
    let last = window.scrollY
    let vel = 0
    let dir = 1
    const tick = (_t: number, deltaMs: number) => {
      const dt = Math.min(deltaMs / 1000, 0.05)
      const y = window.scrollY
      vel = damp(vel, y - last, 8, dt)
      last = y
      if (vel > 0.5) dir = 1
      else if (vel < -0.5) dir = -1
      const speed = 40 + Math.min(Math.abs(vel), 60) * 22 // px per second
      x -= speed * dir * dt
      const half = el.scrollWidth / 2
      if (x <= -half) x += half
      if (x > 0) x -= half
      const skew = gsap.utils.clamp(-9, 9, -vel * 0.35)
      el.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0) skewX(${skew.toFixed(2)}deg)`
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [reduced, inView])

  const run = (
    <span className="flex shrink-0 items-center">
      {WORDS.map((w, i) => (
        <span key={w} className="flex items-center">
          <span
            className={`t-display px-[0.35em] text-[clamp(52px,7.4vw,128px)] leading-none ${
              i % 2 ? 'text-transparent [-webkit-text-stroke:1px_rgb(241_233_220/0.55)]' : 'text-ivory'
            }`}
            style={{ transform: 'skewX(-7deg)' }}
          >
            {w}
          </span>
          <span className="text-[clamp(22px,2.6vw,40px)] text-gold [text-shadow:0_0_24px_rgb(255_179_71/0.7)]">✦</span>
        </span>
      ))}
    </span>
  )

  return (
    <div ref={root} aria-hidden="true" className="relative overflow-hidden border-y border-line bg-ink py-[clamp(18px,2.4vw,34px)]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[12vw] bg-gradient-to-r from-ink to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 z-10 w-[12vw] bg-gradient-to-l from-ink to-transparent" />
      <div ref={track} className="flex w-max will-change-transform">
        {run}
        {run}
      </div>
    </div>
  )
}
