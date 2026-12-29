import { atom, type Getter, type Setter } from 'jotai'
import type { StepRange } from '../../utils/step'
import { savedAtom } from './savedAtom'
import {
  DURATION_RANGE,
  TABATA_REST_RANGE,
  TABATA_ROUNDS_RANGE,
  TABATA_WORK_RANGE,
  isInRange,
} from './settings'
import {
  MODES,
  getMoment,
  getSignal,
  getTotal,
  type AudioEvent,
  type Mode,
  type Moment,
  type Workout,
} from './workout'

export type { Mode }
export type Status = 'idle' | 'countdown' | 'running' | 'paused' | 'done'

export const PRE_COUNTDOWN = 5

// ── Config atoms (persist across resets and reloads) ──────────────────────────

const settingAtom = (key: string, initial: number, range: StepRange) =>
  savedAtom(key, initial, (value) => isInRange(value, range))

export const modeAtom = savedAtom<Mode>('timer.mode', 'AMRAP', (value): value is Mode =>
  MODES.includes(value as Mode)
)
export const durationMinAtom = settingAtom('timer.durationMin', 20, DURATION_RANGE)
export const tabataWorkAtom = settingAtom('timer.tabataWork', 20, TABATA_WORK_RANGE)
export const tabataRestAtom = settingAtom('timer.tabataRest', 10, TABATA_REST_RANGE)
export const tabataRoundsAtom = settingAtom('timer.tabataRounds', 8, TABATA_ROUNDS_RANGE)

const workoutAtom = atom<Workout>((get) => ({
  mode: get(modeAtom),
  durationMin: get(durationMinAtom),
  tabataWork: get(tabataWorkAtom),
  tabataRest: get(tabataRestAtom),
  tabataRounds: get(tabataRoundsAtom),
}))

// ── Runtime atoms (cleared on reset) ─────────────────────────────────────────

// Phones stop intervals in the background and with the screen off, so time is never counted in
// ticks: it is always the difference between clock readings.

const currentStatusAtom = atom<Status>('idle')
export const statusAtom = atom((get) => get(currentStatusAtom))
/** Clock reading when the countdown or the current run began */
const startedAtAtom = atom(0)
/** Time of the runs before the last pause */
const previousMsAtom = atom(0)
/** Whole seconds on the timer as of the last tick */
const elapsedAtom = atom(0)
const currentPreCountdownAtom = atom(PRE_COUNTDOWN)
export const preCountdownAtom = atom((get) => get(currentPreCountdownAtom))

// New object per emission → useEffect always re-fires even for repeated events
export const audioSignalAtom = atom<{ event: AudioEvent } | null>(null)

// ── Derived atoms ─────────────────────────────────────────────────────────────

export const isActiveAtom = atom((get) => {
  const s = get(statusAtom)
  return s === 'running' || s === 'paused' || s === 'countdown'
})

const momentAtom = atom<Moment>((get) => {
  const workout = get(workoutAtom)
  // The end belongs to the last round, not to the next one
  if (get(statusAtom) === 'done' && workout.mode !== 'ForTime') {
    return { ...getMoment(workout, get(elapsedAtom) - 1), remaining: 0 }
  }
  return getMoment(workout, get(elapsedAtom))
})

export const currentRoundAtom = atom((get) => get(momentAtom).round)
export const phaseAtom = atom((get) => get(momentAtom).phase)
export const displaySecAtom = atom((get) => get(momentAtom).remaining ?? get(elapsedAtom))

export const timerColorAtom = atom((get) => {
  const status = get(statusAtom)
  if (status === 'done') return 'error.main'
  if (status !== 'running') return 'text.secondary'
  const { remaining } = get(momentAtom)
  if (remaining !== null && remaining <= 3) return 'warning.main'
  return 'success.main'
})

// ── Action atoms ──────────────────────────────────────────────────────────────

/** Starts or resumes, after a countdown */
export const startAtom = atom(null, (_get, set) => {
  set(currentStatusAtom, 'countdown')
  set(currentPreCountdownAtom, PRE_COUNTDOWN)
  set(startedAtAtom, Date.now())
})

export const pauseAtom = atom(null, (get, set) => {
  set(tickAtom)
  if (get(statusAtom) !== 'running') return
  set(previousMsAtom, get(previousMsAtom) + Date.now() - get(startedAtAtom))
  set(currentStatusAtom, 'paused')
})

/** Stops a workout without an end of its own and keeps the time as the result */
export const finishAtom = atom(null, (get, set) => {
  set(tickAtom)
  if (get(statusAtom) !== 'running') return
  set(currentStatusAtom, 'done')
  set(audioSignalAtom, { event: 'done' })
})

export const resetAtom = atom(null, (_get, set) => {
  set(currentStatusAtom, 'idle')
  set(previousMsAtom, 0)
  set(elapsedAtom, 0)
  set(currentPreCountdownAtom, PRE_COUNTDOWN)
  set(audioSignalAtom, null)
})

/** Cancels the countdown: back to the pause, or to the start if nothing has been done yet */
export const cancelAtom = atom(null, (get, set) => {
  if (get(previousMsAtom) > 0) set(currentStatusAtom, 'paused')
  else set(resetAtom)
})

export const setModeAtom = atom(null, (_get, set, mode: Mode) => {
  set(modeAtom, mode)
  set(resetAtom)
})

function tickCountdown(get: Getter, set: Setter) {
  const passed = Date.now() - get(startedAtAtom)
  const next = Math.max(0, PRE_COUNTDOWN - Math.floor(passed / 1000))
  if (next === get(currentPreCountdownAtom)) return

  if (next > 0) {
    set(currentPreCountdownAtom, next)
    set(audioSignalAtom, { event: 'countdown' })
  } else {
    set(currentStatusAtom, 'running')
    set(startedAtAtom, get(startedAtAtom) + PRE_COUNTDOWN * 1000)
    set(audioSignalAtom, { event: 'transition' }) // GO!
  }
}

/** Brings the timer up to date. Can be called at any moment and as often as needed. */
export const tickAtom = atom(null, (get, set) => {
  if (get(statusAtom) === 'countdown') tickCountdown(get, set)
  if (get(statusAtom) !== 'running') return

  const workout = get(workoutAtom)
  const total = getTotal(workout) ?? Infinity
  const previous = get(elapsedAtom)
  const passedMs = get(previousMsAtom) + Date.now() - get(startedAtAtom)
  const elapsed = Math.min(total, Math.floor(passedMs / 1000))
  // The clock can also be set back
  if (elapsed <= previous) return

  set(elapsedAtom, elapsed)
  if (elapsed >= total) set(currentStatusAtom, 'done')
  const event = getSignal(workout, previous, elapsed)
  if (event) set(audioSignalAtom, { event })
})
