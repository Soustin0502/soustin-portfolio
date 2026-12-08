import { useEffect, useRef } from 'react'

interface Ember {
  x: number
  y: number
  r: number
  vy: number
  sway: number
  phase: number
  life: number
}

interface Puff {
  x: number
  y: number
  r: number
  vx: number
  a: number
}

/**
 * Foreground atmosphere drawn in front of the portrait: a few drifting embers
 * and slow, very faint haze puffs. Cheap 2D canvas, paused when hidden.
 */
export function Embers({ active, count = 26 }: { active: boolean; count?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !active) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let w = 0
    let h = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const resize = () => {
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    // pre-rendered glow sprite
    const sprite = document.createElement('canvas')
    sprite.width = sprite.height = 64
    const sctx = sprite.getContext('2d')!
    const g = sctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,230,180,1)')
    g.addColorStop(0.18, 'rgba(255,190,100,0.85)')
    g.addColorStop(0.5, 'rgba(255,140,40,0.18)')
    g.addColorStop(1, 'rgba(255,120,20,0)')
    sctx.fillStyle = g
    sctx.fillRect(0, 0, 64, 64)

    const spawn = (initial: boolean): Ember => ({
      x: Math.random() * w,
      y: initial ? Math.random() * h : h + 20,
      r: 2 + Math.random() * 5,
      vy: 8 + Math.random() * 22,
      sway: 6 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
      life: Math.random(),
    })
    const embers = Array.from({ length: count }, () => spawn(true))
    const puffs: Puff[] = Array.from({ length: 5 }, (_, i) => ({
      x: (i / 5) * w * 1.2,
      y: h * (0.78 + Math.random() * 0.2),
      r: 180 + Math.random() * 220,
      vx: 4 + Math.random() * 6,
      a: 0.035 + Math.random() * 0.03,
    }))

    let raf = 0
    let last = performance.now()
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      ctx.clearRect(0, 0, w, h)

      for (const p of puffs) {
        p.x += p.vx * dt
        if (p.x - p.r > w) p.x = -p.r
        const pg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r)
        pg.addColorStop(0, `rgba(120,70,35,${p.a})`)
        pg.addColorStop(1, 'rgba(120,70,35,0)')
        ctx.fillStyle = pg
        ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2)
      }

      ctx.globalCompositeOperation = 'lighter'
      for (let i = 0; i < embers.length; i++) {
        const e = embers[i]
        e.y -= e.vy * dt
        e.phase += dt * 0.8
        e.life += dt * 0.05
        const x = e.x + Math.sin(e.phase) * e.sway
        const fade = Math.min(1, e.y / (h * 0.25)) * Math.min(1, (h - e.y) / 80 + 0.2)
        const flicker = 0.55 + 0.45 * Math.sin(e.phase * 3.1 + i)
        ctx.globalAlpha = Math.max(0, fade * flicker * 0.75)
        const s = e.r * 4
        ctx.drawImage(sprite, x - s / 2, e.y - s / 2, s, s)
        if (e.y < -20) embers[i] = spawn(false)
      }
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [active, count])

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
}
