import type { ExerciseMetric, UpdateWeightEntryData } from '../../../types/exercise'
import type { EditEntryState } from './EditEntryDialog'

/** Cleared optional fields are sent as null: the server keeps fields that are missing */
export function toUpdateData(form: EditEntryState, metric: ExerciseMetric): UpdateWeightEntryData {
  return {
    weight: metric === 'weight' && form.weight ? Number(form.weight) : undefined,
    reps: form.reps ? Number(form.reps) : null,
    sets: form.sets ? Number(form.sets) : null,
    notes: form.notes.trim() || null,
    date: form.date,
  }
}
