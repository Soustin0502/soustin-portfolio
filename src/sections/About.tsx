import { useEffect, useRef } from 'react'
import { useFinePointer } from '../lib/hooks'
import { about } from '../data/content'
import { site } from '../config/site'
import { asset } from '../lib/asset'
import { SectionLabel } from '../components/SectionLabel'
import { SplitText } from '../components/SplitText'
import { useReveal } from '../lib/useReveal'
import { gsap, useGSAP, prefersReducedMotion } from '../lib/motion'

/**
 * Identity — an asymmetric editorial spread: an oversized statement on the
 * left, a sticky photographic column on the right, and four short notes
 * set like a magazine sidebar.
 */
export function About() {
  const root = useRef<HTMLElement>(null)
  const photo = useRef<HTMLElement>(null)
  const fine = useFinePointer()
  useReveal(root)

  // the portrait tilts toward the cursor, like a print held to the light
  useEffect(() => {
    const el = photo.current
    if (!el || !fine || prefersReducedMotion()) return
    gsap.set(el, { transformPerspective: 1000 })
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.8, ease: 'power3.out' })
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.8, ease: 'power3.out' })
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      ry(((e.clientX - r.left) / r.width - 0.5) * 9)
      rx(-((e.clientY - r.top) / r.height - 0.5) * 7)
    }
    const leave = () => {
      rx(0)
      ry(0)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [fine])

  // gentle parallax inside the photo frame
  useGSAP(
    () => {
      if (prefersReducedMotion()) return
      gsap.fromTo(
        '[data-about-photo]',
        { yPercent: -6, scale: 1.12 },
        {
          yPercent: 6,
          scale: 1.12,
          ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true },
        },
      )
      // the statement's lines drift apart slightly as it passes — depth in type
      gsap.utils.toArray<HTMLElement>('#about-title > span > [aria-hidden="true"]').forEach((line, i) => {
        gsap.fromTo(
          line,
          { x: 0 },
          {
            x: (i % 2 ? 1 : -1) * (18 + i * 10),
            ease: 'none',
            scrollTrigger: { trigger: '#about-title', start: 'top 70%', end: 'bottom top', scrub: true },
          },
        )
      })
      // the pull quote lights up word by word as it is read
      gsap.fromTo(
        '[data-quote-word]',
        { color: 'rgb(241 233 220 / 0.18)' },
        {
          color: 'rgb(241 233 220 / 0.95)',
          ease: 'none',
          stagger: 0.12,
          scrollTrigger: { trigger: '[data-quote]', start: 'top 82%', end: 'bottom 48%', scrub: true },
        },
      )
    },
    { scope: root },
  )

  const last = about.headline.length - 1

  return (
    <section id="about" ref={root} aria-labelledby="about-title" tabIndex={-1} className="relative overflow-x-clip bg-ink pb-[clamp(96px,14vw,200px)] pt-[clamp(56px,10vw,150px)] focus:outline-none">
      <div className="gutter mx-auto max-w-[var(--max)]">
        <SectionLabel id="about" aside={about.kicker} className="mb-[clamp(48px,7vw,110px)]" />

        <div className="grid gap-y-16 lg:grid-cols-12 lg:gap-x-10">
          {/* Statement */}
          <div className="lg:col-span-7 xl:col-span-8">
            <p className="t-label mb-6 text-stone">{site.name}</p>
            <h2 id="about-title" data-reveal="lines" className="t-display slant-lines text-[clamp(50px,7.6vw,138px)]">
              {about.headline.map((line, i) => (
                <SplitText
                  key={line}
                  as="span"
                  text={line}
                  mode="line"
                  className={`block ${i === last ? 'text-crimson' : i % 2 ? 'text-ivory/45' : 'text-ivory'}`}
                />
              ))}
            </h2>

            <p data-reveal="up" className="t-serif mt-12 max-w-[20ch] text-[clamp(30px,3.4vw,54px)] italic leading-[1.05] text-glow">
              {site.roleLine.join(' ')}
            </p>

            <figure data-reveal="up" className="mt-16 max-w-[640px] border-l border-gold/60 pl-6 md:ml-[8%]">
              <blockquote data-quote className="t-serif text-[clamp(21px,1.8vw,28px)] leading-[1.3] text-ivory/90">
                {`“${about.pull}”`.split(' ').map((w, i) => (
                  <span key={i} data-quote-word>
                    {w}{' '}
                  </span>
                ))}
              </blockquote>
            </figure>

            <dl className="mt-20 grid gap-x-10 sm:grid-cols-2">
              {about.blocks.map((b, i) => (
                <div key={b.title} data-reveal="up" className="border-t border-line py-8">
                  <dt className="mb-4 flex items-baseline gap-4">
                    <span className="t-num text-[13px] text-gold">{String(i + 1).padStart(2, '0')}</span>
                    <span className="t-condensed text-[22px] text-ivory">{b.title}</span>
                  </dt>
                  <dd className="t-body">{b.body}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Photograph */}
          <div className="lg:col-span-5 xl:col-span-4">
            {/* below lg the photo becomes a smaller, right-set plate instead of a full-width block */}
            <div className="max-lg:ml-auto max-lg:mr-[6%] max-lg:w-[min(300px,62vw)] lg:sticky lg:top-[120px]">
              <figure ref={photo} className="relative [transform-style:preserve-3d]">
                <div data-reveal="clip" className="relative aspect-[3/4] overflow-hidden bg-surface">
                  <img
                    data-about-photo
                    src={asset(about.photo)}
                    alt={about.photoAlt}
                    loading="lazy"
                    decoding="async"
                    width={1086}
                    height={1448}
                    className="h-full w-full object-cover [filter:saturate(0.85)_contrast(1.05)]"
                  />
                  <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-ink/10" />
                  <div aria-hidden="true" className="absolute inset-0 mix-blend-soft-light [background:radial-gradient(70%_50%_at_75%_15%,rgb(255_179_71/0.45),transparent_70%)]" />
                </div>
                {/* halo motif */}
                <div aria-hidden="true" className="pointer-events-none absolute -right-[18%] -top-[12%] aspect-square w-[62%] rounded-full border border-gold/60 shadow-[0_0_40px_rgb(255_179_71/0.25),inset_0_0_30px_rgb(255_179_71/0.12)]" />
                <figcaption className="mt-4 flex flex-col gap-1.5 xl:flex-row xl:justify-between xl:gap-4">
                  <span className="t-label text-stone">{about.photoCaption}</span>
                  <span className="t-label text-stone">{site.details.map((d) => d.value).join(' · ')}</span>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
