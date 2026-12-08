import { useEffect, type RefObject } from 'react'
import { gsap, ScrollTrigger, useGSAP, EASE, damp } from '../../lib/motion'
import { pointer } from '../../lib/pointer'
import { appStore } from '../../lib/appStore'
import { FACE, heroSignals } from './heroSignals'

/**
 * Keeps heroSignals.halo locked to the face inside the rendered portrait.
 * The radius ratio comes from the `--halo-k` CSS variable — the same value
 * that sizes the circular mask containing the portrait — so ring and mask
 * can never drift apart.
 */
export function useHaloGeometry(portrait: RefObject<HTMLDivElement | null>, mobile: boolean) {
  useEffect(() => {
    const el = portrait.current
    if (!el) return
    const measure = () => {
      // offset* = layout box, unaffected by parallax transforms
      const w = el.offsetWidth
      const h = el.offsetHeight
      const k = parseFloat(getComputedStyle(el).getPropertyValue('--halo-k')) || 0.335
      const x = el.offsetLeft + w * FACE.x
      const y = el.offsetTop + h * FACE.y
      const r = h * k
      heroSignals.halo.x = x
      heroSignals.halo.y = y
      heroSignals.halo.r = r
      const arc = el.parentElement?.querySelector<HTMLElement>('[data-front-arc]')
      if (arc) {
        arc.style.setProperty('--arc-d', `${(2 * r).toFixed(1)}px`)
        arc.style.left = `${(x - r).toFixed(1)}px`
        arc.style.top = `${(y - r).toFixed(1)}px`
      }
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    if (el.parentElement) ro.observe(el.parentElement)
    return () => ro.disconnect()
  }, [portrait, mobile])
}

interface MotionOptions {
  root: RefObject<HTMLElement | null>
  reduced: boolean
  parallax: boolean
  active: boolean
}

/**
 * Entrance choreography + continuous depth.
 * Entrance (~2.2s, content legible from ~0.4s):
 *   descriptor → SOUSTIN → portrait → ROY → halo draw-in → statement → details/CTA
 * Continuous: pointer parallax by depth, key light following the pointer,
 * scroll-out parallax that separates the layers.
 */
export function useHeroMotion({ root, reduced, parallax, active }: MotionOptions) {
  useGSAP(
    () => {
      const el = root.current
      if (!el) return
      const q = gsap.utils.selector(el)

      if (reduced) {
        heroSignals.reveal = 1
        heroSignals.glow = 1
        appStore.set({ introDone: true })
        return
      }

      gsap.set(q('[data-split]'), { yPercent: 115 })
      gsap.set(q('[data-portrait-inner]'), { opacity: 0, scale: 1.06, yPercent: 3, transformOrigin: '50% 100%' })
      gsap.set(q('[data-fade]'), { opacity: 0, y: 16 })
      gsap.set(q('[data-rim]'), { opacity: 0 })
      gsap.set(q('[data-cta-border]'), { clipPath: 'inset(0 100% 0 0)' })
      heroSignals.reveal = 0
      heroSignals.glow = 0

      const tl = gsap.timeline({ paused: true, onComplete: () => appStore.set({ introDone: true }) })
      tl.to(q('[data-desc] [data-split]'), { yPercent: 0, duration: 1.1, ease: EASE.out, stagger: 0.08 }, 0.1)
        .to(q('[data-name-1] [data-split]'), { yPercent: 0, duration: 1.25, ease: EASE.out, stagger: 0.045 }, 0.2)
        .to(q('[data-portrait-inner]'), { opacity: 1, scale: 1, yPercent: 0, duration: 2.0, ease: EASE.out }, 0.25)
        .to(heroSignals, { glow: 1, duration: 2.2, ease: 'power2.out' }, 0.35)
        .to(heroSignals, { reveal: 1, duration: 2.1, ease: 'power2.inOut' }, 0.4)
        .to(q('[data-name-2] [data-split]'), { yPercent: 0, duration: 1.25, ease: EASE.out, stagger: 0.06 }, 0.48)
        .to(q('[data-rim]'), { opacity: 1, duration: 1.6, ease: 'power2.out' }, 1.0)
        .to(q('[data-statement] [data-split]'), { yPercent: 0, duration: 1.1, ease: EASE.out, stagger: 0.07 }, 0.75)
        .to(q('[data-fade]'), { opacity: 1, y: 0, duration: 1.1, ease: EASE.out, stagger: 0.07 }, 1.05)
        .to(q('[data-cta-border]'), { clipPath: 'inset(0 0% 0 0)', duration: 1.2, ease: EASE.inOut }, 1.2)

      // Start once fonts and the portrait are ready (bounded so it never stalls).
      const img = el.querySelector<HTMLImageElement>('[data-portrait] img')
      const ready = Promise.all([document.fonts?.ready, img?.decode?.().catch(() => undefined)])
      const timeout = new Promise((r) => setTimeout(r, 1200))
      let cancelled = false
      Promise.race([ready, timeout]).then(() => {
        if (!cancelled) tl.play()
      })
      return () => {
        cancelled = true
      }
    },
    { scope: root, dependencies: [reduced] },
  )

  // Continuous depth: pointer parallax + scroll-out separation in one loop.
  useEffect(() => {
    const el = root.current
    if (!el || reduced || !active) return

    const layers = Array.from(el.querySelectorAll<HTMLElement>('[data-depth]')).map((node) => ({
      node,
      depth: parseFloat(node.dataset.depth || '0'),
      scroll: parseFloat(node.dataset.scroll || '0'),
      fade: parseFloat(node.dataset.fadeOut || '0'),
    }))
    const key = el.querySelector<HTMLElement>('[data-keylight]')
    const scene = el.querySelector<HTMLElement>('[data-scene]')
    const inner = el.querySelector<HTMLElement>('[data-portrait-depth]')
    const arc = el.querySelector<HTMLElement>('[data-front-arc]')
    let progress = 0
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom top',
      onUpdate: (self) => (progress = self.progress),
    })
    progress = st.progress

    const s = { x: 0, y: 0 }
    const tick = (_t: number, deltaMs: number) => {
      const dt = Math.min(deltaMs / 1000, 0.05)
      const tx = parallax ? pointer.x : 0
      const ty = parallax ? -pointer.y : 0
      s.x = damp(s.x, tx, 3, dt)
      s.y = damp(s.y, ty, 3, dt)
      const h = el.clientHeight
      for (const l of layers) {
        const x = -s.x * l.depth
        const y = -s.y * l.depth * 0.6 + progress * l.scroll * h
        l.node.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`
        if (l.fade) l.node.style.opacity = String(Math.max(0, 1 - progress * l.fade))
        // the halo travels with the portrait so the contained figure stays inside it
        if (l.node.hasAttribute('data-portrait')) {
          heroSignals.offset.x = x
          heroSignals.offset.y = y
        }
      }
      heroSignals.exit = progress
      // depth inside the halo: the photo drifts further than its circular window
      if (inner) {
        const ix = -s.x * 14
        const iy = -s.y * 8 + progress * 0.05 * h
        inner.style.transform = `translate3d(${ix.toFixed(2)}px, ${iy.toFixed(2)}px, 0)`
      }
      if (arc) {
        arc.style.transform = `translate3d(${heroSignals.offset.x.toFixed(2)}px, ${heroSignals.offset.y.toFixed(2)}px, 0)`
        arc.style.opacity = String(Math.min(1, Math.max(0, (heroSignals.reveal - 0.8) / 0.2)) * heroSignals.glow)
      }
      if (key) {
        key.style.setProperty('--lx', `${62 + s.x * 22}%`)
        key.style.setProperty('--ly', `${24 + s.y * 14}%`)
      }
      if (scene) scene.style.opacity = String(1 - progress * 0.55)
    }
    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
      st.kill()
    }
  }, [root, reduced, parallax, active])
}
