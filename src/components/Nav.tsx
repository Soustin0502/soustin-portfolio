import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { navOrder, sections, site, type SectionId } from '../config/site'
import { appStore } from '../lib/appStore'
import { useStore } from '../lib/store'
import { scrollToId } from '../lib/scroll'
import { gsap, useGSAP, EASE } from '../lib/motion'
import { useReducedMotion } from '../lib/hooks'
import { RollText } from './RollText'

export function go(id: SectionId) {
  return (e: MouseEvent) => {
    e.preventDefault()
    // From the menu, jump while the overlay still covers the page so the
    // portal closes onto the destination.
    const fromMenu = appStore.get().menuOpen
    appStore.set({ menuOpen: false })
    scrollToId(id, { immediate: fromMenu })
    // Move keyboard focus to the destination for screen-reader continuity.
    const el = id === 'top' ? document.getElementById('main') : document.getElementById(id)
    el?.focus({ preventScroll: true })
  }
}

export function Nav() {
  const active = useStore(appStore, (s) => s.activeSection)
  const menuOpen = useStore(appStore, (s) => s.menuOpen)
  const reduced = useReducedMotion()
  const [solid, setSolid] = useState(false)
  const [tucked, setTucked] = useState(false)
  const ref = useRef<HTMLElement>(null)
  const progress = useRef<HTMLSpanElement>(null)

  // Solid backdrop after the hero; tuck away while reading downwards and
  // return on any upward scroll; a gold hairline tracks page progress.
  useEffect(() => {
    let lastY = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      setSolid(y > window.innerHeight * 0.6)
      if (Math.abs(y - lastY) > 8) {
        setTucked(y > lastY && y > window.innerHeight * 0.9)
        lastY = y
      }
      const max = document.documentElement.scrollHeight - window.innerHeight
      if (progress.current) progress.current.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  const hidden = tucked && !menuOpen

  useGSAP(
    () => {
      if (reduced) return
      const tl = gsap.timeline({ delay: 0.25 })
      tl.from('[data-nav-item]', { yPercent: -120, opacity: 0, duration: 1, ease: EASE.out, stagger: 0.06 })
      tl.from('[data-nav-line]', { scaleX: 0, duration: 1.4, ease: EASE.inOut }, 0.1)
    },
    { scope: ref, dependencies: [] },
  )

  return (
    <header
      ref={ref}
      className={`pointer-events-none fixed inset-x-0 top-0 z-50 transition-transform duration-700 ease-[var(--ease-expo)] ${hidden ? '-translate-y-full' : 'translate-y-0'}`}
      data-solid={solid}
      onFocusCapture={() => setTucked(false)}
    >
      <span
        ref={progress}
        aria-hidden="true"
        className="absolute bottom-0 left-0 z-10 h-px w-full origin-left bg-gradient-to-r from-gold/0 via-gold to-glow"
        style={{ transform: 'scaleX(0)' }}
      />
      <div
        aria-hidden="true"
        className={`absolute inset-0 -bottom-6 bg-gradient-to-b from-ink via-ink/80 to-transparent transition-opacity duration-700 ${solid ? 'opacity-100' : 'opacity-0'}`}
      />
      <div className="gutter relative flex h-[var(--nav-h)] items-center gap-6 lg:gap-10">
        <a
          href="#top"
          onClick={go('top')}
          className="t-nav pointer-events-auto overflow-hidden whitespace-nowrap py-2 text-ivory"
        >
          <span data-nav-item className="inline-block">{site.name}</span>
        </a>
        <span data-nav-line className="hairline hidden flex-1 origin-left lg:block" />
        {/* Every section, in page order, numbered like the sections themselves.
            Below 1024px the full-screen menu carries the same index. */}
        <nav aria-label="Primary" className="pointer-events-auto hidden lg:block">
          <ul className="flex gap-7 xl:gap-10">
            {navOrder.map((id) => {
              const meta = sections.find((s) => s.id === id)
              const isActive = active === id
              return (
                <li key={id} className="overflow-hidden">
                  <a
                    href={`#${id}`}
                    onClick={go(id)}
                    aria-current={isActive ? 'location' : undefined}
                    data-nav-item
                    className={`t-nav group relative inline-flex items-baseline gap-1.5 py-2 transition-colors duration-500 ${isActive ? 'text-ivory' : 'text-ivory/70 hover:text-ivory'}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`t-num text-[10px] tracking-normal transition-colors duration-500 ${isActive ? 'text-gold' : 'text-stone/70 group-hover:text-gold'}`}
                    >
                      {meta?.index}
                    </span>
                    <RollText>{meta?.label ?? id}</RollText>
                    <span
                      aria-hidden="true"
                      className={`absolute bottom-1 left-0 h-px bg-gold shadow-[0_0_8px_#FFB347] transition-[width] duration-700 ease-[var(--ease-expo)] ${isActive ? 'w-full' : 'w-0'}`}
                    />
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>
        <button
          type="button"
          data-nav-item
          data-menu-button
          onClick={() => appStore.set({ menuOpen: !menuOpen })}
          aria-expanded={menuOpen}
          aria-controls="site-menu"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          className="group pointer-events-auto ml-auto -mr-2 flex h-11 w-11 flex-col items-end justify-center gap-[6px] p-2 lg:ml-4"
        >
          <span className="block h-px w-8 bg-ivory transition-all duration-500 ease-[var(--ease-expo)] group-hover:w-6" />
          <span className="block h-px w-5 bg-ivory transition-all duration-500 ease-[var(--ease-expo)] group-hover:w-8" />
        </button>
      </div>
    </header>
  )
}
