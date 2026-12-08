/**
 * Shared pointer signal. One passive listener writes normalised coordinates
 * (-1..1, y up) that DOM parallax and 3D scenes read every frame — no React
 * state, no re-renders.
 */
export const pointer = {
  x: 0,
  y: 0,
  /** px coordinates for DOM effects */
  px: 0,
  py: 0,
  hasMoved: false,
}

let started = false

export function startPointer() {
  if (started || typeof window === 'undefined') return
  started = true
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return
      pointer.px = e.clientX
      pointer.py = e.clientY
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.y = -((e.clientY / window.innerHeight) * 2 - 1)
      pointer.hasMoved = true
    },
    { passive: true },
  )
}
