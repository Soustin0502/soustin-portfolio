/**
 * Expanded project — opens as a circular portal from the selected node while
 * the camera travels into the orbit, then reads like an editorial spread.
 */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { projects, type Project } from '../../data/projects'
import { useStore } from '../../lib/store'
import { gsap, EASE } from '../../lib/motion'
import { lockScroll } from '../../lib/scroll'
import { useReducedMotion } from '../../lib/hooks'
import { useFocusTrap } from '../../lib/useFocusTrap'
import { Placeholder } from '../../components/Placeholder'
import { ArrowLeft, ArrowRight, ArrowUpRight, Close } from '../../components/Icons'
import { CoverArt } from './CoverArt'
import { content } from '../../content'
import { asset } from '../../lib/asset'
import { universe, universeSignals } from './universe'

const T = content.labels

/** The element that opened the panel — focus and the closing portal return to it. */
let opener: HTMLElement | null = null

function inViewport(r: DOMRect) {
  return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth
}

/** Where the portal should collapse to: the current node for this project if
 *  it is on screen (after prev/next), otherwise the original opener. */
function returnTarget(id: string) {
  const node = document.querySelector<HTMLElement>(`[data-node-id="${id}"]`)
  const candidates = [opener?.dataset.nodeId === id || !node ? opener : node, opener]
  for (const el of candidates) {
    if (!el || !el.isConnected || el.style.visibility === 'hidden') continue
    const r = el.getBoundingClientRect()
    if (inViewport(r)) return { el, x: r.left + r.width / 2, y: r.top + r.height / 2 }
  }
  return { el: opener, ...universe.get().origin }
}

export function openProject(id: string, el: HTMLElement, angle: number) {
  opener = el
  const r = el.getBoundingClientRect()
  universe.set({ selected: id, hovered: null, origin: { x: r.left + r.width / 2, y: r.top + r.height / 2 } })
  universeSignals.enterAngle = angle
  universeSignals.focusAngle = angle
  universeSignals.focusStrength = 1
  // 'auto' only replaces other `enter` tweens — never the scene's intro
  gsap.to(universeSignals, { enter: 1, duration: 1.4, ease: EASE.inOut, overwrite: 'auto' })
}

