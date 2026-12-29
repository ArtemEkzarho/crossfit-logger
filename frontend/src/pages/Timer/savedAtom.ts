import { atomWithStorage } from 'jotai/utils'

/** An atom kept in localStorage. Saved values that are not valid any more are ignored. */
export function savedAtom<T>(key: string, initial: T, isValid: (value: unknown) => value is T) {
  return atomWithStorage<T>(
    key,
    initial,
    {
      getItem: (key, initial) => {
        try {
          const value: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
          return isValid(value) ? value : initial
        } catch {
          return initial
        }
      },
      setItem: (key, value) => {
        try {
          localStorage.setItem(key, JSON.stringify(value))
        } catch {
          // Forbidden or full: the value lasts until the page is closed
        }
      },
      removeItem: (key) => {
        try {
          localStorage.removeItem(key)
        } catch {
          // Same as above
        }
      },
    },
    { getOnInit: true }
  )
}
