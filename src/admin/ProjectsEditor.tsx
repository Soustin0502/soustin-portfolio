import { useState } from 'react'
import type { Content, Project, TechItem } from '../content/types'
import { COVER_STYLES, DISCIPLINES, TECH_FILTERS } from '../content/options'
import { CoverArt } from '../sections/work/CoverArt'
import type { EditorProps } from './editors'
import { Area, Chips, Color, Field, Gallery, Grid, Lines, Panel, Select, Text, btn, inputCls, useAdmin } from './fields'
import { slugify, type Issue } from './validate'

const orNull = (v: string) => (v.trim() ? v : null)

function blank(id: string): Project {
  return {
    id,
    title: '',
    tagline: null,
    summary: '',
    category: '',
    disciplines: [],
    tech: [],
    year: null,
    context: null,
    overview: null,
    description: null,
    role: null,
    problem: null,
    solution: null,
    features: [],
    note: null,
    links: { github: null, live: null },
    media: { cover: 'gallery', screenshots: [] },
    accent: '#FFB347',
  }
}

function uniqueId(c: Content, base: string, except?: string) {
  const root = base || 'project'
  let id = root
  for (let n = 2; c.projects.some((p) => p.id === id && p.id !== except); n++) id = `${root}-${n}`
  return id
}

/** Keeps journey links and capability evidence pointing at a renamed / removed project. */
function relink(d: Content, from: string, to: string | null) {
  d.journey.items.forEach((m) => {
    if (m.projectId === from) m.projectId = to ?? undefined
  })
  d.capabilities.groups.forEach((g) =>
    g.items.forEach((s) => {
      s.evidence = s.evidence.flatMap((e) => (e === from ? (to ? [to] : []) : [e]))
    }),
  )
}

