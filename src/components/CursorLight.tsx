import { useEffect, useRef } from 'react'
import { gsap } from '../lib/motion'
import { useFinePointer, useReducedMotion } from '../lib/hooks'

/**
 * The halo's light, carried by the visitor: a soft warm glow trails the
 * pointer across the whole site, and a ring answers interactive elements —
 * growing over links and buttons, and showing a verb (data-cursor="Open",
 * "Drag"…) where an action deserves naming. The native cursor stays visible.
 * Mouse only; off for touch and reduced motion.
 */
export function CursorLight() {
  const fine = useFinePointer()
  const reduced = useReducedMotion()
  const glow = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const g = glow.current
    const r = ring.current
    if (!fine || reduced || !g || !r) return
    const gx = gsap.quickTo(g, 'x', { duration: 1.1, ease: 'power3.out' })
    const gy = gsap.quickTo(g, 'y', { duration: 1.1, ease: 'power3.out' })
    const rx = gsap.quickTo(r, 'x', { duration: 0.35, ease: 'power3.out' })
    const ry = gsap.quickTo(r, 'y', { duration: 0.35, ease: 'power3.out' })
    let shown = false

    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      gx(e.clientX)
      gy(e.clientY)
      rx(e.clientX)
      ry(e.clientY)
      if (!shown) {
        shown = true
        gsap.to([g, r], { opacity: 1, duration: 0.4, overwrite: 'auto' })
      }
      const target = (e.target as Element | null)?.closest?.('a, button, [data-cursor]')
      const text = target?.getAttribute('data-cursor') ?? ''
      const state = target ? (text ? 'label' : 'hover') : ''
      if (r.dataset.state !== state) r.dataset.state = state
      if (label.current && label.current.textContent !== text) label.current.textContent = text
    }
    const leave = () => {
      shown = false
      gsap.to([g, r], { opacity: 0, duration: 0.3, overwrite: 'auto' })
    }
    const down = () => r.classList.add('is-down')
    const up = () => r.classList.remove('is-down')

    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [fine, reduced])

  if (!fine || reduced) return null
  return (
    <>
      <div
        ref={glow}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[95] h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0 mix-blend-screen [background:radial-gradient(circle,rgb(255_165_70/0.09),rgb(255_165_70/0.03)_35%,transparent_62%)]"
      />
      <div ref={ring} aria-hidden="true" className="cursor-ring pointer-events-none fixed left-0 top-0 z-[96] opacity-0">
        <span ref={label} />
      </div>
    </>
  )
}
