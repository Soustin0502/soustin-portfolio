import { DISCIPLINES, TECH_FILTERS, projects, matchesFilters, type Discipline, type TechGroup } from '../../data/projects'
import { useStore } from '../../lib/store'
import { universe } from './universe'
import { content } from '../../content'

interface GroupProps<T extends string> {
  id: string
  label: string
  options: { id: T; label: string }[]
  value: T
  count: (id: T) => number
  onChange: (id: T) => void
  layout: 'stack' | 'scroll'
}

function FilterGroup<T extends string>({ id, label, options, value, count, onChange, layout }: GroupProps<T>) {
  return (
    <div role="group" aria-labelledby={id} className={layout === 'scroll' ? 'flex items-center gap-4' : ''}>
      <p id={id} className="t-label mb-2.5 shrink-0 text-[10px] text-stone">
        {label}
      </p>
      <ul
        className={
          layout === 'scroll'
            ? '-mb-2.5 flex gap-x-4 overflow-x-auto pb-2.5 [scrollbar-width:none]'
            : 'flex max-w-[min(760px,60vw)] flex-wrap gap-x-1 gap-y-1.5'
        }
      >
        {options.map((o, i) => {
          const n = count(o.id)
          const on = value === o.id
          return (
            <li key={o.id} className="flex shrink-0 items-center">
              {layout === 'stack' && i > 0 ? (
                <span aria-hidden="true" className="mr-1 text-ivory/20">
                  /
                </span>
              ) : null}
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onChange(o.id)}
                className={`group relative flex items-center gap-1.5 whitespace-nowrap px-1 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors duration-300 ${on ? 'text-ivory' : n === 0 ? 'text-ivory/30 hover:text-ivory/60' : 'text-ivory/60 hover:text-ivory'}`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1 w-1 rounded-full bg-gold shadow-[0_0_8px_#FFB347] transition-transform duration-300 ${on ? 'scale-100' : 'scale-0'}`}
                />
                {o.label}
                <sup className={`t-num text-[9px] tracking-normal ${on ? 'text-gold' : 'text-stone/70'}`} aria-label={`${n} projects`}>
                  {n}
                </sup>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Discipline × technology filters. Counts reflect the other active filter. */
export function Filters({ layout = 'stack' }: { layout?: 'stack' | 'scroll' }) {
  const discipline = useStore(universe, (s) => s.discipline)
  const tech = useStore(universe, (s) => s.tech)
  const countD = (d: Discipline | 'all') => projects.filter((p) => matchesFilters(p, d, tech)).length
  const countT = (t: TechGroup | 'all') => projects.filter((p) => matchesFilters(p, discipline, t)).length
  return (
    <div className={layout === 'scroll' ? 'space-y-3' : 'space-y-5'}>
      <FilterGroup
        id="filter-discipline"
        label={content.labels.filterDiscipline}
        options={DISCIPLINES}
        value={discipline}
        count={countD}
        onChange={(d) => universe.set({ discipline: d })}
        layout={layout}
      />
      <FilterGroup
        id="filter-tech"
        label={content.labels.filterTech}
        options={TECH_FILTERS}
        value={tech}
        count={countT}
        onChange={(t) => universe.set({ tech: t })}
        layout={layout}
      />
    </div>
  )
}
