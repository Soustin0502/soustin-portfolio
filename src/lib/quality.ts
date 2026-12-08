/**
 * Device capability tiers. Scenes read these settings instead of guessing,
 * so particle density and resolution scale predictably.
 */
export type Quality = 'low' | 'medium' | 'high'

export interface QualitySettings {
  dpr: [number, number]
  heroParticles: number
  dust: number
  smokeOctaves: number
}

export const QUALITY: Record<Quality, QualitySettings> = {
  low: { dpr: [1, 1.25], heroParticles: 140, dust: 500, smokeOctaves: 3 },
  medium: { dpr: [1, 1.5], heroParticles: 260, dust: 1000, smokeOctaves: 4 },
  high: { dpr: [1, 1.75], heroParticles: 420, dust: 1600, smokeOctaves: 5 },
}

let cached: Quality | null = null

export function detectQuality(): Quality {
  if (cached) return cached
  const nav = navigator as Navigator & { deviceMemory?: number }
  const cores = nav.hardwareConcurrency ?? 4
  const memory = nav.deviceMemory ?? 8
  const width = Math.min(window.innerWidth, window.screen.width)
  const coarse = window.matchMedia('(pointer: coarse)').matches

  if (width < 768 || (coarse && cores <= 6) || memory <= 2) cached = 'low'
  else if (cores <= 4 || memory <= 4 || width < 1200) cached = 'medium'
  else cached = 'high'
  return cached
}

export function qualitySettings(): QualitySettings {
  return QUALITY[detectQuality()]
}
