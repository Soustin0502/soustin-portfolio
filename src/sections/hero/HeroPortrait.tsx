import type { CSSProperties, Ref } from 'react'
import { content } from '../../content'
import { asset } from '../../lib/asset'

const CUTOUT = asset('/assets/portrait-cutout.webp')
const CUTOUT_SM = asset('/assets/portrait-cutout-sm.webp')
const RIM = asset('/assets/portrait-rim.webp')

/**
 * The original portrait, cut out, re-lit and held inside the halo:
 *  · the outer box is masked to the halo's circle and travels with the halo
 *  · inside it, the photo parallaxes further, so the figure moves within the
 *    ring like a window into a deeper space
 * Layers:
 *  1. graded cutout (identity untouched — only colour and background change)
 *  2. warm key light clipped to the silhouette, following the pointer
 *  3. shade that sinks the lower body into the dark set
 *  4. pre-computed rim light from the halo behind
 */
export function HeroPortrait({ ref }: { ref?: Ref<HTMLDivElement> }) {
  return (
    <div
      ref={ref}
      className="hero-portrait"
      data-portrait
      data-depth="9"
      data-scroll="0.12"
      style={{ '--cutout': `url(${CUTOUT_SM})` } as CSSProperties}
    >
      <div className="layer" data-portrait-inner>
        {/* moves independently inside the halo's circular window — depth */}
        <div className="layer" data-portrait-depth>
        <img
          src={CUTOUT}
          srcSet={`${CUTOUT_SM} 675w, ${CUTOUT} 1086w`}
          sizes="(max-width: 767px) 85vw, 80vh"
          width={1086}
          height={1448}
          alt={content.site.portraitAlt}
          fetchPriority="high"
          decoding="async"
          draggable={false}
        />
        <div
          className="layer silhouette"
          data-keylight
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(55% 45% at var(--lx, 70%) var(--ly, 22%), rgb(255 190 110 / 0.55), rgb(255 150 60 / 0.12) 55%, transparent 75%)',
            mixBlendMode: 'soft-light',
          }}
        />
        <div
          className="layer silhouette"
          aria-hidden="true"
          style={{
            background:
              'linear-gradient(to top, rgb(11 10 9 / 0.92) 0%, rgb(11 10 9 / 0.35) 32%, transparent 55%), linear-gradient(100deg, rgb(11 10 9 / 0.5) 0%, transparent 32%)',
          }}
        />
        <img
          src={RIM}
          className="layer"
          data-rim
          alt=""
          aria-hidden="true"
          draggable={false}
          style={{ mixBlendMode: 'screen', filter: 'drop-shadow(0 0 6px rgb(255 179 71 / 0.55))' }}
        />
        </div>
      </div>
    </div>
  )
}
