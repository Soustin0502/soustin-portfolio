import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { projects } from '../../data/projects'
import { content } from '../../content'
import { useStore } from '../../lib/store'
import { gsap, EASE } from '../../lib/motion'
import { useHasEntered, useInView, useMediaQuery, useReducedMotion } from '../../lib/hooks'
import { qualitySettings } from '../../lib/quality'
import { SectionLabel } from '../../components/SectionLabel'
import { Filters } from './Filters'
import { OrbitNodes } from './OrbitNodes'
import { OrbitDial } from './OrbitDial'
import { ProjectPanel, openProject } from './ProjectPanel'
import { universe, universeSignals, viewMode, visibleProjects } from './universe'

const UniverseScene = lazy(() => import('./UniverseScene'))

/**
 * Caption under the heading. Idle, it invites exploration; while a project
 * card is hovered or focused it becomes that project's preview text — the
 * same place for every card, so nothing floats over the artwork. Fixed
 * height keeps the layout (and the orbit's no-go zone) steady.
 */
function OrbitCaption() {
  const hovered = useStore(universe, (s) => s.hovered)
  const project = projects.find((p) => p.id === hovered)
  return (
    <div data-w-reveal className="mt-4 h-[92px] max-w-[320px]">
      {project ? (
        <div key={project.id} className="cap-evidence">
          <p className="t-label text-[10px] text-gold">
            {String(projects.indexOf(project) + 1).padStart(2, '0')} · {project.title}
          </p>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-ivory/85">{project.summary}</p>
          {project.tech.length ? (
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-gold/75">
              {project.tech.slice(0, 3).map((t) => t.label).join(' · ')}
            </p>
          ) : null}
        </div>
      ) : (
        <p key="idle" className="cap-evidence text-[13.5px] leading-relaxed text-stone">
          {content.work.caption}
        </p>
      )}
    </div>
  )
}

export function Work() {
  const root = useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  // below 1024px the orbit becomes a swipeable wheel beneath the figure
  const compact = useMediaQuery('(max-width: 1023px)')
  // read by the scene's camera framing during this same render pass
  viewMode.compact = compact
  const near = useHasEntered(root, '80% 0px')
  const inView = useInView(root, { rootMargin: '5% 0px' })
  const [entered, setEntered] = useState(false)
  const [covered, setCovered] = useState(false)
  const selected = useStore(universe, (s) => s.selected)
  const quality = useMemo(() => qualitySettings(), [])
  const discipline = useStore(universe, (s) => s.discipline)
  const tech = useStore(universe, (s) => s.tech)
  const visibleIds = useMemo(() => visibleProjects(discipline, tech).map((p) => p.id), [discipline, tech])

  // Assemble the universe the first time ~35% of the section is visible.
  // IntersectionObserver also fires when the page loads already scrolled here.
  useEffect(() => {
    const el = root.current
    if (!el || entered) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        io.disconnect()
        setEntered(true)
        gsap.to(universeSignals, { intro: 1, duration: reduced ? 0.01 : 3.2, ease: 'power2.out' })
        if (!reduced) {
          gsap.from(el.querySelectorAll('[data-w-reveal]'), {
            y: 30,
            opacity: 0,
            duration: 1.2,
            ease: EASE.out,
            stagger: 0.08,
            delay: 0.2,
            clearProps: 'transform,opacity',
          })
        }
      },
      { threshold: compact ? 0.15 : 0.35 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [entered, reduced, compact])

  const reset = () => universe.set({ discipline: 'all', tech: 'all' })
  const empty = visibleIds.length === 0

  const emptyState = empty ? (
    <div className="pointer-events-auto absolute left-1/2 top-1/2 z-20 w-[min(360px,80vw)] -translate-x-1/2 -translate-y-1/2 border border-line-strong bg-ink-2/85 p-6 text-center backdrop-blur" role="status">
      <p className="t-condensed text-[22px] text-ivory">{content.labels.workEmptyTitle}</p>
      <p className="mt-2 text-[13px] leading-relaxed text-stone">{content.labels.workEmptyBody}</p>
      <button type="button" onClick={reset} className="t-nav mt-5 border-b border-gold pb-1 text-gold">
        {content.labels.workEmptyReset}
      </button>
    </div>
  ) : null

  const count = (
    <p className="t-label text-stone" aria-live="polite">
      <span className="t-num text-[13px] text-ivory">{String(visibleIds.length).padStart(2, '0')}</span> /{' '}
      {String(projects.length).padStart(2, '0')} {content.labels.workCount}
    </p>
  )

  return (
    <section
      id="work"
      ref={root}
      aria-labelledby="work-title"
      tabIndex={-1}
      className={`relative overflow-hidden bg-ink focus:outline-none ${compact ? 'flex flex-col pb-16' : 'h-[100svh] min-h-[720px]'}`}
    >
      <div className={compact ? 'relative -mt-6 h-[64svh] min-h-[440px] md:h-[70svh]' : 'absolute inset-0'}>
        {near ? (
          <Suspense fallback={null}>
            {/* paused only while a project panel actually covers it */}
            <UniverseScene active={inView && !(covered && selected !== null)} quality={quality} />
          </Suspense>
        ) : null}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-ink to-transparent" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink to-transparent" />
        {!compact ? (
          <OrbitNodes visibleIds={visibleIds} reduced={reduced} active={inView} entered={entered} onOpen={openProject} />
        ) : null}
        {emptyState}
      </div>

      {/* Header */}
      <header
        className={`gutter z-20 pt-[calc(var(--nav-h)+20px)] ${compact ? 'relative order-first' : 'pointer-events-none absolute inset-x-0 top-0'}`}
      >
        <div data-orbit-avoid className="pointer-events-auto relative max-w-[420px]">
          {/* soft dark backing keeps the heading and caption legible over the artwork */}
          <span aria-hidden="true" className="pointer-events-none absolute -inset-x-10 -inset-y-6 -z-10 rounded-[50%] bg-ink/60 blur-2xl" />
          <SectionLabel id="work" className="mb-5 max-w-[280px]" />
          <h2 id="work-title" data-w-reveal className="t-display slant-lines text-[clamp(44px,5vw,84px)] text-ivory">
            {content.work.title.map((t, i, all) => (
              <span key={i} className={i === all.length - 1 && i > 0 ? 'text-gold' : undefined}>
                {t}
              </span>
            ))}
          </h2>
          {compact ? (
            <p data-w-reveal className="mt-4 max-w-[300px] text-[13.5px] leading-relaxed text-stone">
              {content.work.captionTouch}
            </p>
          ) : (
            <OrbitCaption />
          )}
        </div>
      </header>

      {compact ? (
        <div className="relative z-20 -mt-24 space-y-8">
          <OrbitDial visibleIds={visibleIds} onOpen={openProject} />
          <div className="gutter space-y-5">
            <Filters layout="scroll" />
            {count}
          </div>
        </div>
      ) : (
        <>
          <div data-w-reveal data-orbit-avoid className="gutter absolute bottom-8 left-0 z-20">
            <Filters />
          </div>
          <div data-w-reveal data-orbit-avoid className="gutter absolute bottom-8 right-0 z-20 text-right">
            {count}
            <p className="mt-2 text-[12px] text-stone/80">{content.labels.workHint}</p>
          </div>
        </>
      )}

      <ProjectPanel onCovered={setCovered} />
    </section>
  )
}
