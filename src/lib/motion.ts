/**
 * Motion conventions — one place for easing, durations and GSAP setup.
 * GSAP owns timelines, scroll choreography and FLIP-style transitions;
 * per-frame 3D motion lives in R3F `useFrame` callbacks.
 */
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(ScrollTrigger, useGSAP)

export const EASE = {
  /** Entrances, reveals — fast start, long settle. */
  out: 'expo.out',
  /** Spatial moves between two states. */
  inOut: 'power3.inOut',
  /** Small UI feedback. */
  soft: 'power2.out',
} as const

export const DUR = {
  fast: 0.45,
  base: 0.9,
  slow: 1.4,
} as const

export const STAGGER = {
  chars: 0.035,
  lines: 0.08,
  items: 0.06,
} as const

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Frame-rate independent exponential smoothing. */
export function damp(current: number, target: number, lambda: number, dt: number) {
  return current + (target - current) * (1 - Math.exp(-lambda * dt))
}

export { gsap, ScrollTrigger, useGSAP }
