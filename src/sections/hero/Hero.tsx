import { Fragment, Suspense, lazy, useMemo, useRef } from 'react'
import './hero.css'
import { site } from '../../config/site'
import { SplitText } from '../../components/SplitText'
import { Magnetic } from '../../components/Magnetic'
import { ArrowDown, ArrowUpRight } from '../../components/Icons'
import { useFinePointer, useInView, useIsMobile, useReducedMotion } from '../../lib/hooks'
import { qualitySettings } from '../../lib/quality'
import { scrollToId } from '../../lib/scroll'
import { HeroPortrait } from './HeroPortrait'
import { useReveal } from '../../lib/useReveal'
import { Embers } from './Embers'
import { useHaloGeometry, useHeroMotion } from './useHeroMotion'

const HeroScene = lazy(() => import('./HeroScene'))

/**
 * Layer order (back → front):
 *   scene canvas · grid lines · SOUSTIN · portrait · ROY · embers · copy & controls
 * data-depth = pointer parallax travel (px), data-scroll = scroll-out travel (× hero height)
 */
export function Hero() {
  const root = useRef<HTMLElement>(null)
  const portrait = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const fine = useFinePointer()
  const mobile = useIsMobile()
  const inView = useInView(root)
  const quality = useMemo(() => qualitySettings(), [])

  useHaloGeometry(portrait, mobile)
  useHeroMotion({ root, reduced, parallax: fine, active: inView })

  return (
    <>
    <section
      id="top"
      ref={root}
      className="hero focus:outline-none"
      aria-labelledby="hero-title"
      tabIndex={-1}
    >
      {/* Environment */}
      <div className="absolute inset-0 z-0 transition-opacity duration-1000" data-scene>
        <Suspense fallback={null}>
          <HeroScene active={inView} quality={quality} />
        </Suspense>
      </div>

      {/* Descriptor */}
      <div className="hero-descriptor" data-depth="6" data-scroll="-0.12" data-fade-out="2.2">
        <p className="t-label-lg flex flex-wrap items-center gap-x-[1.1em] text-ivory/85 max-sm:text-[10px]" data-desc>
          {site.descriptor.map((d, i) => (
            <Fragment key={d}>
              {i > 0 ? <SplitText text="/" mode="line" className="text-stone" /> : null}
              <SplitText text={d} mode="line" />
            </Fragment>
          ))}
        </p>
      </div>

      {/* Name — split across the portrait for depth */}
      <h1 id="hero-title" className="hero-name t-display">
        <span className="sr-only">{site.name}</span>
        <span aria-hidden="true" className="relative z-[2] block" data-depth="12" data-scroll="-0.28">
          <span className="line text-ivory" data-name-1>
            <SplitText text={site.firstName.toUpperCase()} mode="chars" />
          </span>
        </span>
        <span aria-hidden="true" className="relative z-[4] block" data-depth="26" data-scroll="-0.4">
          <span className="line roy text-crimson" data-name-2 style={{ textShadow: '0 0 60px rgb(197 43 29 / 0.25)' }}>
            <SplitText text={site.lastName.toUpperCase()} mode="chars" />
          </span>
        </span>
      </h1>

      {/* Portrait, contained by the halo */}
      <HeroPortrait ref={portrait} />
      {/* The lower arc of the halo passes in front of the body — the figure sits inside the ring */}
      <div aria-hidden="true" className="hero-front-arc" data-front-arc />

      {/* Foreground atmosphere */}
      {!reduced && quality.heroParticles > 200 ? (
        // Oversized beyond the hero (which clips it) so the parallax travel
        // (±34px, plus scroll drift) can never expose the layer's edge.
        <div className="pointer-events-none absolute -inset-[72px] z-[5]" data-depth="34" data-scroll="0.05">
          <Embers active={inView} />
        </div>
      ) : null}

      {/* Statement */}
      <div
        className="hero-statement hidden md:block"
        data-statement
        data-depth="8"
        data-scroll="-0.2"
        data-fade-out="1.8"
      >
        <p className="t-condensed">
          <span className="sr-only">
            {[...site.statement.lead, site.statement.bridge, ...site.statement.focus].join(' ')}
          </span>
          <span aria-hidden="true" className="flex flex-col items-end">
            {site.statement.lead.map((l) => (
              <SplitText key={l} text={l} mode="line" className="block text-[clamp(28px,3.7cqw,64px)] font-semibold leading-[0.92] text-ivory" />
            ))}
            <SplitText
              text={site.statement.bridge}
              mode="line"
              className="mb-[0.2em] mt-[0.18em] block text-[clamp(17px,2.05cqw,36px)] font-medium leading-none text-ivory/90"
            />
            {site.statement.focus.map((l) => (
              <SplitText key={l} text={l} mode="line" className="block text-[clamp(28px,3.7cqw,64px)] font-semibold leading-[0.92] text-crimson" />
            ))}
          </span>
        </p>
      </div>

      {/* Scroll cue */}
      <div className="hero-cue" data-depth="4" data-scroll="-0.1" data-fade-out="3">
        <button
          data-fade
          type="button"
          onClick={() => scrollToId('about')}
          className="group flex h-11 w-11 items-center justify-center rounded-full border border-ivory/40 text-ivory transition-colors duration-500 hover:border-gold hover:text-gold"
          aria-label="Scroll to About"
        >
          <ArrowDown width={16} height={16} className="transition-transform duration-500 group-hover:translate-y-0.5" />
        </button>
      </div>

      {/* Intro */}
      <div className="hero-intro" data-depth="4" data-scroll="-0.1" data-fade-out="2.4">
        {/* on small screens the intro sits over the portrait: a soft dark backing keeps it legible */}
        <span aria-hidden="true" className="pointer-events-none absolute -inset-x-6 -inset-y-5 -z-10 rounded-[50%] bg-ink/70 blur-2xl md:hidden" />
        <p data-fade className="text-[15px] leading-[1.55] text-ivory/88 max-sm:text-[14px]">
          {site.intro}
        </p>
      </div>

      {/* Verified details */}
      <dl className="hero-details hidden gap-0 md:flex" data-depth="3" data-scroll="-0.06" data-fade-out="2.6">
        {site.details.map((d, i) => (
          <div key={d.label} data-fade className={`pr-6 ${i > 0 ? 'border-l border-ivory/20 pl-6' : ''}`}>
            <dt className="t-label mb-2 text-stone">{d.label}</dt>
            <dd className="t-condensed text-[19px] font-normal tracking-wide text-ivory">{d.value}</dd>
          </div>
        ))}
      </dl>

      {/* CTA */}
      <div className="hero-cta" data-depth="10" data-scroll="-0.08" data-fade-out="2.4">
        <div data-fade>
        <Magnetic strength={10}>
          <a
            href="#work"
            data-cursor="Explore"
            onClick={(e) => {
              e.preventDefault()
              scrollToId('work')
            }}
            className="group relative flex items-center gap-10 px-7 py-[18px] text-ivory max-sm:gap-6 max-sm:px-5 max-sm:py-4"
          >
            <span
              data-cta-border
              aria-hidden="true"
              className="absolute inset-0 border border-gold/90 shadow-[0_0_24px_rgb(255_179_71/0.35),inset_0_0_18px_rgb(255_179_71/0.12)] transition-shadow duration-500 group-hover:shadow-[0_0_44px_rgb(255_179_71/0.6),inset_0_0_26px_rgb(255_179_71/0.22)]"
            />
            <span aria-hidden="true" className="absolute inset-0 origin-left scale-x-0 bg-gold/10 transition-transform duration-700 ease-[var(--ease-expo)] group-hover:scale-x-100" />
            <span className="t-nav relative text-[14px] tracking-[0.1em]">{site.heroCta}</span>
            <ArrowUpRight className="relative transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>
        </Magnetic>
        </div>
      </div>

      {/* Seam into the next section */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-[14cqh] bg-gradient-to-t from-ink to-transparent" />
    </section>
    <HeroCoda />
    </>
  )
}

/**
 * Below 768px the portrait fills the first screen, so the statement and the
 * verified facts that sit beside it on larger screens follow it instead.
 */
function HeroCoda() {
  const root = useRef<HTMLDivElement>(null)
  useReveal(root)
  const st = site.statement
  return (
    <div ref={root} className="gutter relative bg-ink pb-2 pt-4 md:hidden">
      <p className="t-condensed">
        <span className="sr-only">{[...st.lead, st.bridge, ...st.focus].join(' ')}</span>
        <span aria-hidden="true" data-reveal="lines" className="flex flex-col items-end text-right">
          {st.lead.map((l) => (
            <SplitText key={l} text={l} mode="line" className="block text-[clamp(36px,11.5vw,64px)] font-semibold leading-[0.92] text-ivory" />
          ))}
          <SplitText text={st.bridge} mode="line" className="mb-[0.22em] mt-[0.2em] block text-[clamp(18px,6vw,34px)] font-medium leading-none text-ivory/90" />
          {st.focus.map((l) => (
            <SplitText key={l} text={l} mode="line" className="block text-[clamp(36px,11.5vw,64px)] font-semibold leading-[0.92] text-crimson" />
          ))}
        </span>
      </p>
      <dl data-reveal="stagger" className="mt-10 grid grid-cols-2 border-t border-line pt-6">
        {site.details.map((d, i) => (
          <div key={d.label} className={i % 2 ? 'border-l border-ivory/20 pl-5' : 'pr-5'}>
            <dt className="t-label mb-2 text-stone">{d.label}</dt>
            <dd className="t-condensed text-[17px] font-normal leading-tight tracking-wide text-ivory">{d.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
