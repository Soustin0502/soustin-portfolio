import type { Content, Milestone, SocialLink } from '../content/types'
import { SOCIAL_PLATFORMS } from '../content/options'
import type { Edit } from './store'
import { Area, Chips, Grid, ImageInput, Lines, List, Panel, Select, Tags, Text, Toggle } from './fields'
import { seoHints, slugify } from './validate'

export interface EditorProps {
  c: Content
  edit: Edit
}

const orNull = (v: string) => (v.trim() ? v : null)

/* ─────────────────────────────── Identity ─────────────────────────────── */

export function IdentityEditor({ c, edit }: EditorProps) {
  return (
    <>
      <Panel title="Name" description="Used in the navigation, hero title, footer and search results. Email and social handles are edited under Contact.">
        <Text label="Full name" value={c.site.name} onChange={(v) => edit((d) => void (d.site.name = v))} />
        <Grid>
          <Text label="First name (hero line 1)" value={c.site.firstName} onChange={(v) => edit((d) => void (d.site.firstName = v))} />
          <Text label="Last name (hero line 2)" value={c.site.lastName} onChange={(v) => edit((d) => void (d.site.lastName = v))} />
        </Grid>
        <Lines label="Descriptor" hint="Shown above the hero name and in the menu, e.g. Creative Developer. One per line." value={c.site.descriptor} onChange={(v) => edit((d) => void (d.site.descriptor = v))} />
        <Lines label="Role line" hint="The line under the About headline. One phrase per line." value={c.site.roleLine} onChange={(v) => edit((d) => void (d.site.roleLine = v))} />
      </Panel>

      <Panel title="Quick facts" description="Short label/value pairs shown at the bottom of the hero and under the About photo. Verified facts only.">
        <List
          items={c.site.details}
          onChange={(v) => edit((d) => void (d.site.details = v))}
          make={() => ({ label: '', value: '' })}
          title={(x) => [x.label, x.value].filter(Boolean).join(' — ')}
          addLabel="Add a fact"
          collapsible={false}
          render={(x, set) => (
            <Grid>
              <Text label="Label" value={x.label} placeholder="Studying" onChange={(label) => set({ label })} />
              <Text label="Value" value={x.value} placeholder="Computer Science" onChange={(value) => set({ value })} />
            </Grid>
          )}
        />
      </Panel>

    </>
  )
}

/* ─────────────────────────────── Hero ─────────────────────────────── */

export function HeroEditor({ c, edit }: EditorProps) {
  const st = c.site.statement
  return (
    <>
      <Panel title="Statement" description="The stacked statement on the right of the hero: lead lines, a small bridge line, then the focus lines.">
        <Grid>
          <Lines label="Lead lines" value={st.lead} onChange={(v) => edit((d) => void (d.site.statement.lead = v))} />
          <Lines label="Focus lines" value={st.focus} onChange={(v) => edit((d) => void (d.site.statement.focus = v))} />
        </Grid>
        <Text label="Bridge" value={st.bridge} onChange={(v) => edit((d) => void (d.site.statement.bridge = v))} />
      </Panel>
      <Panel title="Introduction & action">
        <Area label="Intro paragraph" rows={3} max={160} value={c.site.intro} onChange={(v) => edit((d) => void (d.site.intro = v))} />
        <Text label="Button label" value={c.site.heroCta} hint="Scrolls to the Work section." onChange={(v) => edit((d) => void (d.site.heroCta = v))} />
      </Panel>
      <Panel title="Portrait" description="The hero portrait is a hand-processed cutout fitted to the halo, so the image itself is replaced by re-running scripts/process-portrait.py. Its description is editable.">
        <Area label="Portrait description" rows={2} hint="Read aloud by screen readers and shown if the image can't load." value={c.site.portraitAlt} onChange={(v) => edit((d) => void (d.site.portraitAlt = v))} />
      </Panel>
    </>
  )
}

/* ─────────────────────────────── About ─────────────────────────────── */