export function ProjectsEditor({ c, edit, issues, focus }: EditorProps & { issues: Issue[]; focus?: string }) {
  // selection by position: ids can be mid-edit (and briefly duplicated)
  const [sel, setSel] = useState(() => Math.max(0, c.projects.findIndex((p) => p.id === focus)))
  const index = Math.min(sel, c.projects.length - 1)
  const project = index >= 0 ? c.projects[index] : null
  const { src } = useAdmin()

  const add = () => {
    const id = uniqueId(c, 'new-project')
    edit((d) => void d.projects.push(blank(id)))
    setSel(c.projects.length)
  }
  const move = (i: number, dir: number) => {
    edit((d) => {
      const [p] = d.projects.splice(i, 1)
      d.projects.splice(i + dir, 0, p)
    })
    if (index === i) setSel(i + dir)
    else if (index === i + dir) setSel(i)
  }

  return (
    <div className="grid items-start gap-5 @4xl:grid-cols-[280px_minmax(0,1fr)]">
      {/* list */}
      <div className="grid gap-2 @4xl:sticky @4xl:top-6">
        <div className="flex items-center justify-between px-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone">{c.projects.length} in orbit · list order = wheel order</p>
        </div>
        {c.projects.map((p, i) => {
          const n = issues.filter((x) => x.target === p.id).length
          const active = i === index
          return (
            <div key={p.id} className={`group flex items-center gap-3 rounded-[4px] border p-2 pr-1.5 transition-colors ${active ? 'border-gold/70 bg-gold/[0.07]' : 'border-line bg-ink-2/70 hover:border-line-strong'}`}>
              <button type="button" onClick={() => setSel(i)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-current={active}>
                <span className="relative h-[46px] w-[68px] shrink-0 overflow-hidden rounded-[2px] border border-line">
                  {p.media.screenshots[0] ? <img src={src(p.media.screenshots[0])} alt="" className="h-full w-full object-cover" /> : <CoverArt project={p} label={false} className="h-full w-full" />}
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="t-num text-[11px] text-gold/80">{String(i + 1).padStart(2, '0')}</span>
                    <span className="truncate text-[14px] text-ivory">{p.title || 'Untitled project'}</span>
                  </span>
                  <span className="block truncate text-[11.5px] text-stone">{n ? <span className="text-[#ff8f84]">{n} to fix</span> : p.category || '—'}</span>
                </span>
              </button>
              <span className="flex flex-col">
                <button type="button" aria-label={`Move ${p.title} up`} disabled={i === 0} onClick={() => move(i, -1)} className={btn.icon}>↑</button>
                <button type="button" aria-label={`Move ${p.title} down`} disabled={i === c.projects.length - 1} onClick={() => move(i, 1)} className={btn.icon}>↓</button>
              </span>
            </div>
          )
        })}
        <button type="button" onClick={add} className="rounded-[4px] border border-dashed border-line-strong py-3 text-[13px] text-stone transition-colors hover:border-gold/70 hover:text-gold">
          + New project
        </button>
      </div>

      {/* editor */}
      {project ? (
        <ProjectForm
          key={index}
          c={c}
          p={project}
          set={(fn) => edit((d) => fn(d.projects[index], d))}
          onDuplicate={() => {
            const id = uniqueId(c, `${project.id}-copy`)
            edit((d) => void d.projects.splice(index + 1, 0, { ...structuredClone(project), id, title: `${project.title} (copy)` }))
            setSel(index + 1)
          }}
          onDelete={() => {
            if (!window.confirm(`Delete “${project.title || 'this project'}”? Journey and skill links to it are removed too. You can undo this.`)) return
            edit((d) => {
              d.projects.splice(index, 1)
              relink(d, project.id, null)
            })
            setSel(Math.max(0, Math.min(index, c.projects.length - 2)))
          }}
          issues={issues.filter((x) => x.target === project.id)}
        />
      ) : (
        <div className="grid place-items-center rounded-[4px] border border-dashed border-line p-16 text-center">
          <p className="text-[14px] text-stone">No project selected.</p>
          <button type="button" onClick={add} className={`${btn.primary} mt-4`}>
            Create a project
          </button>
        </div>
      )}
    </div>
  )
}

interface FormProps {
  c: Content
  p: Project
  set: (fn: (p: Project, d: Content) => void) => void
  onDuplicate: () => void
  onDelete: () => void
  issues: Issue[]
}

function ProjectForm({ c, p, set, onDuplicate, onDelete, issues }: FormProps) {
  // a brand-new project follows its title until the id is edited by hand
  const [autoId, setAutoId] = useState(p.id.startsWith('new-project'))
  const setId = (raw: string) => {
    const id = raw
    const old = p.id
    set((x, d) => {
      x.id = id
      relink(d, old, id)
    })
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold/80">Editing project</p>
          <h2 className="t-display mt-1 truncate text-[clamp(28px,3vw,40px)] leading-none text-ivory">{p.title || 'Untitled project'}</h2>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onDuplicate} className={btn.ghost}>Duplicate</button>
          <button type="button" onClick={onDelete} className={btn.danger}>Delete</button>
        </div>
      </div>

      {issues.length ? (
        <ul className="rounded-[4px] border border-crimson/40 bg-crimson/10 px-4 py-3 text-[13px] text-[#ffb3ab]">
          {issues.map((x) => (
            <li key={x.message}>· {x.message.replace(/^[^:]+:\s*/, '')}</li>
          ))}
        </ul>
      ) : null}

      <Panel title="Basics" description="What appears on the orbit card and at the top of the project page.">
        <Grid>
          <Text
            label="Title"
            value={p.title}
            onChange={(title) => {
              set((x) => void (x.title = title))
              if (autoId) {
                const id = uniqueId(c, slugify(title) || 'new-project', p.id)
                if (id !== p.id) setId(id)
              }
            }}
          />
          <Field label="URL id" hint="Lowercase, numbers and dashes. Links in Journey and Capabilities follow renames.">
            <input
              value={p.id}
              onChange={(e) => {
                setAutoId(false)
                setId(e.target.value.toLowerCase().replace(/\s+/g, '-'))
              }}
              className={`${inputCls} font-mono text-[13px]`}
            />
          </Field>
        </Grid>
        <Text label="One-line summary" max={90} value={p.summary} hint="Shown on the orbit card and in the hover caption." onChange={(v) => set((x) => void (x.summary = v))} />
        <Grid>
          <Text label="Category" value={p.category} placeholder="Development / Civic Technology" onChange={(v) => set((x) => void (x.category = v))} />
          <Text label="Tagline" nullable value={p.tagline} onChange={(v) => set((x) => void (x.tagline = orNull(v)))} />
        </Grid>
        <Grid>
          <Text label="Year" nullable value={p.year} placeholder="2026" onChange={(v) => set((x) => void (x.year = orNull(v)))} />
          <Text label="Context" nullable value={p.context} placeholder="Hackathon · track" onChange={(v) => set((x) => void (x.context = orNull(v)))} />
        </Grid>
        <Chips label="Disciplines" hint="Drives the discipline filter in the Work section." value={p.disciplines} options={DISCIPLINES.filter((x) => x.id !== 'all') as { id: Project['disciplines'][number]; label: string }[]} onChange={(v) => set((x) => void (x.disciplines = v))} />
      </Panel>

      <Panel title="Look" description="The accent tints the card glow and the concept cover. The first screenshot replaces the cover once added.">
        <div className="grid gap-5 @lg:grid-cols-[minmax(0,1fr)_220px]">
          <div className="grid gap-5">
            <Color label="Accent colour" value={p.accent} onChange={(v) => set((x) => void (x.accent = v))} />
            <Select label="Concept cover" value={p.media.cover} options={COVER_STYLES} onChange={(v) => set((x) => void (x.media.cover = v))} />
          </div>
          <div className="overflow-hidden rounded-[3px] border border-line">
            <CoverArt project={p} className="aspect-[16/10] w-full" />
          </div>
        </div>
      </Panel>

      <Panel title="Tools" description="Each tool's group feeds the technology filter. A tool named exactly like a skill links this project to that skill.">
        <TechEditor value={p.tech} onChange={(v) => set((x) => void (x.tech = v))} />
      </Panel>

      <Panel title="Story" description="The long-form project page. Empty fields show a “to add” marker.">
        <Area label="Overview" nullable rows={3} value={p.overview} onChange={(v) => set((x) => void (x.overview = orNull(v)))} />
        <Area label="Description" nullable rows={4} value={p.description} onChange={(v) => set((x) => void (x.description = orNull(v)))} />
        <Grid>
          <Area label="The problem" nullable rows={4} value={p.problem} onChange={(v) => set((x) => void (x.problem = orNull(v)))} />
          <Area label="The solution" nullable rows={4} value={p.solution} onChange={(v) => set((x) => void (x.solution = orNull(v)))} />
        </Grid>
        <Area label="Your role & contribution" nullable rows={2} value={p.role} onChange={(v) => set((x) => void (x.role = orNull(v)))} />
        <Lines label="Key features" rows={4} value={p.features} onChange={(v) => set((x) => void (x.features = v))} />
        <Area label="Honest note" nullable rows={2} hint="Optional caveat, e.g. “The prototype is a controlled simulation.”" value={p.note} onChange={(v) => set((x) => void (x.note = orNull(v)))} />
      </Panel>

      <Panel title="Links">
        <Grid>
          <Text label="GitHub" type="url" nullable placeholder="https://github.com/…" value={p.links.github} onChange={(v) => set((x) => void (x.links.github = orNull(v.trim())))} />
          <Text label="Live site" type="url" nullable placeholder="https://" value={p.links.live} onChange={(v) => set((x) => void (x.links.live = orNull(v.trim())))} />
        </Grid>
      </Panel>

      <Panel title="Screenshots" description="The first image becomes the cover on the project page and in the admin list. Images are resized to 2000px and saved as WebP.">
        <Gallery label="Images" value={p.media.screenshots} onChange={(v) => set((x) => void (x.media.screenshots = v))} />
      </Panel>
    </div>
  )
}

