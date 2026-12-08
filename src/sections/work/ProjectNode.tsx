import type { Ref } from 'react'
import type { Project } from '../../data/projects'
import { ArrowUpRight } from '../../components/Icons'
import { CoverArt } from './CoverArt'

interface ProjectNodeProps {
  project: Project
  index: number
  hovered: boolean
  dimmed: boolean
  hidden: boolean
  ref?: Ref<HTMLButtonElement>
  onOpen: (el: HTMLButtonElement) => void
  onHover: (on: boolean) => void
}

/**
 * A project on the orbit: one slim, equal-height row — cover, number,
 * title (up to two lines) and category. Hover/focus lights the card and the
 * ring; the project's summary appears in the section caption, so nothing
 * floats over the artwork.
 */
export function ProjectNode({ project, index, hovered, dimmed, hidden, ref, onOpen, onHover }: ProjectNodeProps) {
  return (
    <button
      ref={ref}
      type="button"
      data-node-id={project.id}
      data-cursor="Open"
      aria-label={`Open ${project.title} — ${project.category}`}
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : 0}
      onClick={(e) => onOpen(e.currentTarget)}
      onPointerEnter={() => onHover(true)}
      onPointerLeave={() => onHover(false)}
      onFocus={() => onHover(true)}
      onBlur={() => onHover(false)}
      className="group pointer-events-auto absolute left-0 top-0 w-[236px] text-left will-change-transform focus-visible:outline-none"
      style={{ visibility: 'hidden' }}
    >
      <span
        className={`relative flex h-[86px] items-center gap-3 border bg-ink-2/80 p-2.5 pr-3 backdrop-blur-md transition-[opacity,filter,transform,border-color,box-shadow] duration-500 ease-[var(--ease-expo)] ${
          hovered ? 'scale-[1.04] border-gold/80 shadow-[0_0_34px_rgb(255_179_71/0.32)]' : 'scale-100 border-line-strong'
        } ${dimmed ? 'opacity-35 saturate-0' : 'opacity-100'} group-focus-visible:border-gold group-focus-visible:shadow-[0_0_0_1px_var(--color-gold)]`}
      >
        <span className="relative block h-[56px] w-[84px] shrink-0 overflow-hidden">
          <CoverArt project={project} label={false} />
          <span className={`absolute inset-0 bg-gold/20 mix-blend-overlay transition-opacity duration-500 ${hovered ? 'opacity-100' : 'opacity-0'}`} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col justify-center gap-[3px]">
          <span className="flex items-center justify-between">
            <span className="t-label text-[9.5px] text-gold">{String(index + 1).padStart(2, '0')}</span>
            <ArrowUpRight
              width={12}
              height={12}
              className={`transition-[color,transform] duration-500 ${hovered ? '-translate-y-0.5 translate-x-0.5 text-gold' : 'text-ivory/35'}`}
            />
          </span>
          <span className="t-condensed line-clamp-2 text-[16px] font-medium leading-[1.05] text-ivory">{project.title}</span>
          <span className="truncate text-[10.5px] leading-tight text-stone" title={project.category}>
            {project.category}
          </span>
        </span>
      </span>
    </button>
  )
}
