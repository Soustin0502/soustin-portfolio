import type { CSSProperties, ElementType, ReactNode } from 'react'

type Mode = 'chars' | 'words' | 'line'

interface SplitTextProps {
  text: string
  mode?: Mode
  as?: ElementType
  className?: string
  /** Class applied to every animated unit (the element GSAP targets). */
  unitClassName?: string
  style?: CSSProperties
}

/**
 * Masked text for reveal animations. The readable string is exposed once to
 * assistive tech; the split visual units are aria-hidden. Animate
 * `[data-split]` children from yPercent 110 → 0.
 */
export function SplitText({
  text,
  mode = 'chars',
  as: Tag = 'span',
  className,
  unitClassName,
  style,
}: SplitTextProps) {
  let visual: ReactNode
  if (mode === 'line') {
    visual = (
      <span className="mask">
        <span data-split className={unitClassName}>
          {text}
        </span>
      </span>
    )
  } else if (mode === 'chars') {
    visual = (
      <span className="mask">
        {[...text].map((ch, i) => (
          <span key={i} data-split className={unitClassName}>
            {ch === ' ' ? ' ' : ch}
          </span>
        ))}
      </span>
    )
  } else {
    const words = text.split(' ')
    visual = words.map((w, i) => (
      <span key={i}>
        <span className="mask">
          <span data-split className={unitClassName}>
            {w}
          </span>
        </span>
        {i < words.length - 1 ? ' ' : null}
      </span>
    ))
  }

  return (
    <Tag className={className} style={style}>
      <span className="sr-only">{text}</span>
      {/* not selectable, so copying the text yields the readable copy once */}
      <span aria-hidden="true" className="select-none">
        {visual}
      </span>
    </Tag>
  )
}
