import { sections } from '../config/site'
import { appStore } from '../lib/appStore'
import { useStore } from '../lib/store'
import { go } from './Nav'

/**
 * A quiet index on the right edge (wide screens): one tick per chapter of the
 * page, the current one lengthened in gold. Labels appear on hover; clicking
 * travels there. Hidden over the hero, where the composition needs the edge.
 */
export function SectionRail() {
  const active = useStore(appStore, (s) => s.activeSection)
  const menuOpen = useStore(appStore, (s) => s.menuOpen)
  const items = sections.filter((s) => s.id !== 'top')
  const show = active !== 'top' && !menuOpen
  return (
    <nav
      aria-label="Section index"
      className={`fixed right-3 top-1/2 z-40 hidden -translate-y-1/2 transition-opacity duration-700 xl:block ${show ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
    >
      <ol className="flex flex-col items-end gap-2.5">
        {items.map((s) => {
          const on = s.id === active
          return (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                onClick={go(s.id)}
                aria-current={on ? 'location' : undefined}
                aria-label={`${s.index} ${s.label}`}
                className="group flex items-center gap-2 py-1"
              >
                <span
                  className={`t-label whitespace-nowrap rounded-sm bg-ink/80 px-1.5 py-1 text-[9.5px] text-ivory opacity-0 backdrop-blur transition-[opacity,transform] duration-500 ease-[var(--ease-expo)] translate-x-2 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100`}
                >
                  {s.label}
                </span>
                <span className={`t-num text-[10px] transition-colors duration-500 ${on ? 'text-gold' : 'text-stone/60 group-hover:text-ivory'}`}>{s.index}</span>
                <span
                  className={`block h-px transition-all duration-700 ease-[var(--ease-expo)] ${on ? 'w-6 bg-gold shadow-[0_0_8px_#FFB347]' : 'w-2.5 bg-ivory/30 group-hover:w-4 group-hover:bg-ivory/70'}`}
                />
              </a>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
