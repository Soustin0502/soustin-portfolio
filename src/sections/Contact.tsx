import { useEffect, useRef, useState } from 'react'
import { site } from '../config/site'
import { content } from '../content'
import { gsap } from '../lib/motion'
import { useFinePointer, useReducedMotion } from '../lib/hooks'
import { SectionLabel } from '../components/SectionLabel'
import { SplitText } from '../components/SplitText'
import { Placeholder } from '../components/Placeholder'
import { Magnetic } from '../components/Magnetic'
import { ArrowUpRight, Copy } from '../components/Icons'
import { useReveal } from '../lib/useReveal'
import { scrollToId } from '../lib/scroll'

/**
 * Closing statement. The halo returns one last time and ignites when the
 * visitor reaches for the contact action — the loop the hero opened.
 */
export function Contact() {
  const root = useRef<HTMLElement>(null)
  const [lit, setLit] = useState(false)
  const [copied, setCopied] = useState(false)
  const halo = useRef<HTMLDivElement>(null)
  const fine = useFinePointer()
  const reduced = useReducedMotion()
  useReveal(root)

  useEffect(() => {
    const el = root.current
    const h = halo.current
    if (!el || !h || !fine || reduced) return
    const hx = gsap.quickTo(h, 'x', { duration: 1.6, ease: 'power3.out' })
    const hy = gsap.quickTo(h, 'y', { duration: 1.6, ease: 'power3.out' })
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      hx(((e.clientX - r.left) / r.width - 0.5) * 60)
      hy(((e.clientY - r.top) / r.height - 0.5) * 40)
    }
    const leave = () => {
      hx(0)
      hy(0)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [fine, reduced])

  const github = site.socials.find((s) => s.id === 'github')
  const primary = site.email
    ? { href: `mailto:${site.email}`, label: content.contact.primaryLabel, external: false }
    : github?.url
      ? { href: github.url, label: content.labels.contactGithubFallback, external: true }
      : null

  const copy = async () => {
    if (!site.email) return
    try {
      await navigator.clipboard.writeText(site.email)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      /* clipboard unavailable — the mailto link still works */
    }
  }

  return (
    <section
      id="contact"
      ref={root}
      aria-labelledby="contact-title"
      tabIndex={-1}
      className="relative overflow-hidden bg-ink pt-[clamp(90px,11vw,170px)] focus:outline-none"
    >
      {/* halo — leans gently toward the cursor */}
      <div ref={halo} aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div
          className={`absolute right-[-12vw] top-[8%] aspect-square w-[min(78vw,980px)] rounded-full border transition-all duration-[1400ms] ease-[var(--ease-expo)] ${lit ? 'scale-[1.04] border-glow/90 shadow-[0_0_120px_rgb(255_179_71/0.45),inset_0_0_110px_rgb(255_179_71/0.2)]' : 'border-gold/35 shadow-[0_0_60px_rgb(255_179_71/0.15),inset_0_0_60px_rgb(255_179_71/0.06)]'}`}
        />
        <div className={`absolute right-[-12vw] top-[8%] aspect-square w-[min(78vw,980px)] rounded-full transition-opacity duration-[1400ms] [background:radial-gradient(circle,rgb(255_140_40/0.16),transparent_62%)] ${lit ? 'opacity-100' : 'opacity-40'}`} />
      </div>

      <div className="gutter relative mx-auto max-w-[var(--max)]">
        <SectionLabel id="contact" aside={content.contact.aside} className="mb-[clamp(40px,6vw,90px)]" />

        <h2 id="contact-title" data-reveal="lines" className="t-display slant-lines contact-lines text-[clamp(52px,10.4vw,196px)] leading-[0.94] sm:leading-[0.84]">
          {content.contact.title.map((t, i, all) => (
            <SplitText
              key={i}
              text={t}
              mode="line"
              className={`block ${i === 0 ? 'text-ivory' : i === all.length - 1 ? 'text-crimson [text-shadow:0_0_80px_rgb(197_43_29/0.35)]' : 'text-ivory/45'} ${i === 1 ? 'pl-[8vw]' : ''}`}
            />
          ))}
        </h2>

        <div className="mt-[clamp(48px,7vw,110px)] grid items-end gap-12 border-t border-line pt-10 md:grid-cols-12">
          <div data-reveal="up" className="md:col-span-7">
            <p className="t-label mb-5 text-stone">{content.labels.contactSayHello}</p>
            {primary ? (
              <div onPointerEnter={() => setLit(true)} onPointerLeave={() => setLit(false)} onFocus={() => setLit(true)} onBlur={() => setLit(false)} className="inline-block">
                <Magnetic strength={12}>
                  <a
                    href={primary.href}
                    target={primary.external ? '_blank' : undefined}
                    rel={primary.external ? 'noreferrer' : undefined}
                    data-cursor={primary.external ? 'Visit' : 'Write'}
                    className="group relative inline-flex items-center gap-6 border border-gold px-8 py-6 text-ivory shadow-[0_0_30px_rgb(255_179_71/0.25)] transition-shadow duration-500 hover:shadow-[0_0_60px_rgb(255_179_71/0.55)]"
                  >
                    <span aria-hidden="true" className="absolute inset-0 origin-left scale-x-0 bg-gold transition-transform duration-700 ease-[var(--ease-expo)] group-hover:scale-x-100" />
                    <span className="t-condensed relative text-[clamp(22px,2.2vw,34px)] font-medium transition-colors duration-500 group-hover:text-ink">{primary.label}</span>
                    <ArrowUpRight width={26} height={26} className="relative transition-[color,transform] duration-500 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-ink" />
                  </a>
                </Magnetic>
              </div>
            ) : null}
            <div className="mt-6 flex flex-wrap items-center gap-4">
              {site.email ? (
                <>
                  <a href={`mailto:${site.email}`} className="link-underline text-[17px] text-ivory/85 hover:text-ivory">
                    {site.email}
                  </a>
                  <button type="button" onClick={copy} className="t-label inline-flex items-center gap-2 text-stone hover:text-gold" aria-live="polite">
                    <Copy /> {copied ? 'Copied' : 'Copy'}
                  </button>
                </>
              ) : (
                <Placeholder label="Email address" where="Admin → Contact" />
              )}
            </div>
          </div>

          <div data-reveal="up" className="md:col-span-5">
            <p className="t-label mb-5 text-stone">{content.labels.contactElsewhere}</p>
            <ul className="divide-y divide-line border-y border-line">
              {site.socials.map((s) => (
                <li key={s.id}>
                  {s.url ? (
                    <a href={s.url} target="_blank" rel="noreferrer" data-cursor="Visit" className="group flex items-center justify-between py-4">
                      <span className="t-condensed text-[22px] text-ivory transition-colors group-hover:text-gold">{s.label}</span>
                      <span className="flex items-center gap-3 text-[13px] text-stone">
                        {s.handle ? `@${s.handle}` : null}
                        <ArrowUpRight width={16} height={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      </span>
                    </a>
                  ) : (
                    <div className="flex items-center justify-between py-4">
                      <span className="t-condensed text-[22px] text-ivory/40">{s.label}</span>
                      <Placeholder label="URL" where="Admin → Contact" />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <footer className="gutter relative mx-auto mt-[clamp(80px,10vw,150px)] flex max-w-[var(--max)] flex-wrap items-center justify-between gap-4 border-t border-line py-8 text-[12px] text-stone">
        <p>
          © {new Date().getFullYear()} {site.name}
        </p>
        <p>{content.contact.credit}</p>
        <button type="button" onClick={() => scrollToId('top')} className="t-label text-ivory/80 hover:text-gold">
          {content.labels.contactBackToTop}
        </button>
      </footer>
    </section>
  )
}
