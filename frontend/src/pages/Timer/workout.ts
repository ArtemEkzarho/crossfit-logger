export const MODES = ['AMRAP', 'EMOM', 'ForTime', 'Tabata'] as const
export type Mode = (typeof MODES)[number]
export type Phase = 'work' | 'rest'
export type AudioEvent = 'countdown' | 'transition' | 'done'

export interface Workout {
  mode: Mode
  durationMin: number
  tabataWork: number
  tabataRest: number
  tabataRounds: number
}

export interface Moment {
  round: number
  phase: Phase
  /** Seconds left in the current interval; null when the mode has none */
  remaining: number | null
}

const COUNTDOWN_SIGNALS = 3
/** A longer gap means that the page was asleep, not that a tick was late */
const MAX_LATE_SECONDS = 2

/** Length of the workout in seconds; null when it has no end */
export function getTotal(workout: Workout): number | null {
  if (workout.mode === 'ForTime') return null
  if (workout.mode === 'Tabata') {
    const { tabataWork, tabataRest, tabataRounds } = workout
    // There is nothing to rest for after the last round
    return (tabataWork + tabataRest) * tabataRounds - tabataRest
  }
  return workout.durationMin * 60
}

/** Where the workout is after the given number of whole seconds, before its end */
export function getMoment(workout: Workout, elapsed: number): Moment {
  const { mode, durationMin, tabataWork, tabataRest } = workout

  if (mode === 'ForTime') return { round: 1, phase: 'work', remaining: null }
  if (mode === 'AMRAP') return { round: 1, phase: 'work', remaining: durationMin * 60 - elapsed }
  if (mode === 'EMOM') {
    return { round: Math.floor(elapsed / 60) + 1, phase: 'work', remaining: 60 - (elapsed % 60) }
  }

  const cycle = tabataWork + tabataRest
  const inCycle = elapsed % cycle
  const isWork = inCycle < tabataWork
  return {
    round: Math.floor(elapsed / cycle) + 1,
    phase: isWork ? 'work' : 'rest',
    remaining: (isWork ? tabataWork : cycle) - inCycle,
  }
}

function getSignalAt(workout: Workout, second: number): AudioEvent | null {
  const total = getTotal(workout)
  if (total !== null && second >= total) return 'done'

  const current = getMoment(workout, second)
  const previous = getMoment(workout, second - 1)
  if (current.round !== previous.round || current.phase !== previous.phase) return 'transition'
  return current.remaining !== null && current.remaining <= COUNTDOWN_SIGNALS ? 'countdown' : null
}

/** The most important signal of the seconds passed since the last tick */
export function getSignal(workout: Workout, from: number, to: number): AudioEvent | null {
  const start = to - from > MAX_LATE_SECONDS ? to : from + 1
  const signals = new Set<AudioEvent | null>()
  for (let second = start; second <= to; second++) signals.add(getSignalAt(workout, second))
  return (['done', 'transition', 'countdown'] as const).find((event) => signals.has(event)) ?? null
}
