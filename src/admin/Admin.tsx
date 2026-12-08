import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Content } from '../content/types'
import { mergeContent } from '../content/merge'
import { BASE, asset } from '../lib/asset'
import { CONTENT_PATH, detectLocal, github, githubReady, loadGitHubConfig, loadPublished, local, prepareImage, saveGitHubConfig, type GitHubConfig } from './backend'
import { DIRTY_KEY, DRAFT_KEY, useContentHistory } from './store'
import { validate, type TabId } from './validate'
import { AdminContext, btn } from './fields'
import { AboutEditor, CapabilitiesEditor, ContactEditor, HeroEditor, IdentityEditor, JourneyEditor, NavigationEditor, SeoEditor, WorkEditor } from './editors'
import { ProjectsEditor } from './ProjectsEditor'
import { PublishEditor, type Mode } from './Publish'

const TABS: { id: TabId; label: string; group: 'Pages' | 'Site'; section: string; blurb: string }[] = [
  { id: 'identity', label: 'Identity', group: 'Pages', section: 'top', blurb: 'Name, descriptor and quick facts. Email and social handles are under Contact.' },
  { id: 'hero', label: 'Hero', group: 'Pages', section: 'top', blurb: 'The opening statement and call to action.' },
  { id: 'about', label: 'About', group: 'Pages', section: 'about', blurb: 'Headline, quote, photo, story and the scrolling word band.' },
  { id: 'work', label: 'Work', group: 'Pages', section: 'work', blurb: 'Heading, captions, filter labels and the project page headings.' },
  { id: 'projects', label: 'Projects', group: 'Pages', section: 'work', blurb: 'Add, edit and order the projects in the wheel.' },
  { id: 'capabilities', label: 'Capabilities', group: 'Pages', section: 'capabilities', blurb: 'Skill groups and the work that proves them.' },
  { id: 'journey', label: 'Journey', group: 'Pages', section: 'journey', blurb: 'Milestones on the timeline.' },
  { id: 'contact', label: 'Contact', group: 'Pages', section: 'contact', blurb: 'Email, social handles, the closing statement and footer.' },
  { id: 'navigation', label: 'Navigation', group: 'Site', section: 'top', blurb: 'Section names and the top navigation.' },
  { id: 'seo', label: 'Search & sharing', group: 'Site', section: 'top', blurb: 'Page title and link previews.' },
  { id: 'publish', label: 'Publish & settings', group: 'Site', section: 'top', blurb: 'Where saves go, placeholders and backups.' },
]

const DEVICES = { desktop: [1440, 900], tablet: [820, 1180], mobile: [390, 844] } as const
type Device = keyof typeof DEVICES

const isTyping = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))

