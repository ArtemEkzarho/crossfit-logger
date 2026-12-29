import { createStore } from 'jotai'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

let saved: Map<string, string>

beforeEach(() => {
  saved = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
    removeItem: (key: string) => saved.delete(key),
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

/** Loads the page anew: only what is in localStorage is left */
const openPage = async () => {
  vi.resetModules()
  const atoms = await import('./timerAtoms')
  const store = createStore()
  const settings = () => [
    store.get(atoms.modeAtom),
    store.get(atoms.durationMinAtom),
    store.get(atoms.tabataWorkAtom),
    store.get(atoms.tabataRestAtom),
    store.get(atoms.tabataRoundsAtom),
  ]
  return { atoms, store, settings }
}

const DEFAULTS = ['AMRAP', 20, 20, 10, 8]

it('keeps the settings after a reload', async () => {
  const { atoms, store } = await openPage()
  store.set(atoms.setModeAtom, 'Tabata')
  store.set(atoms.durationMinAtom, 12)
  store.set(atoms.tabataWorkAtom, 40)
  store.set(atoms.tabataRestAtom, 15)
  store.set(atoms.tabataRoundsAtom, 5)

  expect((await openPage()).settings()).toEqual(['Tabata', 12, 40, 15, 5])
})

it.each(['"abc"', '0', '100000', '7.5', 'null', '{broken'])(
  'ignores a saved value that is not allowed: %s',
  async (value) => {
    const { atoms, store } = await openPage()
    store.set(atoms.setModeAtom, 'EMOM')
    store.set(atoms.durationMinAtom, 12)
    store.set(atoms.tabataWorkAtom, 40)
    store.set(atoms.tabataRestAtom, 15)
    store.set(atoms.tabataRoundsAtom, 5)
    expect(saved.size).toBe(5)
    for (const key of saved.keys()) saved.set(key, value)

    expect((await openPage()).settings()).toEqual(DEFAULTS)
  }
)

it('works when the browser forbids storage', async () => {
  const forbid = () => {
    throw new Error('SecurityError')
  }
  vi.stubGlobal('localStorage', { getItem: forbid, setItem: forbid, removeItem: forbid })
  const { atoms, store, settings } = await openPage()
  expect(settings()).toEqual(DEFAULTS)

  store.set(atoms.durationMinAtom, 12)
  expect(store.get(atoms.durationMinAtom)).toBe(12)
})
