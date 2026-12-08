import { sections, type SectionId } from '../config/site'

interface SectionLabelProps {
  id: SectionId
  title?: string
  aside?: string
  className?: string
}

/** "(02) — Selected Work ———— aside" editorial section marker. */
export function SectionLabel({ id, title, aside, className = '' }: SectionLabelProps) {
  const meta = sections.find((s) => s.id === id)
  return (
    <div className={`flex items-center gap-4 text-stone ${className}`} data-reveal="label">
      <span className="t-label text-gold">({meta?.index})</span>
      <span className="t-label text-ivory">{title ?? meta?.label}</span>
      <span className="hairline flex-1" />
      {aside ? <span className="t-label hidden sm:inline">{aside}</span> : null}
    </div>
  )
}