export function AboutEditor({ c, edit }: EditorProps) {
  return (
    <>
      <Panel title="Headline">
        <Text label="Kicker" value={c.about.kicker} hint="Small label to the right of the section marker." onChange={(v) => edit((d) => void (d.about.kicker = v))} />
        <Lines label="Headline" rows={4} value={c.about.headline} hint="One line per row — the big type keeps these breaks." onChange={(v) => edit((d) => void (d.about.headline = v))} />
        <Area label="Pull quote" rows={3} value={c.about.pull} hint="Words light up one by one as the visitor scrolls." onChange={(v) => edit((d) => void (d.about.pull = v))} />
      </Panel>
      <Panel title="Photo">
        <ImageInput label="About photo" value={c.about.photo} hint="Portrait orientation works best (about 3:4)." onChange={(v) => edit((d) => void (d.about.photo = v))} />
        <Grid>
          <Text label="Caption" value={c.about.photoCaption} onChange={(v) => edit((d) => void (d.about.photoCaption = v))} />
          <Text label="Description (alt text)" value={c.about.photoAlt} hint="For screen readers." onChange={(v) => edit((d) => void (d.about.photoAlt = v))} />
        </Grid>
      </Panel>
      <Panel title="Scrolling word band" description="The oversized words that drift between About and Work.">
        <Lines label="Words" value={c.band} hint="One per line. Leave empty to reuse the descriptor from Identity." onChange={(v) => edit((d) => void (d.band = v))} />
      </Panel>
      <Panel title="Story blocks" description="The short titled paragraphs beside the photo.">
        <List
          items={c.about.blocks}
          onChange={(v) => edit((d) => void (d.about.blocks = v))}
          make={() => ({ title: '', body: '' })}
          title={(b) => b.title}
          addLabel="Add a block"
          render={(b, set) => (
            <>
              <Text label="Title" value={b.title} onChange={(title) => set({ title })} />
              <Area label="Text" rows={4} value={b.body} onChange={(body) => set({ body })} />
            </>
          )}
        />
      </Panel>
    </>
  )
}

/* ─────────────────────────────── Work ─────────────────────────────── */

export function WorkEditor({ c, edit }: EditorProps) {
  return (
    <>
    <Panel title="Work section copy" description="Projects themselves are edited under Projects.">
      <Lines label="Heading" value={c.work.title} hint="One line per row. The last line is gold." onChange={(v) => edit((d) => void (d.work.title = v))} />
      <Area label="Caption — desktop" rows={2} value={c.work.caption} onChange={(v) => edit((d) => void (d.work.caption = v))} />
      <Area label="Caption — phones & tablets" rows={2} value={c.work.captionTouch} onChange={(v) => edit((d) => void (d.work.captionTouch = v))} />
    </Panel>
    <Panel title="Around the wheel" description="Filter names, the project counter and the message shown when filters match nothing.">
      <Grid>
        <Text label="Discipline filter" value={c.labels.filterDiscipline} onChange={(v) => edit((d) => void (d.labels.filterDiscipline = v))} />
        <Text label="Technology filter" value={c.labels.filterTech} onChange={(v) => edit((d) => void (d.labels.filterTech = v))} />
      </Grid>
      <Grid>
        <Text label="Counter text" value={c.labels.workCount} hint="Follows the number, e.g. “04 / 04 projects in orbit”." onChange={(v) => edit((d) => void (d.labels.workCount = v))} />
        <Text label="Desktop hint" value={c.labels.workHint} onChange={(v) => edit((d) => void (d.labels.workHint = v))} />
      </Grid>
      <Grid cols={3}>
        <Text label="No-results title" value={c.labels.workEmptyTitle} onChange={(v) => edit((d) => void (d.labels.workEmptyTitle = v))} />
        <Text label="No-results text" value={c.labels.workEmptyBody} onChange={(v) => edit((d) => void (d.labels.workEmptyBody = v))} />
        <Text label="Reset button" value={c.labels.workEmptyReset} onChange={(v) => edit((d) => void (d.labels.workEmptyReset = v))} />
      </Grid>
    </Panel>
    <Panel title="Project page headings" description="The headings used on every project's full page.">
      <Grid cols={3}>
        <Text label="Overview" value={c.labels.projectOverview} onChange={(v) => edit((d) => void (d.labels.projectOverview = v))} />
        <Text label="Problem section" value={c.labels.projectProblemSection} onChange={(v) => edit((d) => void (d.labels.projectProblemSection = v))} />
        <Text label="Problem" value={c.labels.projectProblem} onChange={(v) => edit((d) => void (d.labels.projectProblem = v))} />
        <Text label="Approach" value={c.labels.projectApproach} onChange={(v) => edit((d) => void (d.labels.projectApproach = v))} />
        <Text label="Features" value={c.labels.projectFeatures} onChange={(v) => edit((d) => void (d.labels.projectFeatures = v))} />
        <Text label="Media" value={c.labels.projectMedia} onChange={(v) => edit((d) => void (d.labels.projectMedia = v))} />
        <Text label="Category" value={c.labels.projectCategory} onChange={(v) => edit((d) => void (d.labels.projectCategory = v))} />
        <Text label="Technologies" value={c.labels.projectTech} onChange={(v) => edit((d) => void (d.labels.projectTech = v))} />
        <Text label="Role" value={c.labels.projectRole} onChange={(v) => edit((d) => void (d.labels.projectRole = v))} />
        <Text label="Links" value={c.labels.projectLinks} onChange={(v) => edit((d) => void (d.labels.projectLinks = v))} />
        <Text label="GitHub link text" value={c.labels.projectGithub} onChange={(v) => edit((d) => void (d.labels.projectGithub = v))} />
        <Text label="Live link text" value={c.labels.projectLive} onChange={(v) => edit((d) => void (d.labels.projectLive = v))} />
      </Grid>
      <Text label="Next-project label" value={c.labels.projectNext} onChange={(v) => edit((d) => void (d.labels.projectNext = v))} />
    </Panel>
    </>
  )
}

