/**
 * Mutable values shared between the DOM hero (GSAP) and its WebGL scene.
 * Written by timelines / observers, read every frame by shaders.
 */
export const heroSignals = {
  /** 0..1 progressive halo draw-in. */
  reveal: 0,
  /** 0..1 overall illumination. */
  glow: 0,
  /** Halo geometry in CSS px relative to the hero box (layout, untransformed). */
  halo: { x: 0, y: 0, r: 0 },
  /** The portrait's live parallax translation (px). The halo follows it
   *  exactly so the circular mask on the portrait stays under the ring. */
  offset: { x: 0, y: 0 },
  /** 0..1 progress of the hero scrolling out of view. */
  exit: 0,
}

if (import.meta.env.DEV) (window as unknown as { __hero: typeof heroSignals }).__hero = heroSignals

/** Face centre inside portrait-cutout.webp, as fractions of the frame.
 *  Keep in sync with the mask centre in hero.css. */
export const FACE = { x: 0.53, y: 0.45 }
