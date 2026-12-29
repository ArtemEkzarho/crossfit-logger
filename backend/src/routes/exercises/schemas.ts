import { z } from 'zod'
import { calendarDate, optionalInt } from '../../middleware/validateBody'
import { EXERCISE_NAMES, getExerciseMetric } from '../../models/Exercise'

const entryFields = {
  weight: z.number().min(1).max(300).optional(),
  reps: optionalInt(1, 500),
  sets: optionalInt(1, 10),
  notes: z.string().max(300).optional(),
  date: calendarDate,
}

// Missing fields stay unchanged, null removes the field
export const updateEntrySchema = z.object({
  weight: entryFields.weight.nullable(),
  reps: entryFields.reps.nullable(),
  sets: entryFields.sets.nullable(),
  notes: entryFields.notes.nullable(),
  date: calendarDate.optional(),
})

export const logWeightSchema = z
  .object({ name: z.enum(EXERCISE_NAMES, { error: 'Unknown exercise' }), ...entryFields })
  .superRefine((entry, ctx) => {
    const metric = getExerciseMetric(entry.name)
    if (entry[metric] === undefined) {
      ctx.addIssue({ code: 'custom', path: [metric], message: `Required for ${entry.name}` })
    }
  })

// Whether weight or reps are required depends on the exercise, which is in the path
export const logEntriesSchema = z.object({
  entries: z.array(z.object(entryFields)).min(1).max(10),
})