/* ─────────────────────────────── Capabilities ─────────────────────────────── */

export function CapabilitiesEditor({ c, edit }: EditorProps) {
  const evidenceOptions = [{ id: 'site', label: 'This website' }, ...c.projects.map((p) => ({ id: p.id, label: p.title }))]
  return (
    <>
      <Panel title="Heading">
        <Lines label="Heading" value={c.capabilities.title} hint="One line per row. The last line is gold." onChange={(v) => edit((d) => void (d.capabilities.title = v))} />
        <Area label="Intro" rows={2} value={c.capabilities.intro} onChange={(v) => edit((d) => void (d.capabilities.intro = v))} />
        <Text label="Note under “This website”" value={c.labels.capabilitiesSite} onChange={(v) => edit((d) => void (d.labels.capabilitiesSite = v))} />
      </Panel>
      <Panel
        title="Skill groups"
        description="Each skill links to the work that proves it. Projects whose tools include the skill's exact name are linked automatically (and projects with a GitHub link count for “GitHub”) — pick anything extra below."
      >
        <List
          items={c.capabilities.groups}
          onChange={(v) => edit((d) => void (d.capabilities.groups = v))}
          make={() => ({ id: `group-${Date.now().toString(36)}`, title: '', note: '', items: [] })}
          title={(g) => `${g.title}${g.items.length ? ` · ${g.items.length} skills` : ''}`}
          addLabel="Add a group"
          render={(g, set) => (
            <>
              <Grid>
                <Text label="Group title" value={g.title} onChange={(title) => set({ title })} />
                <Text label="Note" value={g.note} onChange={(note) => set({ note })} />
              </Grid>
              <List
                items={g.items}
                onChange={(items) => set({ items })}
                make={() => ({ label: '', evidence: [] })}
                title={(s) => `${s.label}${s.evidence.length ? `  ·  +${s.evidence.length} linked` : ''}`}
                addLabel="Add a skill"
                render={(s, setS) => (
                  <>
                    <Text label="Skill" value={s.label} onChange={(label) => setS({ label })} />
                    <Chips label="Also seen in" value={s.evidence} options={evidenceOptions} onChange={(evidence) => setS({ evidence })} />
                  </>
                )}
              />
            </>
          )}
        />
      </Panel>
    </>
  )
}

/* ─────────────────────────────── Journey ─────────────────────────────── */

