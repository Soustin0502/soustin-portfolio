/**
 * Minimal external store. React subscribes with selectors; imperative code
 * (GSAP callbacks, R3F frames) can read/write without triggering renders.
 */
import { useSyncExternalStore } from 'react'

export interface Store<T> {
  get: () => T
  set: (partial: Partial<T> | ((state: T) => Partial<T>)) => void
  subscribe: (listener: () => void) => () => void
}

export function createStore<T extends object>(initial: T): Store<T> {
  let state = initial
  const listeners = new Set<() => void>()
  return {
    get: () => state,
    set: (partial) => {
      const next = typeof partial === 'function' ? partial(state) : partial
      let changed = false
      for (const key in next) {
        if (!Object.is(state[key as keyof T], next[key as keyof T])) {
          changed = true
          break
        }
      }
      if (!changed) return
      state = { ...state, ...next }
      listeners.forEach((l) => l())
    },
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

/** Selectors should return primitives or stable references. */
export function useStore<T extends object, S>(store: Store<T>, selector: (state: T) => S): S {
  return useSyncExternalStore(
    store.subscribe,
    () => selector(store.get()),
    () => selector(store.get()),
  )
}
