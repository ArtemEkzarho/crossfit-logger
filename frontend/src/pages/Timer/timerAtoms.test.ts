import { createStore } from 'jotai'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  PRE_COUNTDOWN,
  audioSignalAtom,
  cancelAtom,
  currentRoundAtom,
  displaySecAtom,
  durationMinAtom,
  finishAtom,
  pauseAtom,
  phaseAtom,
  preCountdownAtom,
  resetAtom,
  setModeAtom,
  startAtom,
  statusAtom,
  tabataRoundsAtom,
  tickAtom,
  type Mode,
} from './timerAtoms'

let store: ReturnType<typeof createStore>
let signals: string[]

beforeEach(() => {
  vi.useFakeTimers()
  store = createStore()
  signals = []
  store.sub(audioSignalAtom, () => {
    const signal = store.get(audioSignalAtom)
    if (signal) signals.push(signal.event)
  })
})

afterEach(() => {
  vi.useRealTimers()
})

/** Time passes with the page open */
const run = (seconds: number) => {
  for (let i = 0; i < seconds; i++) sleep(1)
}

/** Time passes with the page frozen: phones stop timers in the background or with the screen off */
const sleep = (seconds: number) => {
  vi.advanceTimersByTime(seconds * 1000)
  store.set(tickAtom)
}

const start = (mode: Mode, durationMin = 1) => {
  store.set(setModeAtom, mode)
  store.set(durationMinAtom, durationMin)
  store.set(startAtom)
  run(PRE_COUNTDOWN)
  signals = []
}

const state = () => ({
  status: store.get(statusAtom),
  display: store.get(displaySecAtom),
  round: store.get(currentRoundAtom),
  phase: store.get(phaseAtom),
})

describe('get ready countdown', () => {
  it('counts down and then starts the workout', () => {
    store.set(startAtom)
    run(2)
    expect(store.get(preCountdownAtom)).toBe(3)

    run(3)
    expect(state()).toMatchObject({ status: 'running', display: 20 * 60 })
    expect(signals).toEqual(['countdown', 'countdown', 'countdown', 'countdown', 'transition'])
  })

  it('returns to the start when cancelled', () => {
    store.set(startAtom)
    run(2)
    store.set(cancelAtom)

    expect(state()).toMatchObject({ status: 'idle', display: 20 * 60 })
  })
})

describe('modes', () => {
  it('AMRAP counts down to the end with a signal in the last seconds', () => {
    start('AMRAP')
    run(56)
    expect(state()).toMatchObject({ status: 'running', display: 4 })
    expect(signals).toEqual([])

    run(4)
    expect(state()).toMatchObject({ status: 'done', display: 0 })
    expect(signals).toEqual(['countdown', 'countdown', 'countdown', 'done'])
  })

  it('EMOM starts a new round every minute', () => {
    start('EMOM', 2)
    run(59)
    expect(state()).toMatchObject({ display: 1, round: 1 })

    run(1)
    expect(state()).toMatchObject({ display: 60, round: 2 })
    expect(signals).toEqual(['countdown', 'countdown', 'countdown', 'transition'])

    run(60)
    expect(state()).toMatchObject({ status: 'done', display: 0, round: 2 })
    expect(signals[signals.length - 1]).toBe('done')
  })

  it('ForTime counts up', () => {
    start('ForTime')
    run(75)

    expect(state()).toMatchObject({ status: 'running', display: 75 })
    expect(signals).toEqual([])
  })

  it('Tabata alternates work and rest and ends with the last work', () => {
    store.set(tabataRoundsAtom, 2)
    start('Tabata')
    run(19)
    expect(state()).toMatchObject({ display: 1, round: 1, phase: 'work' })
    run(1)
    expect(state()).toMatchObject({ display: 10, round: 1, phase: 'rest' })
    run(10)
    expect(state()).toMatchObject({ display: 20, round: 2, phase: 'work' })
    run(19)
    expect(state()).toMatchObject({ status: 'running', display: 1, round: 2, phase: 'work' })
    run(1)
    expect(state()).toMatchObject({ status: 'done', display: 0, round: 2, phase: 'work' })
    expect(signals.filter((signal) => signal !== 'countdown')).toEqual([
      'transition',
      'transition',
      'done',
    ])
  })
})

describe('finishing', () => {
  it('keeps the result of ForTime', () => {
    start('ForTime')
    run(75)
    sleep(0.6)
    store.set(finishAtom)
    expect(state()).toMatchObject({ status: 'done', display: 75 })
    expect(signals).toEqual(['done'])

    run(10)
    expect(state()).toMatchObject({ status: 'done', display: 75 })
  })

  it('counts the time since the last tick', () => {
    start('ForTime')
    run(10)
    vi.advanceTimersByTime(3000)
    store.set(finishAtom)

    expect(state()).toMatchObject({ status: 'done', display: 13 })
  })

  it('does nothing unless the timer is running', () => {
    store.set(setModeAtom, 'ForTime')
    store.set(finishAtom)

    expect(state().status).toBe('idle')
  })
})

describe('after the phone was asleep', () => {
  it('shows the real time', () => {
    start('ForTime')
    run(10)
    sleep(125.4)

    expect(state()).toMatchObject({ status: 'running', display: 135 })
  })

  it('shows the right Tabata round, with at most one signal', () => {
    start('Tabata')
    run(5)
    sleep(80)

    expect(state()).toMatchObject({ display: 5, round: 3, phase: 'rest' })
    expect(signals.length).toBeLessThanOrEqual(1)
  })

  it('is done when the workout ended meanwhile', () => {
    start('AMRAP')
    sleep(600)

    expect(state()).toMatchObject({ status: 'done', display: 0 })
    expect(signals).toEqual(['done'])
  })

  it('has started the workout when the countdown ended meanwhile', () => {
    store.set(startAtom)
    run(1)
    sleep(14)

    expect(state()).toMatchObject({ status: 'running', display: 20 * 60 - 10 })
  })
})

it('keeps the signal of a second skipped by a late tick', () => {
  start('EMOM', 2)
  run(58)
  signals = []
  sleep(1.9)
  sleep(1.1)

  expect(state()).toMatchObject({ display: 59, round: 2 })
  expect(signals).toEqual(['countdown', 'transition'])
})

describe('pause', () => {
  it('does not count the time on pause and shows the countdown before resuming', () => {
    start('ForTime')
    run(10)
    store.set(pauseAtom)
    sleep(300)
    expect(state()).toMatchObject({ status: 'paused', display: 10 })

    store.set(startAtom)
    run(PRE_COUNTDOWN)
    expect(state()).toMatchObject({ status: 'running', display: 10 })
    run(1)
    expect(state().display).toBe(11)
  })

  it('keeps parts of a second, so that pauses do not add up to an error', () => {
    start('ForTime')
    for (let i = 0; i < 4; i++) {
      sleep(0.75)
      store.set(pauseAtom)
      store.set(startAtom)
      run(PRE_COUNTDOWN)
    }

    expect(state().display).toBe(3)
  })

  it('returns to the pause when resuming is cancelled', () => {
    start('ForTime')
    run(10)
    store.set(pauseAtom)
    store.set(startAtom)
    run(2)
    store.set(cancelAtom)

    expect(state()).toMatchObject({ status: 'paused', display: 10 })
  })

  it('starts over after a reset', () => {
    start('ForTime')
    run(10)
    store.set(pauseAtom)
    store.set(resetAtom)
    expect(state()).toMatchObject({ status: 'idle', display: 0 })

    start('ForTime')
    run(3)
    expect(state().display).toBe(3)
  })
})
