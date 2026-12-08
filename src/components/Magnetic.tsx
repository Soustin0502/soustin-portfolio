import { useRef, type ReactNode } from 'react'
import { gsap, useGSAP } from '../lib/motion'
import { useFinePointer, useReducedMotion } from '../lib/hooks'

interface MagneticProps {
  children: ReactNode
  /** Max travel in px. */
  strength?: number
  className?: string
}

/**
 * Wraps an interactive element and lets it lean toward the cursor.
 * Feedback only — the hit area itself does not move away from the pointer.
 */
export function Magnetic({ children, strength = 14, className = '' }: MagneticProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const fine = useFinePointer()
  const reduced = useReducedMotion()

  useGSAP(
    () => {
      const el = ref.current
      if (!el || !fine || reduced) return
      const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' })
      const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' })
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect()
        const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2)
        const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2)
        xTo(gsap.utils.clamp(-1, 1, dx) * strength)
        yTo(gsap.utils.clamp(-1, 1, dy) * strength * 0.6)
      }
      const leave = () => {
        xTo(0)
        yTo(0)
      }
      el.addEventListener('pointermove', move)
      el.addEventListener('pointerleave', leave)
      return () => {
        el.removeEventListener('pointermove', move)
        el.removeEventListener('pointerleave', leave)
      }
    },
    { dependencies: [fine, reduced, strength] },
  )

  return (
    <span ref={ref} className={`inline-block ${className}`}>
      {children}
    </span>
  )
}
