/**
 * Scroll system — Lenis smooth scrolling driven by GSAP's ticker so that
 * ScrollTrigger and Lenis share a single clock. Falls back to native
 * scrolling when the visitor prefers reduced motion.
 */
import Lenis from 'lenis'
import { gsap, ScrollTrigger } from './motion'

let lenis: Lenis | null = null
let lockCount = 0

export function initScroll(reduced: boolean) {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
  if (reduced) return () => {}

  lenis = new Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    wheelMultiplier: 0.9,
    touchMultiplier: 1.4,
  })
  lenis.on('scroll', ScrollTrigger.update)
  const tick = (time: number) => lenis?.raf(time * 1000)
  gsap.ticker.add(tick)
  gsap.ticker.lagSmoothing(0)

  return () => {
    gsap.ticker.remove(tick)
    lenis?.destroy()
    lenis = null
  }
}

export function scrollToId(id: string, opts: { immediate?: boolean } = {}) {
  const target = id === 'top' ? 0 : document.getElementById(id)
  if (target === null) return
  if (lenis) {
    lenis.scrollTo(target, {
      duration: opts.immediate ? 0 : 1.6,
      immediate: opts.immediate,
      force: true,
      easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    })
  } else {
    const top = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top, behavior: opts.immediate ? 'auto' : 'smooth' })
  }
  const hash = id === 'top' ? ' ' : `#${id}`
  history.replaceState(null, '', hash.trim() || window.location.pathname)
}

/** Ref-counted scroll lock for overlays (menu, project panel). */
export function lockScroll(locked: boolean) {
  lockCount = Math.max(0, lockCount + (locked ? 1 : -1))
  const isLocked = lockCount > 0
  if (lenis) {
    if (isLocked) lenis.stop()
    else lenis.start()
  }
  document.documentElement.style.overflow = isLocked ? 'hidden' : ''
}