export function Admin() {
  const { content: c, edit, reset, undo, redo, canUndo, canRedo } = useContentHistory()
  const [mode, setMode] = useState<Mode | null>(null)
  const [cfg, setCfg] = useState<GitHubConfig>(loadGitHubConfig)
  const [saved, setSaved] = useState('')
  const [sha, setSha] = useState<string | undefined>()
  const [tab, setTab] = useState<TabId>(() => (sessionStorage.getItem('sr-admin-tab') as TabId) || 'projects')
  const [status, setStatus] = useState<{ tone: 'ok' | 'error' | 'info'; text: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [restored, setRestored] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(() => window.innerWidth >= 1280)
  const [device, setDevice] = useState<Device>('desktop')
  const [issuesOpen, setIssuesOpen] = useState(false)
  const [focusProject, setFocusProject] = useState<string | undefined>()
  const localImages = useRef(new Map<string, string>())

  const json = useMemo(() => (c ? JSON.stringify(c) : ''), [c])
  const dirty = Boolean(c) && json !== saved
  const issues = useMemo(() => (c ? validate(c) : []), [c])

  /* ── initial load ── */
  const adopt = useCallback(
    (source: Content) => {
      const s = JSON.stringify(source)
      setSaved(s)
      const draft = localStorage.getItem(DRAFT_KEY)
      if (localStorage.getItem(DIRTY_KEY) === '1' && draft && draft !== s) {
        try {
          reset(mergeContent(source, JSON.parse(draft)))
          setRestored(true)
          return
        } catch {
          /* fall through */
        }
      }
      reset(source)
    },
    [reset],
  )

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        if (await detectLocal()) {
          const source = await local.load()
          if (!alive) return
          setMode('local')
          return adopt(source)
        }
        const conf = loadGitHubConfig()
        if (githubReady(conf)) {
          try {
            const r = await github.load(conf)
            if (r && alive) {
              setSha(r.sha)
              setMode('github')
              return adopt(r.content)
            }
          } catch (e) {
            setStatus({ tone: 'error', text: `GitHub: ${e instanceof Error ? e.message : 'could not connect'}` })
          }
        }
        const source = await loadPublished()
        if (!alive) return
        setMode('readonly')
        adopt(source)
      } catch (e) {
        setLoadError(e instanceof Error ? e.message : 'Could not load the site content.')
      }
    })()
    return () => {
      alive = false
    }
  }, [adopt])

  /* ── draft for the preview + crash safety ── */
  useEffect(() => {
    if (!c) return
    try {
      localStorage.setItem(DRAFT_KEY, json)
      localStorage.setItem(DIRTY_KEY, dirty ? '1' : '0')
    } catch {
      /* storage full — the preview simply shows the published content */
    }
  }, [c, json, dirty])

  useEffect(() => sessionStorage.setItem('sr-admin-tab', tab), [tab])

  /* ── preview ── */
  const [previewKey, setPreviewKey] = useState(0)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const section = TABS.find((t) => t.id === tab)?.section ?? 'top'
  useEffect(() => {
    if (!previewOpen || !autoRefresh || !json) return
    const id = window.setTimeout(() => setPreviewKey((k) => k + 1), 1100)
    return () => window.clearTimeout(id)
  }, [json, previewOpen, autoRefresh])

  /* ── save ── */
  const save = useCallback(async () => {
    if (!c || saving) return
    if (issues.length) {
      setIssuesOpen(true)
      setStatus({ tone: 'error', text: `Fix ${issues.length} issue${issues.length > 1 ? 's' : ''} before saving.` })
      return
    }
    if (mode === 'readonly') {
      setTab('publish')
      setStatus({ tone: 'info', text: 'Connect GitHub to publish, or download the content file as a backup.' })
      return
    }
    setSaving(true)
    setStatus({ tone: 'info', text: mode === 'github' ? 'Publishing to GitHub…' : 'Saving…' })
    try {
      if (mode === 'local') {
        await local.save(c)
        setStatus({ tone: 'ok', text: `Saved to ${CONTENT_PATH}` })
      } else {
        const latest = await github.sha(cfg, CONTENT_PATH)
        if (sha && latest && latest !== sha && !window.confirm('The content on GitHub changed since you opened the admin (another device or a code push). Publish anyway and overwrite it?')) {
          setStatus({ tone: 'info', text: 'Publishing cancelled.' })
          return
        }
        setSha(await github.save(cfg, c, latest, 'Update portfolio content via admin'))
        setStatus({ tone: 'ok', text: 'Published. The live site updates once your host finishes rebuilding (usually 1–2 min).' })
      }
      setSaved(json)
      setRestored(false)
      setPreviewKey((k) => k + 1)
    } catch (e) {
      setStatus({ tone: 'error', text: e instanceof Error ? e.message : 'Saving failed' })
    } finally {
      setSaving(false)
    }
  }, [c, saving, issues.length, mode, cfg, sha, json])

  /* ── keyboard ── */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey
      if (!mod) return
      const k = e.key.toLowerCase()
      if (k === 's') {
        e.preventDefault()
        save()
      } else if (k === 'z' && !isTyping(e.target)) {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
      } else if (k === 'y' && !isTyping(e.target)) {
        e.preventDefault()
        redo()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [save, undo, redo])

  /* ── uploads ── */
  const ctx = useMemo(() => {
    const target = mode === 'local' ? 'local' : mode === 'github' ? 'github' : null
    return {
      upload: target
        ? async (file: File) => {
            const { name, blob } = await prepareImage(file)
            const path = target === 'local' ? await local.upload(name, blob) : await github.upload(cfg, name, blob)
            localImages.current.set(path, URL.createObjectURL(blob))
            return path
          }
        : null,
      src: (p: string) => localImages.current.get(p) ?? asset(p),
      uploadHint: 'Uploading needs the local dev server or a GitHub connection (Publish & settings). You can still paste an image path.',
    }
  }, [mode, cfg])

  /* ── GitHub connection ── */
  const connect = async (next: GitHubConfig, remember: boolean) => {
    await github.verify(next)
    const r = await github.load(next)
    saveGitHubConfig(next, remember)
    setCfg(next)
    setMode('github')
    if (r) {
      setSha(r.sha)
      const s = JSON.stringify(r.content)
      if (dirty && !window.confirm('Connected. Keep your unsaved edits on top of the GitHub version? (Cancel loads the GitHub version.)')) reset(r.content)
      else if (!dirty) reset(r.content)
      setSaved(s)
      setStatus({ tone: 'ok', text: `Connected to ${next.owner}/${next.repo}.` })
    } else {
      setSha(undefined)
      setStatus({ tone: 'info', text: `Connected. ${CONTENT_PATH} doesn't exist on "${next.branch}" yet — your first publish creates it.` })
    }
  }
  const disconnect = () => {
    localStorage.removeItem('sr-admin-github')
    sessionStorage.removeItem('sr-admin-github')
    setCfg({ ...cfg, token: '' })
    setMode('readonly')
    setStatus({ tone: 'info', text: 'Disconnected. The token was removed from this browser.' })
  }

  /* ── render ── */
  if (loadError) return <Splash title="The admin couldn't load the site content" body={loadError} />
  if (!c || !mode) return <Splash title="Opening the studio…" />

  const active = TABS.find((t) => t.id === tab)!
  const tabIssues = (id: TabId) => issues.filter((i) => i.tab === id).length
  const editorProps = { c, edit }
  const editor: Record<TabId, ReactNode> = {
    identity: <IdentityEditor {...editorProps} />,
    hero: <HeroEditor {...editorProps} />,
    about: <AboutEditor {...editorProps} />,
    work: <WorkEditor {...editorProps} />,
    projects: <ProjectsEditor {...editorProps} issues={issues} focus={focusProject} key={focusProject} />,
    capabilities: <CapabilitiesEditor {...editorProps} />,
    journey: <JourneyEditor {...editorProps} />,
    contact: <ContactEditor {...editorProps} />,
    navigation: <NavigationEditor {...editorProps} />,
    seo: <SeoEditor {...editorProps} />,
    publish: (
      <PublishEditor
        {...editorProps}
        mode={mode}
        cfg={cfg}
        dirty={dirty}
        onConnect={connect}
        onDisconnect={disconnect}
        onImport={(next) => edit((d) => void Object.assign(d, next))}
        onDiscard={() => {
          reset(JSON.parse(saved))
          setRestored(false)
        }}
      />
    ),
  }

  const saveLabel = mode === 'github' ? 'Publish' : mode === 'local' ? 'Save' : 'Publish…'

  return (
    <AdminContext.Provider value={ctx}>
      <div className="flex h-[100dvh] flex-col bg-ink text-ivory">
        {/* ── top bar ── */}
        <header className="relative z-30 flex h-14 shrink-0 items-center gap-3 border-b border-line bg-ink-2/95 px-3 backdrop-blur sm:px-4">
          <a href={BASE} target="_blank" rel="noreferrer" className="flex items-center gap-2.5 pr-2" title="Open the live site">
            <span className="grid h-8 w-8 place-items-center rounded-full border border-gold/70 text-[12px] font-bold text-gold shadow-[0_0_14px_rgb(255_179_71/0.35)]">SR</span>
            <span className="t-condensed hidden text-[15px] tracking-[0.08em] text-ivory sm:inline">STUDIO</span>
          </a>
          <span
            className={`hidden rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] md:inline ${mode === 'readonly' ? 'border-line-strong text-stone' : 'border-gold/50 text-gold'}`}
            title={mode === 'github' ? `${cfg.owner}/${cfg.repo} · ${cfg.branch}` : undefined}
          >
            {mode === 'local' ? 'Local files' : mode === 'github' ? `GitHub · ${cfg.repo}` : 'Preview only'}
          </span>

          <p className="ml-1 hidden min-w-0 flex-1 truncate text-[12.5px] lg:block" role="status" aria-live="polite">
            {status ? (
              <span className={status.tone === 'error' ? 'text-[#ff8f84]' : status.tone === 'ok' ? 'text-[#9be3a8]' : 'text-stone'}>{status.text}</span>
            ) : dirty ? (
              <span className="text-glow">Unsaved changes</span>
            ) : (
              <span className="text-stone">All changes saved</span>
            )}
          </p>
          <span className="flex-1 lg:hidden" />

          <div className="flex items-center gap-1">
            <button type="button" onClick={undo} disabled={!canUndo} className={btn.icon} aria-label="Undo" title="Undo (Ctrl+Z)">↶</button>
            <button type="button" onClick={redo} disabled={!canRedo} className={btn.icon} aria-label="Redo" title="Redo (Ctrl+Shift+Z)">↷</button>
          </div>
          {issues.length ? (
            <div className="relative">
              <button type="button" onClick={() => setIssuesOpen((o) => !o)} aria-expanded={issuesOpen} className="rounded-full border border-crimson/60 bg-crimson/15 px-2.5 py-1 text-[11.5px] font-semibold text-[#ffb3ab]">
                {issues.length} to fix
              </button>
              {issuesOpen ? (
                <div className="absolute right-0 top-[calc(100%+8px)] w-[min(360px,86vw)] rounded-[4px] border border-line-strong bg-ink-2 p-2 shadow-2xl">
                  {issues.map((i, n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        setTab(i.tab)
                        if (i.target) setFocusProject(i.target)
                        setIssuesOpen(false)
                      }}
                      className="block w-full rounded-[3px] px-3 py-2 text-left text-[12.5px] text-ivory/90 hover:bg-ivory/5"
                    >
                      <span className="mr-2 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-gold/80">{TABS.find((t) => t.id === i.tab)?.label}</span>
                      {i.message}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
          <button type="button" onClick={() => setPreviewOpen((o) => !o)} aria-pressed={previewOpen} className={`${btn.ghost} max-sm:hidden`}>
            {previewOpen ? 'Hide preview' : 'Preview'}
          </button>
          <button type="button" onClick={save} disabled={saving || (!dirty && mode !== 'readonly')} className={btn.primary} aria-keyshortcuts="Control+S">
            {saving ? 'Saving…' : saveLabel}
          </button>
        </header>

        {restored ? (
          <div className="flex flex-wrap items-center gap-3 border-b border-gold/30 bg-gold/10 px-4 py-2 text-[12.5px] text-glow">
            Restored unsaved changes from your last visit.
            <button type="button" onClick={() => { reset(JSON.parse(saved)); setRestored(false) }} className="underline underline-offset-2 hover:text-ivory">
              Discard them
            </button>
            <button type="button" onClick={() => setRestored(false)} className="ml-auto text-stone hover:text-ivory" aria-label="Dismiss">×</button>
          </div>
        ) : null}
        {status && status.tone !== 'ok' ? (
          <p className="border-b border-line px-4 py-1.5 text-[12px] lg:hidden" role="status">
            <span className={status.tone === 'error' ? 'text-[#ff8f84]' : 'text-stone'}>{status.text}</span>
          </p>
        ) : null}

        <div className="flex min-h-0 flex-1">
          {/* ── sidebar ── */}
          <nav aria-label="Admin sections" className="hidden w-[214px] shrink-0 overflow-y-auto border-r border-line bg-ink-2/50 px-3 py-5 md:block">
            {(['Pages', 'Site'] as const).map((g) => (
              <div key={g} className="mb-6">
                <p className="mb-2 px-3 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-stone/70">{g}</p>
                {TABS.filter((t) => t.group === g).map((t) => {
                  const n = tabIssues(t.id)
                  const on = t.id === tab
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTab(t.id)}
                      aria-current={on ? 'page' : undefined}
                      className={`relative flex w-full items-center justify-between rounded-[3px] px-3 py-2 text-left text-[13.5px] transition-colors ${on ? 'bg-gold/10 text-ivory' : 'text-ivory/65 hover:bg-ivory/5 hover:text-ivory'}`}
                    >
                      {on ? <span aria-hidden="true" className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-gold shadow-[0_0_8px_rgb(255_179_71/0.8)]" /> : null}
                      {t.label}
                      {t.id === 'projects' ? <span className="t-num text-[11px] text-stone">{c.projects.length}</span> : null}
                      {n ? <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-crimson/80 px-1 text-[10px] font-bold text-ivory">{n}</span> : null}
                    </button>
                  )
                })}
              </div>
            ))}
            <div className="mt-8 border-t border-line px-3 pt-4 text-[11.5px] leading-relaxed text-stone/80">
              <p>Ctrl+S saves · Ctrl+Z undoes</p>
              <p className="mt-1">Unsaved edits are kept in this browser.</p>
            </div>
          </nav>

          {/* ── editor ── */}
          <main className="min-w-0 flex-1 overflow-y-auto">
            {/* compact tab bar */}
            <div className="sticky top-0 z-20 flex gap-1 overflow-x-auto border-b border-line bg-ink/95 px-3 py-2 backdrop-blur md:hidden">
              {TABS.map((t) => (
                <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`shrink-0 rounded-full px-3 py-1.5 text-[12.5px] ${t.id === tab ? 'bg-gold text-ink' : 'text-ivory/70'}`}>
                  {t.label}
                  {tabIssues(t.id) ? ' •' : ''}
                </button>
              ))}
            </div>
            <div className={`@container mx-auto grid gap-5 px-4 py-7 sm:px-7 ${tab === 'projects' ? 'max-w-[1180px]' : 'max-w-[860px]'}`}>
              <div className="mb-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold/80">{active.group}</p>
                <h1 className="t-display mt-1 text-[clamp(34px,4vw,52px)] leading-[0.95] text-ivory">{active.label}</h1>
                <p className="mt-2 text-[13.5px] text-stone">{active.blurb}</p>
              </div>
              {editor[tab]}
              <div className="h-10" />
            </div>
          </main>

          {/* ── preview ── */}
          {previewOpen ? (
            <Preview
              src={`${BASE}?preview#${section}`}
              refreshKey={previewKey}
              device={device}
              onDevice={setDevice}
              auto={autoRefresh}
              onAuto={setAutoRefresh}
              onRefresh={() => setPreviewKey((k) => k + 1)}
              onClose={() => setPreviewOpen(false)}
            />
          ) : null}
        </div>
      </div>
    </AdminContext.Provider>
  )
}

function Preview({ src, refreshKey, device, onDevice, auto, onAuto, onRefresh, onClose }: {
  src: string
  refreshKey: number
  device: Device
  onDevice: (d: Device) => void
  auto: boolean
  onAuto: (v: boolean) => void
  onRefresh: () => void
  onClose: () => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 600, h: 800 })
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  // a real screen shape, scaled to fit the pane
  const [vw, vh] = DEVICES[device]
  const scale = Math.min(1, size.w / vw, size.h / vh)
  return (
    <aside aria-label="Live preview" className="fixed inset-0 z-40 flex flex-col border-l border-line bg-[#070606] xl:static xl:z-auto xl:w-[46%] xl:max-w-[920px] xl:shrink-0">
      <div className="flex h-11 shrink-0 items-center gap-1 border-b border-line px-2">
        {(Object.keys(DEVICES) as Device[]).map((d) => (
          <button key={d} type="button" onClick={() => onDevice(d)} aria-pressed={d === device} className={`rounded-[3px] px-2.5 py-1 text-[12px] capitalize ${d === device ? 'bg-ivory/10 text-ivory' : 'text-stone hover:text-ivory'}`}>
            {d}
          </button>
        ))}
        <span className="flex-1" />
        <label className="mr-1 flex cursor-pointer items-center gap-1.5 text-[11.5px] text-stone">
          <input type="checkbox" checked={auto} onChange={(e) => onAuto(e.target.checked)} className="accent-[#ffb347]" />
          Live
        </label>
        <button type="button" onClick={onRefresh} className={btn.icon} aria-label="Refresh preview" title="Refresh">⟳</button>
        <a href={src} target="_blank" rel="noreferrer" className={btn.icon} aria-label="Open preview in a new tab" title="Open in new tab">↗</a>
        <button type="button" onClick={onClose} className={btn.icon} aria-label="Close preview">×</button>
      </div>
      <div ref={box} className="relative min-h-0 flex-1 overflow-hidden">
        <iframe
          key={`${refreshKey}-${src}`}
          title="Site preview"
          src={src}
          style={{ width: vw, height: vh, transform: `scale(${scale})`, left: Math.max(0, (size.w - vw * scale) / 2), top: Math.max(0, (size.h - vh * scale) / 2) }}
          className="absolute origin-top-left border-0 bg-ink shadow-[0_0_0_1px_rgb(241_233_220/0.12),0_30px_80px_rgb(0_0_0/0.6)]"
        />
      </div>
    </aside>
  )
}

function Splash({ title, body }: { title: string; body?: string }) {
  return (
    <div className="grid h-[100dvh] place-items-center bg-ink p-6 text-center">
      <div>
        <span className="mx-auto mb-6 grid h-14 w-14 place-items-center rounded-full border border-gold/70 text-[15px] font-bold text-gold shadow-[0_0_30px_rgb(255_179_71/0.35)]">SR</span>
        <p className="t-condensed text-[22px] text-ivory">{title}</p>
        {body ? <p className="mx-auto mt-3 max-w-[44ch] text-[13.5px] text-stone">{body}</p> : null}
      </div>
    </div>
  )
}
