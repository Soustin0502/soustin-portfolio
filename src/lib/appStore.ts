import type { SectionId } from '../config/site'
import { createStore } from './store'

export const appStore = createStore({
  activeSection: 'top' as SectionId,
  menuOpen: false,
  /** Hero entrance finished — later sections may start their own motion. */
  introDone: false,
})
