/**
 * Where the admin loads content from and saves it to.
 *
 *  - local:  running `npm run dev` — saves write src/content/content.json and
 *            public/uploads/* directly through the dev server.
 *  - github: the deployed site — saves commit those same files to the GitHub
 *            repository the site deploys from, which triggers a redeploy.
 *            Needs a fine-grained token with Contents read/write on that repo.
 */
import type { Content } from '../content/types'

export const CONTENT_PATH = 'src/content/content.json'
export const UPLOAD_DIR = 'public/uploads'

export interface GitHubConfig {
  owner: string
  repo: string
  branch: string
  token: string
}

const GH_KEY = 'sr-admin-github'

export function loadGitHubConfig(): GitHubConfig {
  const raw = localStorage.getItem(GH_KEY) ?? sessionStorage.getItem(GH_KEY)
  const base = { owner: 'Soustin0502', repo: 'soustin-portfolio', branch: 'main', token: '' }
  try {
    return raw ? { ...base, ...JSON.parse(raw) } : base
  } catch {
    return base
  }
}

/** Token stays in this browser only: the session by default, the device if remembered. */
export function saveGitHubConfig(cfg: GitHubConfig, remember: boolean) {
  localStorage.removeItem(GH_KEY)
  sessionStorage.removeItem(GH_KEY)
  ;(remember ? localStorage : sessionStorage).setItem(GH_KEY, JSON.stringify(cfg))
}

export const isRemembered = () => localStorage.getItem(GH_KEY) !== null

export const githubReady = (c: GitHubConfig) => Boolean(c.owner && c.repo && c.branch && c.token)

/* ─────────────────────────────── base64 ─────────────────────────────── */

function bytesToBase64(bytes: Uint8Array): string {
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}
const textToBase64 = (s: string) => bytesToBase64(new TextEncoder().encode(s))
const base64ToText = (b: string) => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), (c) => c.charCodeAt(0)))

/* ─────────────────────────────── local ─────────────────────────────── */

export async function detectLocal(): Promise<boolean> {
  // the save endpoints only exist on the dev server
  if (!import.meta.env.DEV) return false
  try {
    const r = await fetch('/__admin/status', { cache: 'no-store' })
    if (!r.ok || !r.headers.get('content-type')?.includes('json')) return false
    return (await r.json()).mode === 'local'
  } catch {
    return false
  }
}

async function jsonOrThrow(r: Response) {
  const body = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(body.error ?? body.message ?? `Request failed (${r.status})`)
  return body
}

export const local = {
  async load(): Promise<Content> {
    return jsonOrThrow(await fetch('/__admin/content', { cache: 'no-store' }))
  },
  async save(c: Content) {
    await jsonOrThrow(
      await fetch('/__admin/content', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(c) }),
    )
  },
  async upload(name: string, blob: Blob): Promise<string> {
    const r = await fetch(`/__admin/upload?name=${encodeURIComponent(name)}`, { method: 'POST', body: blob })
    return (await jsonOrThrow(r)).path
  },
}

/** The content published with the current deploy. */
export async function loadPublished(): Promise<Content> {
  const r = await fetch(new URL('content.json', window.location.href), { cache: 'no-store' })
  if (!r.ok) throw new Error('Could not load the published content.')
  return r.json()
}

/* ─────────────────────────────── GitHub ─────────────────────────────── */

async function gh(cfg: GitHubConfig, path: string, init: RequestInit = {}) {
  const r = await fetch(`https://api.github.com/repos/${cfg.owner}/${cfg.repo}${path}`, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${cfg.token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    },
    cache: 'no-store',
  })
  if (r.status === 404) return null
  const body = await r.json().catch(() => ({}))
  if (r.status === 401) throw new Error('GitHub rejected the token. Check it has not expired.')
  if (r.status === 403) throw new Error(body.message ?? 'The token is not allowed to write to this repository.')
  if (!r.ok) throw new Error(body.message ?? `GitHub request failed (${r.status})`)
  return body
}

const filePath = (p: string) => p.split('/').map(encodeURIComponent).join('/')

export const github = {
  /** Checks the repository and branch exist and the token can push. */
  async verify(cfg: GitHubConfig) {
    const repo = await gh(cfg, '')
    if (!repo) throw new Error(`Repository ${cfg.owner}/${cfg.repo} was not found (or the token cannot see it).`)
    if (repo.permissions && !repo.permissions.push) throw new Error('The token can read this repository but not write to it.')
    const branch = await gh(cfg, `/branches/${encodeURIComponent(cfg.branch)}`)
    if (!branch) throw new Error(`Branch "${cfg.branch}" does not exist.`)
  },
  async load(cfg: GitHubConfig): Promise<{ content: Content; sha: string } | null> {
    const f = await gh(cfg, `/contents/${filePath(CONTENT_PATH)}?ref=${encodeURIComponent(cfg.branch)}`)
    if (!f) return null
    return { content: JSON.parse(base64ToText(f.content)), sha: f.sha }
  },
  async sha(cfg: GitHubConfig, path: string): Promise<string | undefined> {
    const f = await gh(cfg, `/contents/${filePath(path)}?ref=${encodeURIComponent(cfg.branch)}`)
    return f?.sha
  },
  async put(cfg: GitHubConfig, path: string, base64: string, message: string, sha?: string): Promise<string> {
    const r = await gh(cfg, `/contents/${filePath(path)}`, {
      method: 'PUT',
      body: JSON.stringify({ message, content: base64, branch: cfg.branch, ...(sha ? { sha } : {}) }),
    })
    return r.content.sha
  },
  async save(cfg: GitHubConfig, c: Content, sha: string | undefined, message: string): Promise<string> {
    return github.put(cfg, CONTENT_PATH, textToBase64(JSON.stringify(c, null, 2) + '\n'), message, sha)
  },
  async upload(cfg: GitHubConfig, name: string, blob: Blob): Promise<string> {
    const bytes = new Uint8Array(await blob.arrayBuffer())
    await github.put(cfg, `${UPLOAD_DIR}/${name}`, bytesToBase64(bytes), `Upload ${name} via admin`)
    return `/uploads/${name}`
  },
}

/* ─────────────────────────────── images ─────────────────────────────── */

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'image'

/** Downscales to ≤ maxWidth and re-encodes as WebP so the repository stays light. */
export async function prepareImage(file: File, maxWidth = 2000): Promise<{ name: string; blob: Blob }> {
  const stamp = Date.now().toString(36)
  if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
    return { name: `${slug(file.name)}-${stamp}.${file.type === 'image/gif' ? 'gif' : 'svg'}`, blob: file }
  }
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, maxWidth / bmp.width)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * scale)
  canvas.height = Math.round(bmp.height * scale)
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  bmp.close()
  const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('Could not encode image'))), 'image/webp', 0.86))
  return { name: `${slug(file.name)}-${stamp}.webp`, blob }
}
