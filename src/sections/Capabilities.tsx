import { useRef, useState } from 'react'
import { content } from '../content'
import { capabilityGroups, evidenceLabel, type Capability, type CapabilityGroup } from '../data/content'
import { projects } from '../data/projects'
import { SectionLabel } from '../components/SectionLabel'
import { SplitText } from '../components/SplitText'
import { ArrowUpRight } from '../components/Icons'
import { useReveal } from '../lib/useReveal'
import { useFinePointer } from '../lib/hooks'
import { openProject } from './work/ProjectPanel'
import { sections } from '../config/site'

/** This section's own number and name — shown at the orbit's core when idle. */
const SECTION = sections.find((s) => s.id === 'capabilities') ?? { index: '03', label: 'Capabilities' }
import { CoverArt } from './work/CoverArt'

/**
 * Capabilities as an honest index — no bars, no percentages. Hovering a skill
 * previews where it can actually be seen; clicking pins it. Evidence comes
 * only from the project data, and each project opens in place.
 */
export function Capabilities() {
  const root = useRef<HTMLElement>(null)
  const [activeGroup, setActiveGroup] = useState<string | null>(null)
  useReveal(root)

  return (
    <section
      id="capabilities"
      ref={root}
      aria-labelledby="capabilities-title"
      tabIndex={-1}
      className="relative overflow-hidden border-t border-line bg-ink-2 py-[clamp(90px,11vw,170px)] focus:outline-none"
    >
      <div className="gutter mx-auto grid max-w-[var(--max)] gap-14 lg:grid-cols-12 lg:gap-10">
        <aside className="lg:col-span-4">
          {/* tablets: heading and orbit side by side; desktop: a sticky column */}
          <div className="md:max-lg:grid md:max-lg:grid-cols-[minmax(0,1fr)_minmax(220px,300px)] md:max-lg:items-center md:max-lg:gap-10 lg:sticky lg:top-[120px]">
            <div>
              <SectionLabel id="capabilities" className="mb-10" />
              <h2 id="capabilities-title" data-reveal="lines" className="t-display slant-lines text-[clamp(52px,6vw,104px)] text-ivory">
                {content.capabilities.title.map((t, i) => (
                  <SplitText key={i} text={t} mode="line" className={`block ${i === content.capabilities.title.length - 1 && i > 0 ? 'text-gold' : ''}`} />
                ))}
              </h2>
              <p data-reveal="up" className="t-body mt-8 max-w-[34ch]">
                {content.capabilities.intro}
              </p>
            </div>
            <CapabilityOrbit activeGroup={activeGroup} />
          </div>
        </aside>

        <div className="lg:col-span-8">
          {capabilityGroups.map((g, gi) => (
            <CapabilityRow key={g.id} index={gi} group={g} onActive={(on) => setActiveGroup(on ? g.id : null)} />
          ))}
        </div>
      </div>
    </section>
  )
}

