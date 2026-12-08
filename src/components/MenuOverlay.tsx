import { useEffect, useRef, useState } from 'react'
import { sections, site } from '../config/site'
import { appStore } from '../lib/appStore'
import { useStore } from '../lib/store'
import { lockScroll } from '../lib/scroll'
import { gsap, EASE } from '../lib/motion'
import { useReducedMotion } from '../lib/hooks'
import { useFocusTrap } from '../lib/useFocusTrap'
import { go } from './Nav'
import { ArrowUpRight, Close } from './Icons'
import { Placeholder } from './Placeholder'

/** Full-screen index. Opens as a circular portal from the menu button. */
export function MenuOverlay() {
  const open = useStore(appStore, (s) => s.menuOpen)
  const active = useStore(appStore, (s) => s.activeSection)
  const reduced = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)
  const locked = useRef(false)

  const close = () => appStore.set({ menuOpen: false })
  const setLocked = (v: boolean) => {
    if (locked.current === v) return
    locked.current = v
    lockScroll(v)
  }

  useEffect(() => {
    if (open) setMounted(true)
  }, [open])

  useEffect(() => {
    const el = ref.current
    if (!el || !mounted) return
    const btn = document.querySelector('[data-menu-button]')?.getBoundingClientRect()
    const cx = btn ? btn.left + btn.width / 2 : window.innerWidth - 40
    const cy = btn ? btn.top + btn.height / 2 : 40
    const radius = Math.hypot(Math.max(cx, window.innerWidth - cx), Math.max(cy, window.innerHeight - cy))

    if (open) {
      setLocked(true)
      const tl = gsap.timeline()
      if (reduced) {
        tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.25 })
      } else {
        tl.fromTo(
          el,
          { clipPath: `circle(0px at ${cx}px ${cy}px)` },
          { clipPath: `circle(${radius}px at ${cx}px ${cy}px)`, duration: 1.0, ease: EASE.inOut },
        )
        tl.from(el.querySelectorAll('[data-menu-link]'), { yPercent: 110, duration: 0.9, ease: EASE.out, stagger: 0.05 }, 0.35)
        tl.from(el.querySelectorAll('[data-menu-fade]'), { opacity: 0, y: 12, duration: 0.8, ease: EASE.out, stagger: 0.05 }, 0.6)
      }
      return () => {
        tl.kill()
      }
    }

    const tl = gsap.timeline({
      onComplete: () => {
        setMounted(false)
        setLocked(false)
      },
    })
    if (reduced) tl.to(el, { opacity: 0, duration: 0.2 })
    else tl.to(el, { clipPath: `circle(0px at ${cx}px ${cy}px)`, duration: 0.8, ease: EASE.inOut })
    return () => {
      tl.kill()
    }
  }, [open, mounted, reduced])

  useFocusTrap(ref, open && mounted, close, () => document.querySelector<HTMLElement>('[data-menu-button]'))

  if (!mounted) return null

  return (
    <div
      ref={ref}
      id="site-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Site index"
      className="fixed inset-0 z-[80] flex flex-col bg-ink-2"
      data-lenis-prevent
    >
      {/* halo motif */}
      <div aria-hidden="true" className="pointer-events-none absolute -right-[20vmin] top-1/2 h-[110vmin] w-[110vmin] -translate-y-1/2 rounded-full border border-gold/25 shadow-[0_0_120px_rgba(255,179,71,0.12),inset_0_0_120px_rgba(255,179,71,0.06)]" />
      <div className="gutter flex h-[var(--nav-h)] items-center justify-between">
        <span className="t-nav text-ivory">{site.name}</span>
        <button
          type="button"
          onClick={close}
          className="t-nav flex items-center gap-3 py-2 text-ivory/80 hover:text-ivory"
          data-autofocus
        >
          Close <Close />
        </button>
      </div>

      <nav aria-label="Site index" className="gutter relative flex flex-1 flex-col justify-center">
        <ol className="space-y-1 md:space-y-0">
          {sections.map((s) => (
            <li key={s.id} className="overflow-hidden">
              <a
                href={s.id === 'top' ? '#top' : `#${s.id}`}
                onClick={go(s.id)}
                data-menu-link
                aria-current={active === s.id ? 'location' : undefined}
                className="group flex items-baseline gap-5 md:gap-8"
              >
                <span className="t-label w-8 text-gold">{s.index}</span>
                <span
                  className={`t-display text-[clamp(44px,8.2vw,124px)] transition-[color,transform] duration-500 ease-[var(--ease-expo)] group-hover:translate-x-3 group-hover:text-ivory ${active === s.id ? 'text-ivory' : 'text-ivory/45'}`}
                  style={{ transform: 'skewX(-7deg)' }}
                >
                  {s.label}
                </span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="gutter relative flex flex-wrap items-end justify-between gap-6 pb-8 text-stone">
        <ul className="flex flex-wrap gap-x-8 gap-y-3" data-menu-fade>
          {site.socials.map((s) =>
            s.url ? (
              <li key={s.id}>
                <a href={s.url} target="_blank" rel="noreferrer" className="t-nav inline-flex items-center gap-2 text-ivory/80 hover:text-gold">
                  {s.label} <ArrowUpRight width={14} height={14} />
                </a>
              </li>
            ) : (
              <li key={s.id}>
                <Placeholder label={`${s.label} URL`} where="Admin → Contact" />
              </li>
            ),
          )}
        </ul>
        <p className="t-label" data-menu-fade>
          {site.descriptor.join(' / ')}
        </p>
      </div>
    </div>
  )
}