export function JourneyEditor({ c, edit }: EditorProps) {
  const projectOptions = [{ id: '', label: '— None —' }, ...c.projects.map((p) => ({ id: p.id, label: p.title }))]
  return (
    <>
      <Panel title="Heading">
        <Lines label="Heading" value={c.journey.title} hint="One line per row. The last line is red." onChange={(v) => edit((d) => void (d.journey.title = v))} />
        <Grid>
          <Text label="Aside" value={c.journey.aside} onChange={(v) => edit((d) => void (d.journey.aside = v))} />
          <Area label="Intro" rows={2} value={c.journey.intro} onChange={(v) => edit((d) => void (d.journey.intro = v))} />
        </Grid>
      </Panel>
      <Panel title="Milestones" description="Shown in this order on the timeline. Empty date, context or text shows a “to add” marker.">
        <List<Milestone>
          items={c.journey.items}
          onChange={(v) => edit((d) => void (d.journey.items = v))}
          make={() => ({ id: `milestone-${Date.now().toString(36)}`, title: '', context: null, date: null, body: null, tags: [] })}
          title={(m) => `${m.title}${m.date ? ` · ${m.date}` : ''}`}
          addLabel="Add a milestone"
          render={(m, set) => (
            <>
              <Text
                label="Title"
                value={m.title}
                onChange={(title) => set(m.id.startsWith('milestone-') && slugify(title) && !c.journey.items.some((x) => x.id === slugify(title)) ? { title, id: slugify(title) } : { title })}
              />
              <Grid>
                <Text label="Date" nullable value={m.date} placeholder="2026" onChange={(v) => set({ date: orNull(v) })} />
                <Text label="Role or context" nullable value={m.context} onChange={(v) => set({ context: orNull(v) })} />
              </Grid>
              <Area label="What happened" nullable rows={3} value={m.body} onChange={(v) => set({ body: orNull(v) })} />
              <Grid>
                <Tags label="Tags" value={m.tags} onChange={(tags) => set({ tags })} />
                <Select label="Linked project" value={m.projectId ?? ''} options={projectOptions} hint="Adds a “View project” button." onChange={(v) => set({ projectId: v || undefined })} />
              </Grid>
            </>
          )}
        />
      </Panel>
    </>
  )
}

/* ─────────────────────────────── Contact ─────────────────────────────── */

export function ContactEditor({ c, edit }: EditorProps) {
  return (
    <>
      <Panel title="Email & social links" description="The email powers the main “Start a conversation” button. Social links appear in the Contact section and the menu. Add, remove or reorder them; the handle is optional and shows as @handle.">
        <Text label="Email" type="email" nullable value={c.site.email} onChange={(v) => edit((d) => void (d.site.email = orNull(v.trim())))} />
        <List<SocialLink>
          items={c.site.socials}
          onChange={(v) => edit((d) => void (d.site.socials = v))}
          make={() => ({ id: 'website', label: 'Website', handle: null, url: null })}
          title={(s) => `${s.label}${s.handle ? ` · @${s.handle}` : ''}`}
          addLabel="Add a social link"
          render={(s, set) => (
            <>
              <Grid>
                <Select
                  label="Platform"
                  value={s.id}
                  options={SOCIAL_PLATFORMS}
                  onChange={(id) => set({ id, label: SOCIAL_PLATFORMS.find((p) => p.id === id)?.label ?? s.label })}
                />
                <Text label="Label" value={s.label} onChange={(label) => set({ label })} />
              </Grid>
              <Grid>
                <Text label="URL" type="url" nullable value={s.url} placeholder="https://" onChange={(v) => set({ url: orNull(v.trim()) })} />
                <Text label="Handle" value={s.handle} placeholder="without the @" hint="Optional — shown next to the link." onChange={(v) => set({ handle: orNull(v.replace(/^@/, '').trim()) })} />
              </Grid>
            </>
          )}
        />
      </Panel>
    <Panel title="Closing statement">
      <Lines label="Headline" rows={4} value={c.contact.title} hint="One line per row: the first is bright, the last glows red, the rest are muted." onChange={(v) => edit((d) => void (d.contact.title = v))} />
      <Grid>
        <Text label="Button label" value={c.contact.primaryLabel} onChange={(v) => edit((d) => void (d.contact.primaryLabel = v))} />
        <Text label="Aside" value={c.contact.aside} onChange={(v) => edit((d) => void (d.contact.aside = v))} />
      </Grid>
      <Text label="Footer credit" value={c.contact.credit} onChange={(v) => edit((d) => void (d.contact.credit = v))} />
    </Panel>
    <Panel title="Small labels">
      <Grid>
        <Text label="Above the button" value={c.labels.contactSayHello} onChange={(v) => edit((d) => void (d.labels.contactSayHello = v))} />
        <Text label="Above the social links" value={c.labels.contactElsewhere} onChange={(v) => edit((d) => void (d.labels.contactElsewhere = v))} />
      </Grid>
      <Grid>
        <Text label="Button text without an email" value={c.labels.contactGithubFallback} hint="Used only if the email is left empty." onChange={(v) => edit((d) => void (d.labels.contactGithubFallback = v))} />
        <Text label="Back-to-top link" value={c.labels.contactBackToTop} onChange={(v) => edit((d) => void (d.labels.contactBackToTop = v))} />
      </Grid>
    </Panel>
    </>
  )
}

