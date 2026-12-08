import type { RefObject } from 'react'
import { gsap, ScrollTrigger, useGSAP, EASE } from './motion'
import { prefersReducedMotion } from './motion'

/**
 * Scroll-triggered reveals for a section, using one vocabulary everywhere:
 *   [data-reveal="lines"]  — SplitText units rise out of their masks
 *   [data-reveal="up"]     — fade + rise
 *   [data-reveal="line"]   — hairline draws from the left
 *   [data-reveal="clip"]   — image wipes up from the bottom
 * Each element animates once, when its top crosses 85% of the viewport.
 */
export function useReveal(scope: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      const root = scope.current
      if (!root || prefersReducedMotion()) return
      const q = gsap.utils.selector(root)
      const batch = (els: Element[], from: gsap.TweenVars, to: gsap.TweenVars, inner?: string) => {
        els.forEach((el) => {
          const targets = inner ? el.querySelectorAll(inner) : el
          gsap.set(targets, from)
          ScrollTrigger.create({
            trigger: el,
            start: 'top 86%',
            once: true,
            onEnter: () => gsap.to(targets, to),
          })
        })
      }
      batch(q('[data-reveal="lines"]'), { yPercent: 115 }, { yPercent: 0, duration: 1.2, ease: EASE.out, stagger: 0.07 }, '[data-split]')
      batch(q('[data-reveal="up"]'), { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: EASE.out })
      batch(q('[data-reveal="line"]'), { scaleX: 0, transformOrigin: '0 50%' }, { scaleX: 1, duration: 1.4, ease: EASE.inOut })
      batch(q('[data-reveal="stagger"]'), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: EASE.out, stagger: 0.05 }, ':scope > *')
      batch(q('[data-reveal="clip"]'), { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.6, ease: EASE.inOut })
    },
    { scope },
  )
}
