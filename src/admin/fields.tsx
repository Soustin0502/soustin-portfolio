import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react'

/* ─────────────────────────────── context ─────────────────────────────── */

export interface AdminContextValue {
  /** Uploads an image and resolves to its public path; null when uploads are unavailable. */
  upload: ((file: File) => Promise<string>) | null
  /** Maps a just-uploaded path to a local preview URL until the site redeploys. */
  src: (path: string) => string
  uploadHint: string
}

export const AdminContext = createContext<AdminContextValue>({ upload: null, src: (p) => p, uploadHint: '' })
export const useAdmin = () => useContext(AdminContext)

/* ─────────────────────────────── styles ─────────────────────────────── */

export const inputCls =
  'w-full rounded-[3px] border border-line bg-ink/70 px-3 py-2 text-[14px] text-ivory placeholder:text-stone/50 outline-none transition-colors hover:border-line-strong focus:border-gold/80 focus:bg-ink'

export const btn = {
  base: 'inline-flex items-center justify-center gap-2 rounded-[3px] px-3.5 py-2 text-[12.5px] font-semibold tracking-[0.04em] transition-colors disabled:cursor-not-allowed disabled:opacity-40',
  get primary() {
    return `${this.base} bg-gold text-ink hover:bg-glow`
  },
  get ghost() {
    return `${this.base} border border-line text-ivory/85 hover:border-gold/60 hover:text-ivory`
  },
  get quiet() {
    return `${this.base} text-stone hover:text-ivory`
  },
  get danger() {
    return `${this.base} border border-crimson/50 text-[#ff8f84] hover:bg-crimson/15`
  },
  icon: 'grid h-7 w-7 place-items-center rounded-[3px] text-stone transition-colors hover:bg-ivory/8 hover:text-ivory disabled:pointer-events-none disabled:opacity-25',
}

/* ─────────────────────────────── layout ─────────────────────────────── */

export function Panel({ title, description, children, aside }: { title: string; description?: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="rounded-[4px] border border-line bg-ink-2/80">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h3 className="t-condensed text-[17px] tracking-[0.02em] text-ivory">{title}</h3>
          {description ? <p className="mt-1 max-w-[62ch] text-[12.5px] leading-relaxed text-stone">{description}</p> : null}
        </div>
        {aside}
      </header>
      <div className="@container grid gap-5 px-5 py-5">{children}</div>
    </section>
  )
}

export function Grid({ children, cols = 2 }: { children: ReactNode; cols?: 2 | 3 }) {
  return <div className={`grid gap-5 ${cols === 3 ? '@xl:grid-cols-3' : '@lg:grid-cols-2'}`}>{children}</div>
}

export function Field({ label, hint, htmlFor, children, extra }: { label: string; hint?: ReactNode; htmlFor?: string; children: ReactNode; extra?: ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory/70">
          {label}
        </label>
        {extra}
      </div>
      {children}
      {hint ? <p className="mt-1.5 text-[11.5px] leading-snug text-stone/80">{hint}</p> : null}
    </div>
  )
}

const MISSING = 'Leave empty to show a "to add" marker.'

/* ─────────────────────────────── inputs ─────────────────────────────── */

interface TextProps {
  label: string
  value: string | null
  onChange: (v: string) => void
  hint?: ReactNode
  placeholder?: string
  nullable?: boolean
  type?: 'text' | 'url' | 'email'
  max?: number
}

export function Text({ label, value, onChange, hint, placeholder, nullable, type = 'text', max }: TextProps) {
  const id = useId()
  const v = value ?? ''
  return (
    <Field label={label} htmlFor={id} hint={hint ?? (nullable ? MISSING : undefined)} extra={max ? <Count n={v.length} max={max} /> : null}>
      <input id={id} type={type} value={v} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={inputCls} spellCheck={type === 'text'} />
    </Field>
  )
}

export function Area({ label, value, onChange, hint, placeholder, nullable, rows = 4, max }: TextProps & { rows?: number }) {
  const id = useId()
  const v = value ?? ''
  return (
    <Field label={label} htmlFor={id} hint={hint ?? (nullable ? MISSING : undefined)} extra={max ? <Count n={v.length} max={max} /> : null}>
      <textarea id={id} rows={rows} value={v} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={`${inputCls} resize-y leading-relaxed`} />
    </Field>
  )
}

