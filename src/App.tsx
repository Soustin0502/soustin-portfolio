import { useEffect } from 'react'
import { sections, type SectionId } from './config/site'
import { Nav } from './components/Nav'
import { MenuOverlay } from './components/MenuOverlay'
import { SectionRail } from './components/SectionRail'
import { CursorLight } from './components/CursorLight'
import { VelocityBand } from './components/VelocityBand'
import { Hero } from './sections/hero/Hero'
import { About } from './sections/About'
import { Work } from './sections/work/Work'
import { Capabilities } from './sections/Capabilities'
import { Journey } from './sections/Journey'
import { Contact } from './sections/Contact'
import { appStore } from './lib/appStore'
import { initScroll, scrollToId } from './lib/scroll'
import { startPointer } from './lib/pointer'
import { ScrollTrigger } from './lib/motion'
import { useReducedMotion } from './lib/hooks'
import { isPreview } from './content'

/** Highlights the nav item for whichever section crosses the viewport centre. */
function useActiveSection() {
  useEffect(() => {
    const els = sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => Boolean(el))
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) appStore.set({ activeSection: e.target.id as SectionId })
        }
      },
      { rootMargin: '-48% 0px -48% 0px' },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
}

export function App() {
  const reduced = useReducedMotion()

  useEffect(() => {
    startPointer()
    const destroy = initScroll(reduced)
    // Honour a deep link once layout (fonts, pinned sections) has settled.
    const hash = window.location.hash.slice(1)
    const t = window.setTimeout(() => {
      ScrollTrigger.refresh()
      if (hash && document.getElementById(hash)) scrollToId(hash, { immediate: true })
      else window.scrollTo(0, 0)
    }, 350)
    return () => {
      window.clearTimeout(t)
      destroy()
    }
  }, [reduced])

  useEffect(() => {
    document.fonts?.ready.then(() => ScrollTrigger.refresh())
  }, [])

  useActiveSection()

  return (
    <div className="grain">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Nav />
      <SectionRail />
      <MenuOverlay />
      <CursorLight />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <Hero />
        <About />
        <VelocityBand />
        <Work />
        <Capabilities />
        <Journey />
        <Contact />
      </main>
      {isPreview ? (
        <p className="pointer-events-none fixed bottom-3 left-3 z-[90] rounded-full border border-gold/60 bg-ink/85 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-gold backdrop-blur">
          Admin preview
        </p>
      ) : null}
    </div>
  )
}
