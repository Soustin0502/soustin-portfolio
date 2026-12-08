import type { Project } from '../../data/projects'

/**
 * Generated concept covers — abstract, typographic artwork derived from each
 * project's verified idea. They stand in for screenshots (never pretend to
 * be one) until real media is added to `media.screenshots`.
 */
export function CoverArt({ project, className = '', label = true }: { project: Project; className?: string; label?: boolean }) {
  const style = project.media.cover
  return (
    <svg
      viewBox="0 0 320 200"
      preserveAspectRatio="xMidYMid slice"
      className={`block h-full w-full ${className}`}
      role="img"
      aria-label={`Concept cover for ${project.title}`}
    >
      <rect width="320" height="200" fill="#141210" />
      {style === 'civic' && <Civic />}
      {style === 'signal' && <Signal />}
      {style === 'bistro' && <Bistro />}
      {style === 'gallery' && <Gallery />}
      {label ? (
        <text x="12" y="190" fill="#A69C8D" fontSize="7" letterSpacing="1.6" fontFamily="Manrope Variable, sans-serif" fontWeight="600">
          CONCEPT COVER
        </text>
      ) : null}
    </svg>
  )
}

/** Map-like grid, routes and many reports consolidating into one incident. */
function Civic() {
  const pins: [number, number][] = [
    [182, 82], [196, 96], [174, 104], [205, 78], [190, 118], [214, 106],
  ]
  return (
    <g>
      <defs>
        <radialGradient id="cv-g" cx="60%" cy="48%" r="50%">
          <stop offset="0" stopColor="#FFB347" stopOpacity="0.28" />
          <stop offset="1" stopColor="#FFB347" stopOpacity="0" />
        </radialGradient>
      </defs>
      {Array.from({ length: 17 }, (_, i) => (
        <line key={`v${i}`} x1={i * 20} y1="0" x2={i * 20 - 30} y2="200" stroke="#F1E9DC" strokeOpacity="0.06" />
      ))}
      {Array.from({ length: 11 }, (_, i) => (
        <line key={`h${i}`} x1="0" y1={i * 20} x2="320" y2={i * 20 + 12} stroke="#F1E9DC" strokeOpacity="0.06" />
      ))}
      <path d="M-10 150 C 60 120, 110 160, 170 110 S 260 40, 340 70" stroke="#A69C8D" strokeOpacity="0.5" strokeWidth="5" fill="none" />
      <path d="M40 -10 C 70 60, 120 80, 150 210" stroke="#A69C8D" strokeOpacity="0.35" strokeWidth="3" fill="none" />
      <rect width="320" height="200" fill="url(#cv-g)" />
      {pins.map(([x, y], i) => (
        <g key={i}>
          <line x1={x} y1={y} x2="194" y2="98" stroke="#FFB347" strokeOpacity="0.5" strokeWidth="0.8" />
          <circle cx={x} cy={y} r="2.6" fill="#F1E9DC" />
        </g>
      ))}
      <circle cx="194" cy="98" r="22" fill="none" stroke="#FFB347" strokeWidth="1.2" />
      <circle cx="194" cy="98" r="34" fill="none" stroke="#FFB347" strokeOpacity="0.35" strokeDasharray="2 4" />
      <circle cx="194" cy="98" r="5" fill="#FFB347" />
      <text x="12" y="24" fill="#F1E9DC" fontSize="20" fontFamily="Anton, sans-serif" letterSpacing="0.5">CIVICLENS</text>
      <text x="12" y="38" fill="#FFB347" fontSize="7" letterSpacing="1.4" fontFamily="Manrope Variable, sans-serif" fontWeight="600">REPORT → ASSIGN → RESOLVE → VERIFY</text>
    </g>
  )
}