function Count({ n, max }: { n: number; max: number }) {
  return <span className={`t-num text-[11px] ${n > max ? 'text-[#ff8f84]' : 'text-stone/60'}`}>{n}/{max}</span>
}

/** One entry per line — for headlines split across lines and simple lists. */
export function Lines({ label, value, onChange, hint, rows = 3, placeholder }: { label: string; value: string[]; onChange: (v: string[]) => void; hint?: ReactNode; rows?: number; placeholder?: string }) {
  const id = useId()
  const [text, setText] = useState(value.join('\n'))
  const own = useRef(value)
  // follow external changes (undo, project switch) without fighting the caret
  useEffect(() => {
    if (value !== own.current) {
      own.current = value
      setText(value.join('\n'))
    }
  }, [value])
  const commit = (t: string, final = false) => {
    let lines = t.split('\n').map((l) => l.replace(/\s+$/, ''))
    if (final) lines = lines.filter((l) => l.trim())
    else while (lines.length && !lines[lines.length - 1].trim()) lines.pop()
    own.current = lines
    onChange(lines)
  }
  return (
    <Field label={label} htmlFor={id} hint={hint ?? 'One per line.'}>
      <textarea
        id={id}
        rows={Math.max(rows, Math.min(12, text.split('\n').length))}
        value={text}
        placeholder={placeholder}
        onChange={(e) => {
          setText(e.target.value)
          commit(e.target.value)
        }}
        onBlur={() => {
          commit(text, true)
          setText((t) => t.split('\n').filter((l) => l.trim()).join('\n'))
        }}
        className={`${inputCls} resize-y leading-relaxed`}
      />
    </Field>
  )
}

export function Tags({ label, value, onChange, hint, placeholder = 'Type and press Enter' }: { label: string; value: string[]; onChange: (v: string[]) => void; hint?: ReactNode; placeholder?: string }) {
  const id = useId()
  const [draft, setDraft] = useState('')
  const add = () => {
    const parts = draft.split(',').map((s) => s.trim()).filter(Boolean)
    if (parts.length) onChange([...value, ...parts.filter((p) => !value.includes(p))])
    setDraft('')
  }
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <div className={`${inputCls} flex flex-wrap items-center gap-1.5 py-1.5`}>
        {value.map((t, i) => (
          <span key={t + i} className="inline-flex items-center gap-1 rounded-full border border-gold/35 bg-gold/10 py-0.5 pl-2.5 pr-1 text-[12px] text-glow">
            {t}
            <button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(value.filter((_, j) => j !== i))} className="grid h-4 w-4 place-items-center rounded-full text-glow/70 hover:bg-gold/25 hover:text-ivory">
              ×
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          placeholder={value.length ? '' : placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={add}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault()
              add()
            } else if (e.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1))
          }}
          className="min-w-[120px] flex-1 bg-transparent py-0.5 text-[14px] outline-none placeholder:text-stone/50"
        />
      </div>
    </Field>
  )
}

