import { SHOW_PLACEHOLDERS } from '../config/site'

interface PlaceholderProps {
  /** What is missing, e.g. "Role & contribution". */
  label: string
  /** Where to add it — shown to make replacement obvious. */
  where?: string
  className?: string
  block?: boolean
}

/** Clearly identifiable marker for content that has not been supplied yet. */
export function Placeholder({ label, where, className = '', block = false }: PlaceholderProps) {
  if (!SHOW_PLACEHOLDERS) return null
  return (
    <span
      className={`placeholder ${block ? 'w-full justify-between py-4' : ''} ${className}`}
      title={where ? `Add in ${where}` : undefined}
    >
      <span aria-hidden="true">+</span>
      <span>To add — {label}</span>
      {where && block ? <span className="hidden opacity-60 normal-case tracking-normal md:inline">{where}</span> : null}
    </span>
  )
}