/** Escalating risk gauge — values from the VIVEQ simulation (18 → 94). */
function Signal() {
  const steps = [
    { v: 18, r: 30 },
    { v: 37, r: 46 },
    { v: 68, r: 62 },
    { v: 94, r: 78 },
  ]
  const cx = 232
  const cy = 118
  return (
    <g>
      <defs>
        <radialGradient id="sg-g" cx="72%" cy="58%" r="45%">
          <stop offset="0" stopColor="#C52B1D" stopOpacity="0.45" />
          <stop offset="1" stopColor="#C52B1D" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="320" height="200" fill="url(#sg-g)" />
      {steps.map((s, i) => {
        const end = Math.PI * (1 + s.v / 100)
        const x2 = cx + Math.cos(end) * s.r
        const y2 = cy + Math.sin(end) * s.r
        return (
          <g key={s.v}>
            <circle cx={cx} cy={cy} r={s.r} fill="none" stroke="#F1E9DC" strokeOpacity="0.08" />
            <path
              d={`M ${cx - s.r} ${cy} A ${s.r} ${s.r} 0 ${s.v > 50 ? 1 : 0} 1 ${x2} ${y2}`}
              fill="none"
              stroke={i === 3 ? '#C52B1D' : '#F1E9DC'}
              strokeOpacity={i === 3 ? 1 : 0.35 + i * 0.15}
              strokeWidth={i === 3 ? 3 : 1.4}
              strokeLinecap="round"
            />
            <text x={cx - s.r - 4} y={cy + 12} fill="#A69C8D" fontSize="7" textAnchor="end" fontFamily="Oswald Variable, sans-serif">
              {s.v}
            </text>
          </g>
        )
      })}
      <text x="12" y="30" fill="#F1E9DC" fontSize="26" fontFamily="Anton, sans-serif" letterSpacing="1">VIVEQ</text>
      <text x="12" y="44" fill="#C52B1D" fontSize="7" letterSpacing="1.6" fontFamily="Manrope Variable, sans-serif" fontWeight="700">SEE THROUGH DECEPTION</text>
      <text x="12" y="150" fill="#A69C8D" fontSize="7" letterSpacing="1.2" fontFamily="Manrope Variable, sans-serif" fontWeight="600">LOW · CAUTION · SUSPICIOUS · CRITICAL</text>
    </g>
  )
}

/** Warm café palette, arch and serif wordmark. */
function Bistro() {
  return (
    <g>
      <rect width="320" height="200" fill="#1F1712" />
      <circle cx="226" cy="92" r="46" fill="#FFB347" fillOpacity="0.85" />
      <path d="M176 200 V 104 A 50 50 0 0 1 276 104 V 200" fill="none" stroke="#FFD58A" strokeOpacity="0.55" strokeWidth="1.2" />
      <path d="M190 200 V 108 A 36 36 0 0 1 262 108 V 200" fill="#141210" fillOpacity="0.9" />
      <text x="20" y="96" fill="#F1E9DC" fontSize="38" fontStyle="italic" fontFamily="Instrument Serif, serif">Diwaari</text>
      <text x="22" y="118" fill="#FFD58A" fontSize="8" letterSpacing="5" fontFamily="Manrope Variable, sans-serif" fontWeight="600">BISTRO</text>
      <line x1="22" y1="132" x2="80" y2="132" stroke="#FFD58A" strokeOpacity="0.5" />
    </g>
  )
}

/** Layered frames and shadows. */
function Gallery() {
  const frames = [
    { x: 150, y: 40, w: 70, h: 92, o: 0.25 },
    { x: 176, y: 58, w: 70, h: 92, o: 0.45 },
    { x: 202, y: 76, w: 70, h: 92, o: 0.9 },
  ]
  return (
    <g>
      {frames.map((f, i) => (
        <g key={i}>
          <rect x={f.x + 8} y={f.y + 10} width={f.w} height={f.h} fill="#000" fillOpacity="0.55" />
          <rect x={f.x} y={f.y} width={f.w} height={f.h} fill="#1C1916" stroke="#F1E9DC" strokeOpacity={f.o} />
        </g>
      ))}
      <rect x="210" y="84" width="54" height="76" fill="#A69C8D" fillOpacity="0.12" />
      <text x="14" y="34" fill="#F1E9DC" fontSize="22" fontFamily="Anton, sans-serif" letterSpacing="0.6">GALLEREEE</text>
      <text x="14" y="50" fill="#A69C8D" fontSize="8" letterSpacing="2.6" fontFamily="Manrope Variable, sans-serif" fontWeight="600">/ SHADOW ACCORD</text>
    </g>
  )
}