export function Select<T extends string>({ label, value, options, onChange, hint }: { label: string; value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; hint?: ReactNode }) {
  const id = useId()
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value as T)} className={`${inputCls} cursor-pointer appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23A69C8D' fill='none' stroke-width='1.4'/%3E%3C/svg%3E")] bg-[length:10px_6px] bg-[right_12px_center] bg-no-repeat pr-8`}>
        {options.map((o) => (
          <option key={o.id} value={o.id} className="bg-ink-2">
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  )
}

export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: ReactNode }) {
  const id = useId()
  return (
    <div className="flex items-start justify-between gap-6">
      <div>
        <label htmlFor={id} className="cursor-pointer text-[14px] text-ivory">
          {label}
        </label>
        {hint ? <p className="mt-1 max-w-[56ch] text-[12px] leading-snug text-stone">{hint}</p> : null}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition-colors ${checked ? 'border-gold bg-gold/25' : 'border-line-strong bg-ink'}`}
      >
        <span className={`absolute top-0.5 h-[18px] w-[18px] rounded-full transition-all duration-300 ${checked ? 'left-[22px] bg-gold shadow-[0_0_12px_rgb(255_179_71/0.6)]' : 'left-0.5 bg-stone'}`} />
      </button>
    </div>
  )
}

/** Multi-select chips. */
export function Chips<T extends string>({ label, value, options, onChange, hint }: { label: string; value: T[]; options: { id: T; label: string }[]; onChange: (v: T[]) => void; hint?: ReactNode }) {
  return (
    <Field label={label} hint={hint}>
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
        {options.map((o) => {
          const on = value.includes(o.id)
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? value.filter((v) => v !== o.id) : [...value, o.id])}
              className={`rounded-full border px-3 py-1 text-[12.5px] transition-colors ${on ? 'border-gold bg-gold/15 text-glow' : 'border-line text-stone hover:border-line-strong hover:text-ivory'}`}
            >
              {on ? '✓ ' : ''}
              {o.label}
            </button>
          )
        })}
      </div>
    </Field>
  )
}

export function Color({ label, value, onChange, hint }: { label: string; value: string; onChange: (v: string) => void; hint?: ReactNode }) {
  const id = useId()
  const valid = /^#([0-9a-f]{6})$/i.test(value)
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <div className="flex gap-2">
        <input type="color" aria-label={`${label} picker`} value={valid ? value : '#ffb347'} onChange={(e) => onChange(e.target.value.toUpperCase())} className="h-[38px] w-12 shrink-0 cursor-pointer rounded-[3px] border border-line bg-ink p-1" />
        <input id={id} value={value} onChange={(e) => onChange(e.target.value)} className={`${inputCls} font-mono uppercase`} maxLength={7} />
      </div>
    </Field>
  )
}

/* ─────────────────────────────── images ─────────────────────────────── */

function useUpload() {
  const { upload } = useAdmin()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const run = async (file: File | undefined, done: (path: string) => void) => {
    if (!file || !upload) return
    setBusy(true)
    setError(null)
    try {
      done(await upload(file))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed')
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, run, enabled: Boolean(upload) }
}

export function ImageInput({ label, value, onChange, hint }: { label: string; value: string; onChange: (v: string) => void; hint?: ReactNode }) {
  const { src, uploadHint } = useAdmin()
  const { busy, error, run, enabled } = useUpload()
  const file = useRef<HTMLInputElement>(null)
  const id = useId()
  return (
    <Field label={label} htmlFor={id} hint={error ? <span className="text-[#ff8f84]">{error}</span> : (hint ?? (enabled ? undefined : uploadHint))}>
      <div className="flex gap-4">
        <div className="grid h-[104px] w-[84px] shrink-0 place-items-center overflow-hidden rounded-[3px] border border-line bg-ink">
          {value ? <img src={src(value)} alt="" className="h-full w-full object-cover" /> : <span className="text-[11px] text-stone">None</span>}
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
          <input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder="/uploads/photo.webp" className={`${inputCls} font-mono text-[12.5px]`} />
          <div>
            <button type="button" disabled={!enabled || busy} onClick={() => file.current?.click()} className={btn.ghost}>
              {busy ? 'Uploading…' : 'Upload image'}
            </button>
            <input ref={file} type="file" accept="image/*" hidden onChange={(e) => run(e.target.files?.[0], onChange).finally(() => (e.target.value = ''))} />
          </div>
        </div>
      </div>
    </Field>
  )
}

export function Gallery({ label, value, onChange, hint }: { label: string; value: string[]; onChange: (v: string[]) => void; hint?: ReactNode }) {
  const { src, uploadHint } = useAdmin()
  const { busy, error, run, enabled } = useUpload()
  const file = useRef<HTMLInputElement>(null)
  const [path, setPath] = useState('')
  const move = (i: number, d: number) => {
    const next = [...value]
    ;[next[i], next[i + d]] = [next[i + d], next[i]]
    onChange(next)
  }
  return (
    <Field label={label} hint={error ? <span className="text-[#ff8f84]">{error}</span> : (hint ?? (enabled ? undefined : uploadHint))}>
      <div className="grid grid-cols-2 gap-3 @xl:grid-cols-3">
        {value.map((p, i) => (
          <figure key={p + i} className="group relative overflow-hidden rounded-[3px] border border-line bg-ink">
            <img src={src(p)} alt="" className="aspect-[16/10] w-full object-cover" />
            <figcaption className="flex items-center justify-between gap-1 border-t border-line px-1.5 py-1">
              <span className="t-num text-[11px] text-stone">{i === 0 ? 'Cover · 01' : String(i + 1).padStart(2, '0')}</span>
              <span className="flex">
                <button type="button" aria-label="Move earlier" disabled={i === 0} onClick={() => move(i, -1)} className={btn.icon}>←</button>
                <button type="button" aria-label="Move later" disabled={i === value.length - 1} onClick={() => move(i, 1)} className={btn.icon}>→</button>
                <button type="button" aria-label="Remove image" onClick={() => onChange(value.filter((_, j) => j !== i))} className={`${btn.icon} hover:text-[#ff8f84]`}>×</button>
              </span>
            </figcaption>
          </figure>
        ))}
        <button
          type="button"
          disabled={!enabled || busy}
          onClick={() => file.current?.click()}
          className="grid aspect-[16/10] place-items-center rounded-[3px] border border-dashed border-line-strong text-[12.5px] text-stone transition-colors hover:border-gold/70 hover:text-gold disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy ? 'Uploading…' : '+ Add image'}
        </button>
        <input ref={file} type="file" accept="image/*" multiple hidden onChange={async (e) => {
          const files = [...(e.target.files ?? [])]
          e.target.value = ''
          const added: string[] = []
          for (const f of files) await run(f, (p) => added.push(p))
          if (added.length) onChange([...value, ...added])
        }} />
      </div>
      <div className="mt-3 flex gap-2">
        <input value={path} onChange={(e) => setPath(e.target.value)} placeholder="…or paste an image path / URL" className={`${inputCls} font-mono text-[12.5px]`} />
        <button type="button" disabled={!path.trim()} onClick={() => { onChange([...value, path.trim()]); setPath('') }} className={btn.ghost}>Add</button>
      </div>
    </Field>
  )
}