export function ProjectPanel({ onCovered }: { onCovered: (covered: boolean) => void }) {
  const selected = useStore(universe, (s) => s.selected)
  const reduced = useReducedMotion()
  const [shown, setShown] = useState<string | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const closing = useRef(false)
  const openTl = useRef<gsap.core.Timeline | null>(null)

  useEffect(() => {
    if (selected && !shown) setShown(selected)
  }, [selected, shown])

  // open
  useLayoutEffect(() => {
    const el = root.current
    if (!el || !shown) return
    lockScroll(true)
    const { x, y } = universe.get().origin
    const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    // only report "covered" if the panel is still open when the reveal ends
    const tl = gsap.timeline({ onComplete: () => !closing.current && onCovered(true) })
    openTl.current = tl
    if (reduced) {
      tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.3 })
    } else {
      tl.fromTo(
        el,
        { clipPath: `circle(0px at ${x}px ${y}px)` },
        { clipPath: `circle(${R}px at ${x}px ${y}px)`, duration: 1.15, ease: EASE.inOut },
        0.15,
      )
      tl.from(el.querySelectorAll('[data-p-reveal]'), { y: 40, opacity: 0, duration: 1.1, ease: EASE.out, stagger: 0.06 }, 0.7)
      tl.from(el.querySelector('[data-p-title]'), { yPercent: 100, duration: 1.2, ease: EASE.out }, 0.65)
    }
    return () => {
      tl.kill()
    }
    // only when a panel session starts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown === null])

  const close = () => {
    const el = root.current
    if (!el || !shown || closing.current) return
    closing.current = true
    // a close during the reveal must cancel it, or its completion would pause
    // the scene after the panel has already gone
    openTl.current?.kill()
    openTl.current = null
    onCovered(false)
    const { el: back, x, y } = returnTarget(shown)
    gsap.to(universeSignals, { enter: 0, duration: 1.3, ease: EASE.inOut, delay: reduced ? 0 : 0.25, overwrite: 'auto' })
    // safety net: if the arrival animation was ever interrupted, finish it
    if (universeSignals.intro > 0 && universeSignals.intro < 1) gsap.to(universeSignals, { intro: 1, duration: 1.2, ease: 'power2.out', overwrite: 'auto' })
    const done = () => {
      closing.current = false
      lockScroll(false)
      universeSignals.focusStrength = 0
      setShown(null)
      universe.set({ selected: null })
      requestAnimationFrame(() => back?.focus({ preventScroll: true }))
    }
    if (reduced) gsap.to(el, { opacity: 0, duration: 0.25, onComplete: done })
    else gsap.to(el, { clipPath: `circle(0px at ${x}px ${y}px)`, duration: 0.95, ease: EASE.inOut, onComplete: done })
  }

  const step = (dir: 1 | -1) => {
    if (!shown) return
    const i = projects.findIndex((p) => p.id === shown)
    const next = projects[(i + dir + projects.length) % projects.length]
    const el = body.current
    const swap = () => {
      setShown(next.id)
      universe.set({ selected: next.id })
      root.current?.scrollTo({ top: 0 })
    }
    if (!el || reduced) return swap()
    gsap.to(el, {
      opacity: 0,
      x: -30 * dir,
      duration: 0.35,
      ease: 'power2.in',
      onComplete: () => {
        swap()
        gsap.fromTo(el, { opacity: 0, x: 30 * dir }, { opacity: 1, x: 0, duration: 0.7, ease: EASE.out })
      },
    })
  }

  useFocusTrap(root, Boolean(shown), close)

  // ← / → step through projects while the spread is open
  const stepRef = useRef(step)
  stepRef.current = step
  useEffect(() => {
    if (!shown) return
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'ArrowRight') stepRef.current(1)
      else if (e.key === 'ArrowLeft') stepRef.current(-1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [shown])

  // reading progress across the header
  const progress = useRef<HTMLSpanElement>(null)
  const onScroll = () => {
    const el = root.current
    if (!el || !progress.current) return
    const max = el.scrollHeight - el.clientHeight
    progress.current.style.transform = `scaleX(${max > 0 ? el.scrollTop / max : 0})`
  }

  if (!shown) return null
  const project = projects.find((p) => p.id === shown)!
  const index = projects.indexOf(project)

  return createPortal(
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-title"
      className="fixed inset-0 z-[90] overflow-y-auto overscroll-contain bg-ink-2"
      data-lenis-prevent
      onScroll={onScroll}
    >
      <div aria-hidden="true" className="pointer-events-none fixed -right-[25vmax] -top-[25vmax] h-[70vmax] w-[70vmax] rounded-full border border-gold/15 shadow-[0_0_160px_rgb(255_179_71/0.08)]" />
      <header className="gutter sticky top-0 z-10 flex h-[72px] items-center justify-between bg-gradient-to-b from-ink-2 via-ink-2/90 to-transparent">
        <span
          ref={progress}
          aria-hidden="true"
          className="absolute bottom-3 left-0 h-px w-full origin-left bg-gradient-to-r from-gold/0 via-gold to-glow"
          style={{ transform: 'scaleX(0)' }}
        />
        <p className="t-label text-stone">
          <span className="text-gold">{String(index + 1).padStart(2, '0')}</span> / {String(projects.length).padStart(2, '0')}
          <span className="ml-3 hidden sm:inline">— Selected work</span>
        </p>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => step(-1)} className="flex h-11 w-11 items-center justify-center text-ivory/70 hover:text-gold" aria-label="Previous project">
            <ArrowLeft />
          </button>
          <button type="button" onClick={() => step(1)} className="flex h-11 w-11 items-center justify-center text-ivory/70 hover:text-gold" aria-label="Next project">
            <ArrowRight />
          </button>
          <button
            type="button"
            onClick={close}
            data-autofocus
            className="t-nav ml-3 flex items-center gap-3 border border-line-strong px-4 py-2.5 text-ivory transition-colors hover:border-gold hover:text-gold"
          >
            Back to orbit <Close width={16} height={16} />
          </button>
        </div>
      </header>

      <div ref={body}>
        <ProjectSpread project={project} onNext={() => step(1)} />
      </div>
    </div>,
    document.body,
  )
}

function Section({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <section data-p-reveal className={`grid gap-6 border-t border-line py-10 md:grid-cols-12 md:py-14 ${className}`}>
      <h3 className="t-label text-gold md:col-span-3">{label}</h3>
      <div className="md:col-span-9">{children}</div>
    </section>
  )
}