/* ─────────────────────────────── Navigation ─────────────────────────────── */

export function NavigationEditor({ c, edit }: EditorProps) {
  return (
    <Panel title="Sections & navigation" description="Section order is part of the design, so it is fixed. Rename sections and choose which appear in the top navigation; numbering updates itself.">
      <div className="grid gap-2">
        {c.sections.map((s, i) => (
          <div key={s.id} className="grid grid-cols-[40px_1fr_auto] items-center gap-4 rounded-[3px] border border-line bg-ink/30 px-3 py-2.5">
            <span className="t-num text-[12px] text-gold">{String(i).padStart(2, '0')}</span>
            <input
              aria-label={`${s.id} label`}
              value={s.label}
              onChange={(e) => edit((d) => void (d.sections[i].label = e.target.value))}
              className="min-w-0 bg-transparent text-[15px] text-ivory outline-none focus:text-glow"
            />
            {s.id === 'top' ? (
              <span className="text-[11px] text-stone">Hero · not in nav</span>
            ) : (
              <label className="flex cursor-pointer items-center gap-2 text-[12px] text-stone">
                <input type="checkbox" checked={s.inNav} onChange={(e) => edit((d) => void (d.sections[i].inNav = e.target.checked))} className="accent-[#ffb347]" />
                In nav
              </label>
            )}
          </div>
        ))}
      </div>
    </Panel>
  )
}

/* ─────────────────────────────── SEO ─────────────────────────────── */

export function SeoEditor({ c, edit }: EditorProps) {
  const hints = seoHints(c)
  return (
    <>
      <Panel title="Search & sharing" description="Written into the page head at build time.">
        <Text label="Page title" max={65} value={c.seo.title} onChange={(v) => edit((d) => void (d.seo.title = v))} />
        <Area label="Search description" rows={3} max={160} value={c.seo.description} onChange={(v) => edit((d) => void (d.seo.description = v))} />
        <Area label="Share description" rows={2} max={120} hint="Used by link previews (WhatsApp, LinkedIn, X)." value={c.seo.shareDescription} onChange={(v) => edit((d) => void (d.seo.shareDescription = v))} />
        <Text label="Live site address" type="url" value={c.seo.siteUrl} placeholder="https://soustin0502.github.io/soustin-portfolio/" hint="Used for the canonical link and to make the share image work in link previews." onChange={(v) => edit((d) => void (d.seo.siteUrl = v.trim()))} />
        <ImageInput label="Share image" value={c.seo.image} hint="Shown in link previews. Use 1200 × 630." onChange={(v) => edit((d) => void (d.seo.image = v))} />
      </Panel>
      <Panel title="Preview">
        <div className="rounded-[4px] bg-[#f8f6f2] p-5 font-[Arial,sans-serif]">
          <p className="text-[12px] text-[#4d5156]">{typeof window !== 'undefined' ? window.location.host : 'yoursite.com'}</p>
          <p className="mt-1 truncate text-[19px] leading-tight text-[#1a0dab]">{c.seo.title || 'Page title'}</p>
          <p className="mt-1 line-clamp-2 text-[13.5px] leading-snug text-[#4d5156]">{c.seo.description || 'Search description'}</p>
        </div>
        {hints.length ? (
          <ul className="grid gap-1.5 text-[12.5px] text-glow/90">
            {hints.map((h) => (
              <li key={h}>· {h}</li>
            ))}
          </ul>
        ) : null}
      </Panel>
    </>
  )
}

/* ─────────────────────────────── Settings ─────────────────────────────── */

export function SettingsPanel({ c, edit }: EditorProps) {
  return (
    <Panel title="Site settings">
      <Toggle
        label="Show “to add” placeholders"
        checked={c.settings.showPlaceholders}
        hint="Dashed markers for missing facts (role, dates, links, screenshots). Helpful while filling things in — switch off before sharing the site widely; missing items are then simply hidden."
        onChange={(v) => edit((d) => void (d.settings.showPlaceholders = v))}
      />
    </Panel>
  )
}