function CapabilityRow({ index, group, onActive }: { index: number; group: CapabilityGroup; onActive: (on: boolean) => void }) {
  const fine = useFinePointer()
  const [pinned, setPinned] = useState<Capability | null>(null)
  const [preview, setPreview] = useState<Capability | null>(null)
  const shown = preview ?? pinned
  // keep the last skill rendered while the panel collapses
  const last = useRef<Capability | null>(null)
  if (shown) last.current = shown
  const panel = shown ?? last.current
  const panelId = `cap-panel-${group.id}`

  const setPreviewAnd = (c: Capability | null) => {
    setPreview(c)
    onActive(Boolean(c ?? pinned))
  }

  return (
    <div className="relative py-11 first:pt-0 md:py-14">
      {index > 0 ? <span data-reveal="line" aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-line-strong" /> : null}
      <div className="mb-7 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <h3 data-reveal="up" className="flex items-baseline gap-5">
          <span className="t-num text-[14px] text-gold">{String(index + 1).padStart(2, '0')}</span>
          <span className="t-display text-[clamp(40px,4.6vw,76px)] leading-none text-ivory" style={{ transform: 'skewX(-7deg)' }}>
            {group.title}
          </span>
        </h3>
        <p data-reveal="up" className="t-label pb-2 text-[10px] text-stone">
          <span className="max-sm:hidden">
            {group.note} <span className="text-ivory/30">·</span>{' '}
          </span>
          <span className="t-num text-gold">{String(group.items.length).padStart(2, '0')}</span>
          <span className="sm:hidden"> tools</span>
        </p>
      </div>

      <ul data-reveal="stagger" className="flex flex-wrap gap-2.5" onPointerLeave={() => fine && setPreviewAnd(null)}>
        {group.items.map((it) => {
          const selected = pinned?.label === it.label
          const lit = shown?.label === it.label
          return (
            <li key={it.label}>
              <button
                type="button"
                aria-pressed={selected}
                aria-controls={panelId}
                aria-expanded={lit}
                onPointerEnter={() => fine && setPreviewAnd(it)}
                // keyboard focus previews; taps/clicks pin and unpin
                onFocus={(e) => e.currentTarget.matches(':focus-visible') && setPreviewAnd(it)}
                onBlur={() => setPreviewAnd(null)}
                onClick={() => {
                  const next = selected ? null : it
                  setPinned(next)
                  if (!next && !fine) setPreview(null)
                  onActive(Boolean(next ?? (fine ? preview : null)))
                }}
                className={`cap-tag group relative overflow-hidden border px-4 py-2.5 transition-[border-color,background-color,box-shadow,color] duration-500 ease-[var(--ease-expo)] ${
                  selected
                    ? 'border-gold bg-gold/[0.12] text-ivory shadow-[0_0_28px_rgb(255_179_71/0.28),inset_0_0_14px_rgb(255_179_71/0.12)]'
                    : lit
                      ? 'border-gold/60 bg-gold/[0.06] text-ivory shadow-[0_0_18px_rgb(255_179_71/0.16)]'
                      : 'border-line-strong text-ivory/75 hover:text-ivory'
                }`}
              >
                {/* light sweep on hover */}
                <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-glow/25 to-transparent opacity-0 transition-[transform,opacity] duration-700 ease-[var(--ease-expo)] group-hover:translate-x-[300%] group-hover:opacity-100" />
                {/* corner ticks */}
                <span aria-hidden="true" className={`pointer-events-none absolute left-0 top-0 h-2 w-2 border-l border-t border-glow transition-opacity duration-500 ${lit ? 'opacity-100' : 'opacity-0'}`} />
                <span aria-hidden="true" className={`pointer-events-none absolute bottom-0 right-0 h-2 w-2 border-b border-r border-glow transition-opacity duration-500 ${lit ? 'opacity-100' : 'opacity-0'}`} />
                <span className="relative flex items-center gap-2">
                  <span aria-hidden="true" className={`h-1 w-1 rounded-full bg-gold shadow-[0_0_8px_#FFB347] transition-transform duration-500 ${selected ? 'scale-100' : 'scale-0'}`} />
                  <span className="t-condensed text-[clamp(17px,1.5vw,21px)] font-normal tracking-wide">{it.label}</span>
                  {it.evidence.length ? (
                    <sup className="t-num text-[10px] text-gold" aria-label={`${it.evidence.length} examples`}>
                      {it.evidence.length}
                    </sup>
                  ) : null}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      {/* evidence — expands smoothly, keeps content while collapsing */}
      <div
        id={panelId}
        aria-live="polite"
        className="grid transition-[grid-template-rows,opacity] duration-500 ease-[var(--ease-expo)]"
        style={{ gridTemplateRows: shown ? '1fr' : '0fr', opacity: shown ? 1 : 0 }}
      >
        <div className="min-h-0 overflow-hidden">{panel ? <Evidence key={panel.label} cap={panel} /> : null}</div>
      </div>
    </div>
  )
}

function Evidence({ cap }: { cap: Capability }) {
  const items = cap.evidence
  return (
    <div className="pt-6">
      <p className="t-label mb-3 text-[10px] text-stone">
        <span className="text-gold">{cap.label}</span> — {items.length ? 'seen in' : 'part of the toolkit, not yet shown in a listed project'}
      </p>
      {items.length ? (
        <ul className="flex flex-wrap gap-2.5">
          {items.map((id, i) => {
            const project = projects.find((p) => p.id === id)
            return (
              <li key={id} className="cap-evidence" style={{ animationDelay: `${i * 70}ms` }}>
                {project ? (
                  <button
                    type="button"
                    onClick={(e) => openProject(project.id, e.currentTarget, 0)}
                    data-cursor="Open"
                    className="group flex items-center gap-3 border border-line-strong bg-ink/60 p-1.5 pr-4 text-left transition-[border-color,box-shadow] duration-500 hover:border-gold/70 hover:shadow-[0_0_24px_rgb(255_179_71/0.2)] focus-visible:border-gold"
                  >
                    <span className="block h-[40px] w-[64px] shrink-0 overflow-hidden">
                      <CoverArt project={project} label={false} />
                    </span>
                    <span className="min-w-0">
                      <span className="t-condensed block text-[17px] leading-tight text-ivory">{project.title}</span>
                      <span className="block text-[11px] text-stone">{project.category}</span>
                    </span>
                    <ArrowUpRight width={14} height={14} className="ml-1 shrink-0 text-gold transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </button>
                ) : (
                  <span className="flex items-center gap-3 border border-dashed border-line-strong p-1.5 pr-4">
                    <span aria-hidden="true" className="flex h-[40px] w-[64px] items-center justify-center bg-ink/60">
                      <span className="h-5 w-5 rounded-full border border-gold/80 shadow-[0_0_12px_rgb(255_179_71/0.5)]" />
                    </span>
                    <span>
                      <span className="t-condensed block text-[17px] leading-tight text-ivory">{evidenceLabel(id)}</span>
                      <span className="block text-[11px] text-stone">{content.labels.capabilitiesSite}</span>
                    </span>
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}

/**
 * Orbital index — concentric rings turning at different speeds, a few motes
 * riding them, and the four disciplines set around the outer ring. The
 * discipline being explored lights up. Pure SVG + CSS.
 */
function CapabilityOrbit({ activeGroup }: { activeGroup: string | null }) {
  const active = capabilityGroups.find((g) => g.id === activeGroup)
  return (
    <div aria-hidden="true" className="relative hidden aspect-square w-[min(320px,78%)] md:block md:max-lg:w-full lg:mt-14">
      <div className="cap-glow absolute inset-[14%] rounded-full bg-[radial-gradient(circle,rgb(255_160_60/0.28),rgb(255_160_60/0.06)_45%,transparent_70%)]" />
      <svg viewBox="0 0 300 300" className="relative h-full w-full overflow-visible">
        <defs>
          <path id="cap-orbit-path" d="M150,150 m-124,0 a124,124 0 1,1 248,0 a124,124 0 1,1 -248,0" />
          <radialGradient id="cap-core" cx="50%" cy="50%" r="50%">
            <stop offset="0.55" stopColor="#0B0A09" />
            <stop offset="1" stopColor="#2a1a0c" />
          </radialGradient>
        </defs>

        <circle cx="150" cy="150" r="146" fill="none" stroke="rgb(255 179 71 / 0.28)" />
        <g className="cap-spin" style={{ animationDuration: '90s' }}>
          <text fill="#A69C8D" fontSize="11.5" letterSpacing="3.4" fontFamily="Manrope Variable, sans-serif" fontWeight="600">
            <textPath href="#cap-orbit-path" textLength="770" lengthAdjust="spacing">
              {capabilityGroups.map((g) => (
                <tspan key={g.id} className="transition-[fill] duration-700" fill={g.id === activeGroup ? '#FFD58A' : '#A69C8D'}>
                  {g.title.toUpperCase()} ·{' '}
                </tspan>
              ))}
            </textPath>
          </text>
        </g>
        <g className="cap-spin cap-reverse" style={{ animationDuration: '46s' }}>
          <circle cx="150" cy="150" r="104" fill="none" stroke="rgb(255 179 71 / 0.4)" strokeDasharray="70 110 12 140" strokeLinecap="round" />
          <circle className="cap-mote" cx="254" cy="150" r="2.2" fill="#FFD58A" />
          <circle className="cap-mote" cx="46" cy="150" r="1.6" fill="#FFB347" style={{ animationDelay: '1.2s' }} />
        </g>
        <g className="cap-spin" style={{ animationDuration: '30s' }}>
          <circle cx="150" cy="150" r="84" fill="none" stroke="rgb(241 233 220 / 0.1)" strokeDasharray="1 6" />
          <circle className="cap-mote" cx="150" cy="66" r="1.8" fill="#FFD58A" style={{ animationDelay: '0.6s' }} />
        </g>
        <g className="cap-spin cap-reverse" style={{ animationDuration: '22s' }}>
          <circle cx="150" cy="150" r="66" fill="none" stroke="rgb(255 179 71 / 0.22)" strokeDasharray="30 384" strokeLinecap="round" />
          <circle className="cap-mote" cx="216" cy="150" r="1.4" fill="#FFB347" style={{ animationDelay: '2s' }} />
        </g>

        <circle cx="150" cy="150" r="46" fill="url(#cap-core)" stroke="#FFB347" strokeWidth="1.2" className="cap-core" />
        <text x="150" y="146" textAnchor="middle" fill="#FFB347" fontSize="9" letterSpacing="2.6" fontFamily="Manrope Variable, sans-serif" fontWeight="700">
          {active ? String(capabilityGroups.indexOf(active) + 1).padStart(2, '0') : SECTION.index}
        </text>
        <text x="150" y="162" textAnchor="middle" fill="#F1E9DC" fontSize="8" letterSpacing="2.2" fontFamily="Manrope Variable, sans-serif" fontWeight="600">
          {active ? active.title.toUpperCase() : SECTION.label.toUpperCase()}
        </text>
      </svg>
    </div>
  )
}