/* ─────────────────────────────── lists ─────────────────────────────── */

interface ListProps<T> {
  items: T[]
  onChange: (items: T[]) => void
  make: () => T
  render: (item: T, update: (patch: Partial<T>) => void, index: number) => ReactNode
  title: (item: T, index: number) => string
  addLabel: string
  /** Start collapsed when there are many entries. */
  collapsible?: boolean
}

/** Reorderable, collapsible list of records. */
export function List<T>({ items, onChange, make, render, title, addLabel, collapsible = true }: ListProps<T>) {
  const [open, setOpen] = useState<number | null>(collapsible ? null : -1)
  const set = (i: number, patch: Partial<T>) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it)))
  const move = (i: number, d: number) => {
    const next = [...items]
    ;[next[i], next[i + d]] = [next[i + d], next[i]]
    onChange(next)
    if (open === i) setOpen(i + d)
  }
  return (
    <div className="grid gap-2">
      {items.map((it, i) => {
        const expanded = !collapsible || open === i
        return (
          <div key={i} className={`rounded-[3px] border transition-colors ${expanded ? 'border-line-strong bg-ink/50' : 'border-line bg-ink/30 hover:border-line-strong'}`}>
            <div className="flex items-center gap-2 px-3 py-2">
              <span className="t-num w-6 text-[11px] text-gold/80">{String(i + 1).padStart(2, '0')}</span>
              <button type="button" onClick={() => collapsible && setOpen(expanded ? null : i)} aria-expanded={expanded} className="min-w-0 flex-1 truncate text-left text-[14px] text-ivory">
                {title(it, i) || <span className="text-stone">Untitled</span>}
              </button>
              <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className={btn.icon}>↑</button>
              <button type="button" aria-label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)} className={btn.icon}>↓</button>
              <button
                type="button"
                aria-label="Remove"
                onClick={() => {
                  if (window.confirm(`Remove "${title(it, i) || 'this entry'}"? You can undo this.`)) {
                    onChange(items.filter((_, j) => j !== i))
                    setOpen(null)
                  }
                }}
                className={`${btn.icon} hover:text-[#ff8f84]`}
              >
                ×
              </button>
              {collapsible ? <span aria-hidden="true" className={`text-stone transition-transform ${expanded ? 'rotate-180' : ''}`}>⌄</span> : null}
            </div>
            {expanded ? <div className="grid gap-4 border-t border-line px-3 pb-4 pt-4 sm:px-4">{render(it, (p) => set(i, p), i)}</div> : null}
          </div>
        )
      })}
      <button
        type="button"
        onClick={() => {
          onChange([...items, make()])
          if (collapsible) setOpen(items.length)
        }}
        className="rounded-[3px] border border-dashed border-line-strong py-2.5 text-[13px] text-stone transition-colors hover:border-gold/70 hover:text-gold"
      >
        + {addLabel}
      </button>
    </div>
  )
}
