import { z } from 'zod';
import { calendarDate, optionalInt } from '../../middleware/validateBody';
import { WOD_TYPES } from '../../models/Wod';

const MAX_COUNT = 10_000;
// 999 minutes 59 seconds, the most the result form accepts
const MAX_TIME_SECONDS = 999 * 60 + 59;

const notes = z.string().trim().max(1000).optional();

const movementSchema = z.object({
  name: z.string().trim().min(1).max(100),
  reps: optionalInt(1, MAX_COUNT),
  weight: z.number().min(0).max(1000).optional(),
  sets: optionalInt(1, MAX_COUNT),
});

export const createWodSchema = z.object({
  date: calendarDate,
  type: z.enum(WOD_TYPES),
  name: z.string().trim().max(100).optional(),
  movements: z.array(movementSchema).max(50).optional(),
  notes,
});

export const addResultSchema = z.object({
  timeSeconds: optionalInt(0, MAX_TIME_SECONDS),
  rounds: optionalInt(0, MAX_COUNT),
  reps: optionalInt(0, MAX_COUNT),
  totalReps: optionalInt(0, MAX_COUNT),
  notes,
  rxd: z.boolean().optional(),
});
