import { z } from 'zod';
import { optionalDate, optionalInt } from '../../middleware/validateBody';
import { EXERCISE_NAMES, getExerciseMetric } from '../../models/Exercise';

const entryFields = {
  weight: z.number().min(1).max(300).optional(),
  reps: optionalInt(1, 500),
  sets: optionalInt(1, 10),
  notes: z.string().max(300).optional(),
  date: optionalDate,
};

export const updateEntrySchema = z.object(entryFields);

export const logWeightSchema = z
  .object({ name: z.enum(EXERCISE_NAMES, { error: 'Unknown exercise' }), ...entryFields })
  .superRefine((entry, ctx) => {
    const metric = getExerciseMetric(entry.name);
    if (entry[metric] === undefined) {
      ctx.addIssue({ code: 'custom', path: [metric], message: `Required for ${entry.name}` });
    }
  });
