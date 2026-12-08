/** Where the site is served from: "/" locally, "/<repo>/" on GitHub Pages. */
export const BASE = import.meta.env.BASE_URL

/**
 * Resolves a site path such as "/uploads/x.webp" (as stored in content.json)
 * against the deploy base. Full URLs and relative paths pass through.
 */
export function asset(path: string): string {
  if (!path || !path.startsWith('/') || path.startsWith('//')) return path
  return BASE.replace(/\/$/, '') + path
}
