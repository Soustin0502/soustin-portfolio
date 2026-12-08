import { useRef } from 'react'
import { journey, type Milestone } from '../data/content'
import { content } from '../content'
import { projects } from '../data/projects'
import { SectionLabel } from '../components/SectionLabel'
import { SplitText } from '../components/SplitText'
import { Placeholder } from '../components/Placeholder'
import { ArrowUpRight } from '../components/Icons'
import { useReveal } from '../lib/useReveal'
import { gsap, useGSAP } from '../lib/motion'
import { useIsMobile, useReducedMotion } from '../lib/hooks'
import { openProject } from './work/ProjectPanel'

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
const WHERE = 'Admin → Journey'

/**
 * Journey as chapters along an energy trail. On desktop the section pins and
 * the chapters travel horizontally while a light follows the trail; on small
 * screens (or with reduced motion) it becomes a vertical narrative.
 */
export function Journey() {
  const root = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const counter = useRef<HTMLSpanElement>(null)
  const mobile = useIsMobile()
  const reduced = useReducedMotion()
  const horizontal = !mobile && !reduced
  useReveal(root)

  useGSAP(
    () => {
      const el = root.current
      const tr = track.current
      if (!el || !tr || !horizontal) return
      const distance = () => tr.scrollWidth - window.innerWidth
      const tween = gsap.to(tr, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: () => `+=${distance()}`,
          scrub: 0.6,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            el.style.setProperty('--progress', self.progress.toFixed(4))
            if (counter.current) {
              const i = Math.min(journey.length, Math.floor(self.progress * journey.length) + 1)
              counter.current.textContent = String(i).padStart(2, '0')
            }
          },
        },
      })
      // chapters brighten as they pass the centre
      const cards = gsap.utils.toArray<HTMLElement>('[data-chapter]', el)
      cards.forEach((card) => {
        gsap.fromTo(
          card,
          { opacity: 0.35 },
          {
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: card,
              containerAnimation: tween,
              start: 'left 85%',
              end: 'left 45%',
              scrub: true,
            },
          },
        )
      })
    },
    { scope: root, dependencies: [horizontal], revertOnUpdate: true },
  )

  return (
    <section
      id="journey"
      ref={root}
      aria-labelledby="journey-title"
      tabIndex={-1}
      className={`relative overflow-hidden bg-ink focus:outline-none ${horizontal ? 'h-[100svh] min-h-[640px]' : 'py-[clamp(90px,12vw,160px)]'}`}
      style={{ ['--progress' as string]: 0 }}
    >
      <div className={horizontal ? 'flex h-full flex-col justify-center' : ''}>
        <div className="gutter mx-auto w-full max-w-[var(--max)]">
          <SectionLabel id="journey" aside={content.journey.aside} className="mb-8" />
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 id="journey-title" data-reveal="lines" className="t-display slant-lines text-[clamp(48px,6vw,104px)] text-ivory">
              {content.journey.title.map((t, i) => (
                <SplitText key={i} text={t} mode="line" className={`block ${i === content.journey.title.length - 1 && i > 0 ? 'text-crimson' : ''}`} />
              ))}
            </h2>
            <div data-reveal="up" className="flex items-end gap-8">
              <p className="max-w-[36ch] text-[14px] leading-relaxed text-stone">
                {content.journey.intro}
              </p>
              {horizontal ? (
                <p className="t-num shrink-0 text-[clamp(28px,2.6vw,40px)] leading-none text-ivory" aria-hidden="true">
                  <span ref={counter} className="text-gold">01</span>
                  <span className="text-ivory/30"> / {String(journey.length).padStart(2, '0')}</span>
                </p>
              ) : null}
            </div>
          </div>
        </div>

        {horizontal ? (
          <div className="relative mt-[clamp(32px,5vh,64px)]">
            {/* energy trail */}
            <div aria-hidden="true" className="absolute inset-x-0 top-[52px] h-px bg-ivory/10" />
            <div
              aria-hidden="true"
              className="absolute left-0 top-[52px] h-px w-full origin-left bg-gradient-to-r from-gold/10 via-gold to-glow"
              style={{ transform: 'scaleX(var(--progress))' }}
            />
            <div
              aria-hidden="true"
              className="absolute top-[52px] h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-glow shadow-[0_0_18px_4px_rgb(255_179_71/0.8)]"
              style={{ left: 'calc(var(--progress) * 100%)' }}
            />
            <div ref={track} className="gutter flex w-max gap-[clamp(28px,3vw,56px)] pr-[20vw]">
              {journey.map((m, i) => (
                <Chapter key={m.id} m={m} i={i} horizontal />
              ))}
            </div>
          </div>
        ) : (
          <ol className="relative mx-[calc(var(--gutter)+6px)] mt-14 space-y-14 border-l border-gold/40 pl-6 sm:pl-10">
            {journey.map((m, i) => (
              <Chapter key={m.id} m={m} i={i} horizontal={false} />
            ))}
          </ol>
        )}
      </div>
    </section>
  )
}

function Chapter({ m, i, horizontal }: { m: Milestone; i: number; horizontal: boolean }) {
  const project = m.projectId ? projects.find((p) => p.id === m.projectId) : undefined
  const Tag = horizontal ? 'article' : 'li'
  return (
    <Tag
      data-chapter
      data-reveal={horizontal ? undefined : 'up'}
      className={`relative ${horizontal ? 'w-[clamp(300px,30vw,460px)] shrink-0 pt-[88px]' : ''}`}
    >
      {horizontal ? (
        <span aria-hidden="true" className="absolute left-0 top-[46px] h-3 w-3 rounded-full border border-gold bg-ink" />
      ) : (
        <span aria-hidden="true" className="absolute -left-[31px] top-2 h-3 w-3 rounded-full border border-gold bg-ink sm:-left-[47px]" />
      )}
      <div className="flex items-baseline justify-between gap-4">
        <span className="t-display text-[clamp(56px,5vw,88px)] leading-none text-transparent [-webkit-text-stroke:1px_rgb(255_179_71/0.7)]" style={{ transform: 'skewX(-7deg)' }}>
          {ROMAN[i]}
        </span>
        {m.date ? <span className="t-label text-gold">{m.date}</span> : <Placeholder label="Date" where={WHERE} />}
      </div>
      <h3 className="t-condensed mt-5 text-[clamp(24px,2.1vw,34px)] font-medium leading-[1.05] text-ivory">{m.title}</h3>
      <p className="t-label mt-3 text-stone">{m.context ?? <Placeholder label="Role or context" where={WHERE} />}</p>
      <div className="mt-5">{m.body ? <p className="t-body text-[15px]">{m.body}</p> : <Placeholder label="What happened here" where={WHERE} />}</div>
      <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-2">
        {m.tags.map((t) => (
          <li key={t} className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ivory/50">
            #{t.replace(/\s+/g, '')}
          </li>
        ))}
      </ul>
      {project ? (
        <button
          type="button"
          onClick={(e) => openProject(project.id, e.currentTarget, 0)}
          data-cursor="Open"
          className="t-nav group mt-7 inline-flex items-center gap-2 text-[12px] text-gold"
        >
          <span className="link-underline">Open {project.title}</span>
          <ArrowUpRight width={14} height={14} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </button>
      ) : null}
    </Tag>
  )
}
