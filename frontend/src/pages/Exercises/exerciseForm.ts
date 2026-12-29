import type { ExerciseName } from '../../types/exercise'
import { todayISO } from '../../utils/dates'

export interface ExerciseFormData {
  name: ExerciseName | ''
  weight: string
  reps: string
  sets: string
  notes: string
  date: string
}

export const emptyForm = (): ExerciseFormData => ({
  name: '',
  weight: '',
  reps: '',
  sets: '',
  notes: '',
  date: todayISO(),
})
