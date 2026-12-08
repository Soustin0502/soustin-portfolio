/**
 * Scene clock that respects prefers-reduced-motion: when reduced, shaders
 * receive a constant time so ambient motion (smoke, trails, drift, idle
 * float) holds still while lighting and interaction feedback still work.
 */
const FROZEN_AT = 8

let reduced = false
if (typeof window !== 'undefined') {
  const mql = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced = mql.matches
  mql.addEventListener('change', (e) => (reduced = e.matches))
}

export function sceneTime(elapsed: number) {
  return reduced ? FROZEN_AT : elapsed
}

export function motionScale() {
  return reduced ? 0 : 1
}