function ProjectSpread({ project, onNext }: { project: Project; onNext: () => void }) {
  const next = projects[(projects.indexOf(project) + 1) % projects.length]
  const where = `Admin → Projects → ${project.title}`
  return (
    <article className="gutter relative mx-auto max-w-[var(--max)] pb-16">
      {/* Hero spread */}
      <div className="grid items-end gap-8 pb-12 pt-4 lg:grid-cols-12 lg:gap-12">
        <div data-p-reveal className="relative aspect-[16/10] overflow-hidden border border-line-strong lg:col-span-7">
          {project.media.screenshots[0] ? (
            <img src={asset(project.media.screenshots[0])} alt={`${project.title} — screenshot`} className="h-full w-full object-cover" />
          ) : (
            <CoverArt project={project} />
          )}
          <span aria-hidden="true" className="absolute inset-0 shadow-[inset_0_0_80px_rgb(0_0_0/0.5)]" />
        </div>
        <div className="lg:col-span-5">
          <p data-p-reveal className="t-label mb-5 text-gold">
            {project.category}
          </p>
          <h2 id="project-title" className="mask t-display block text-[clamp(52px,7.6vw,128px)] text-ivory">
            <span data-p-title className="block" style={{ transform: 'skewX(-7deg)' }}>
              {project.title}
            </span>
          </h2>
          {project.tagline ? (
            <p data-p-reveal className="t-serif mt-5 text-[clamp(22px,2vw,32px)] italic leading-tight text-glow">
              {project.tagline}
            </p>
          ) : null}
          <p data-p-reveal className="t-label mt-6 leading-relaxed text-stone">
            {[project.context, project.year].filter(Boolean).join(' · ') || <Placeholder label="Context & year" where={where} />}
          </p>
        </div>
      </div>

      <Section label={T.projectOverview}>
        <p className="t-serif text-[clamp(24px,2.5vw,40px)] leading-[1.18] text-ivory">{project.overview ?? project.summary}</p>
        {project.description ? (
          <p className="t-body mt-8 max-w-[68ch]">{project.description}</p>
        ) : (
          <div className="mt-8">
            <Placeholder label="Full description" where={where} />
          </div>
        )}
      </Section>

      <dl data-p-reveal className="grid gap-px border-t border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        <Meta label={T.projectCategory}>{project.category}</Meta>
        <Meta label={T.projectTech}>
          {project.tech.length ? project.tech.map((t) => t.label).join(' / ') : <Placeholder label="Tools used" where={where} />}
        </Meta>
        <Meta label={T.projectRole}>{project.role ?? <Placeholder label="Your role" where={where} />}</Meta>
        <Meta label={T.projectLinks}>
          <span className="flex flex-col gap-2">
            {project.links.github ? (
              <a href={project.links.github} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-ivory hover:text-gold">
                {T.projectGithub} <ArrowUpRight width={14} height={14} />
              </a>
            ) : (
              <Placeholder label="GitHub link" where={where} />
            )}
            {project.links.live ? (
              <a href={project.links.live} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-ivory hover:text-gold">
                {T.projectLive} <ArrowUpRight width={14} height={14} />
              </a>
            ) : (
              <Placeholder label="Live link" where={where} />
            )}
          </span>
        </Meta>
      </dl>

      <Section label={T.projectProblemSection}>
        <div className="grid gap-10 md:grid-cols-2">
          {(
            [
              ['01', T.projectProblem, project.problem],
              ['02', T.projectApproach, project.solution],
            ] as const
          ).map(([n, title, text]) => (
            <div key={n}>
              <p className="t-num mb-3 text-[44px] leading-none text-crimson">{n}</p>
              <h4 className="t-condensed mb-4 text-[24px] text-ivory">{title}</h4>
              {text ? <p className="t-body">{text}</p> : <Placeholder label={title} where={where} />}
            </div>
          ))}
        </div>
      </Section>

      <Section label={T.projectFeatures}>
        {project.features.length ? (
          <ol className="grid gap-x-10 md:grid-cols-2">
            {project.features.map((f, i) => (
              <li key={f} className="flex gap-5 border-b border-line py-4 text-ivory/85">
                <span className="t-num w-6 shrink-0 text-gold">{String(i + 1).padStart(2, '0')}</span>
                <span className="text-[15px] leading-relaxed">{f}</span>
              </li>
            ))}
          </ol>
        ) : (
          <Placeholder label="Key features" where={where} />
        )}
        {project.note ? (
          <p className="mt-8 max-w-[70ch] border-l-2 border-gold/60 pl-5 text-[13.5px] leading-relaxed text-stone">{project.note}</p>
        ) : null}
      </Section>

      <Section label={T.projectMedia}>
        {project.media.screenshots.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {project.media.screenshots.map((src) => (
              <img key={src} src={asset(src)} alt={`${project.title} screenshot`} loading="lazy" className="w-full border border-line" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex aspect-[4/3] items-center justify-center border border-dashed border-gold/30 bg-gold/[0.02] p-4 text-center">
                <Placeholder label={`Screenshot ${i + 1}`} />
              </div>
            ))}
          </div>
        )}
      </Section>

      <button
        type="button"
        onClick={onNext}
        data-p-reveal
        className="group mt-6 flex w-full items-end justify-between gap-6 border-t border-line pt-10 text-left"
      >
        <span>
          <span className="t-label mb-3 block text-stone">{T.projectNext}</span>
          <span className="t-display block text-[clamp(40px,6vw,96px)] text-ivory/40 transition-colors duration-500 group-hover:text-ivory" style={{ transform: 'skewX(-7deg)' }}>
            {next.title}
          </span>
        </span>
        <ArrowRight width={40} height={40} className="mb-4 shrink-0 text-gold transition-transform duration-500 group-hover:translate-x-2" />
      </button>
    </article>
  )
}

function Meta({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="bg-ink-2 py-6 pr-6">
      <dt className="t-label mb-3 text-stone">{label}</dt>
      <dd className="text-[14.5px] leading-relaxed text-ivory/90">{children}</dd>
    </div>
  )
}