function TechEditor({ value, onChange }: { value: TechItem[]; onChange: (v: TechItem[]) => void }) {
  const groups = TECH_FILTERS.filter((t) => t.id !== 'all') as { id: TechItem['group']; label: string }[]
  const guess = (label: string): TechItem['group'] => groups.find((g) => g.label.toLowerCase() === label.trim().toLowerCase())?.id ?? 'other'
  return (
    <div className="grid gap-2">
      {value.map((t, i) => (
        <div key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(96px,150px)_auto] items-center gap-2">
          <input
            aria-label={`Tool ${i + 1}`}
            value={t.label}
            placeholder="Tool name"
            onChange={(e) => {
              const label = e.target.value
              onChange(value.map((x, j) => (j === i ? { label, group: x.group === 'other' || x.group === guess(x.label) ? guess(label) : x.group } : x)))
            }}
            className={inputCls}
          />
          <select aria-label={`Filter group for ${t.label || 'tool'}`} value={t.group} onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, group: e.target.value as TechItem['group'] } : x)))} className={`${inputCls} cursor-pointer`}>
            {groups.map((g) => (
              <option key={g.id} value={g.id} className="bg-ink-2">{g.label}</option>
            ))}
          </select>
          <span className="flex">
            <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => { const n = [...value]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; onChange(n) }} className={btn.icon}>↑</button>
            <button type="button" aria-label={`Remove ${t.label || 'tool'}`} onClick={() => onChange(value.filter((_, j) => j !== i))} className={`${btn.icon} hover:text-[#ff8f84]`}>×</button>
          </span>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...value, { label: '', group: 'other' }])} className="mt-1 justify-self-start text-[13px] text-stone hover:text-gold">
        + Add a tool
      </button>
    </div>
  )
}
