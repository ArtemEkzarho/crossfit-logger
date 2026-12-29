import { atom } from 'jotai'
import type { ExerciseName } from '../../types/exercise'
import { EXERCISE_NAMES } from '../../types/exercise'
import type { Period } from './ChartFilters/PeriodSelector'
import { resolveMetric, type ChartMetric } from './metrics'

export const selectedExerciseAtom = atom<ExerciseName>(EXERCISE_NAMES[0])
export const periodAtom = atom<Period>(90)

// The user's choice is kept as is; a metric the exercise doesn't support falls back on read
const metricChoiceAtom = atom<ChartMetric>('e1rm')
export const metricAtom = atom(
  (get) => resolveMetric(get(metricChoiceAtom), get(selectedExerciseAtom)),
  (_get, set, metric: ChartMetric) => set(metricChoiceAtom, metric)
)

/** Users picked in the legend. Kept between exercises to compare with the same person. */
export const highlightedUsersAtom = atom<readonly string[]>([])
export const toggleHighlightedUserAtom = atom(null, (get, set, userId: string) => {
  const current = get(highlightedUsersAtom)
  set(
    highlightedUsersAtom,
    current.includes(userId) ? current.filter((id) => id !== userId) : [...current, userId]
  )
})
