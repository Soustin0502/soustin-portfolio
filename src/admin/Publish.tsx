import { useRef, useState } from 'react'
import type { Content } from '../content/types'
import { CONTENT_PATH, UPLOAD_DIR, isRemembered, type GitHubConfig } from './backend'
import type { Edit } from './store'
import { SettingsPanel } from './editors'
import { Field, Grid, Panel, Toggle, btn, inputCls } from './fields'

export type Mode = 'local' | 'github' | 'readonly'

interface Props {
  c: Content
  edit: Edit
  mode: Mode
  cfg: GitHubConfig
  dirty: boolean
  onConnect: (cfg: GitHubConfig, remember: boolean) => Promise<void>
  onDisconnect: () => void
  onImport: (c: Content) => void
  onDiscard: () => void
}

export function PublishEditor({ c, edit, mode, cfg, dirty, onConnect, onDisconnect, onImport, onDiscard }: Props) {
  const [form, setForm] = useState(cfg)
  const [remember, setRemember] = useState(isRemembered())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [importMsg, setImportMsg] = useState<string | null>(null)
  const file = useRef<HTMLInputElement>(null)

  const connect = async () => {
    setBusy(true)
    setError(null)
    try {
      await onConnect({ ...form, owner: form.owner.trim(), repo: form.repo.trim(), branch: form.branch.trim(), token: form.token.trim() }, remember)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not connect')
    } finally {
      setBusy(false)
    }
  }

  const exportJson = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(c, null, 2) + '\n'], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `portfolio-content-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const importJson = async (f: File | undefined) => {
    if (!f) return
    try {
      const data = JSON.parse(await f.text())
      const missing = ['site', 'projects', 'about', 'capabilities', 'journey', 'contact', 'sections', 'seo', 'settings', 'work'].filter((k) => !(k in data))
      if (missing.length) throw new Error(`This file is missing: ${missing.join(', ')}.`)
      onImport(data as Content)
      setImportMsg(`Imported ${f.name}. Review it, then save — or undo to go back.`)
    } catch (e) {
      setImportMsg(e instanceof Error ? e.message : 'Not a valid content file.')
    }
  }

  return (
    <>
      <Panel
        title="Where saving goes"
        aside={
          <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] ${mode === 'readonly' ? 'border-line-strong text-stone' : 'border-gold/60 text-gold'}`}>
            {mode === 'local' ? 'Local files' : mode === 'github' ? 'GitHub' : 'Not connected'}
          </span>
        }
      >
        {mode === 'local' ? (
          <div className="grid gap-2 text-[13.5px] leading-relaxed text-ivory/85">
            <p>
              You are running the site locally, so <strong className="text-ivory">Save</strong> writes straight to <code className="text-glow">{CONTENT_PATH}</code> and uploads go to{' '}
              <code className="text-glow">{UPLOAD_DIR}/</code>. The preview updates immediately.
            </p>
            <p className="text-stone">To put changes live, commit and push (or redeploy) as usual. On the deployed site, the same panel at /admin/ publishes through GitHub instead.</p>
          </div>
        ) : (
          <>
            <p className="text-[13.5px] leading-relaxed text-ivory/85">
              The live site is static, so publishing commits your changes to the GitHub repository it deploys from. Your host (Vercel, Netlify, GitHub Pages…) then rebuilds it — usually within a couple of minutes.
            </p>
            <Grid cols={3}>
              <Field label="Owner">
                <input value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} className={inputCls} placeholder="Soustin0502" />
              </Field>
              <Field label="Repository">
                <input value={form.repo} onChange={(e) => setForm({ ...form, repo: e.target.value })} className={inputCls} placeholder="portfolio" />
              </Field>
              <Field label="Branch">
                <input value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })} className={inputCls} placeholder="main" />
              </Field>
            </Grid>
            <Field
              label="Access token"
              hint={
                <>
                  Create a{' '}
                  <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer" className="text-gold underline underline-offset-2">
                    fine-grained token
                  </a>{' '}
                  with access to <em>only this repository</em> and the permission <strong>Contents: Read and write</strong>. It is stored only in this browser and sent only to api.github.com.
                </>
              }
            >
              <input type="password" autoComplete="off" value={form.token} onChange={(e) => setForm({ ...form, token: e.target.value })} className={`${inputCls} font-mono`} placeholder="github_pat_…" />
            </Field>
            <Toggle label="Remember on this device" checked={remember} onChange={setRemember} hint="Off: the token is forgotten when this tab closes. Only turn on for your own computer." />
            {error ? <p className="rounded-[3px] border border-crimson/40 bg-crimson/10 px-3 py-2 text-[13px] text-[#ffb3ab]">{error}</p> : null}
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy || !form.owner || !form.repo || !form.branch || !form.token} onClick={connect} className={btn.primary}>
                {busy ? 'Checking…' : mode === 'github' ? 'Reconnect' : 'Connect GitHub'}
              </button>
              {mode === 'github' ? (
                <button type="button" onClick={onDisconnect} className={btn.ghost}>
                  Disconnect & forget token
                </button>
              ) : null}
            </div>
          </>
        )}
      </Panel>

      <SettingsPanel c={c} edit={edit} />

      <Panel title="Backup & restore" description="A content file holds every word, project and setting on the site.">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={exportJson} className={btn.ghost}>
            Download content file
          </button>
          <button type="button" onClick={() => file.current?.click()} className={btn.ghost}>
            Import content file…
          </button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => importJson(e.target.files?.[0]).finally(() => (e.target.value = ''))} />
          <button
            type="button"
            disabled={!dirty}
            onClick={() => window.confirm('Throw away every unsaved change and go back to the last saved version?') && onDiscard()}
            className={btn.danger}
          >
            Discard unsaved changes
          </button>
        </div>
        {importMsg ? <p className="text-[13px] text-glow">{importMsg}</p> : null}
      </Panel>
    </>
  )
}
