import mongoose, { Schema, Document, Types } from 'mongoose'

// Allowed exercises - extend these lists as needed, keep in sync with the frontend
// Barbell - weight is required
const WEIGHT_EXERCISES = [
  'Deadlift',
  'Power Clean',
  'Squat Clean',
  'Clean and Jerk',
  'Hang Power Clean',
  'Bench Press',
  'Front Squat',
  'Back Squat',
  'Overhead Squat',
  'Push Press',
  'Strict Press',
  'Thruster',
  'Power Snatch',
  'Hang Power Snatch',
  'Snatch',
  'Back Lunges',
] as const

// Bodyweight - reps are required
const REPS_EXERCISES = [
  'Push Up',
  'Pull Up',
  'Handstand Push Up',
  'Muscle Up',
  'Ring Dip',
  'Toes to Bar',
  'Sit Up',
  'Air Squat',
  'Burpee',
  'Box Jump',
  'Double Under',
] as const

export const EXERCISE_NAMES = [...WEIGHT_EXERCISES, ...REPS_EXERCISES] as const
export type ExerciseName = (typeof EXERCISE_NAMES)[number]

export function isExerciseName(name: string): name is ExerciseName {
  return (EXERCISE_NAMES as readonly string[]).includes(name)
}

export function getExerciseMetric(name: ExerciseName): 'weight' | 'reps' {
  return (REPS_EXERCISES as readonly string[]).includes(name) ? 'reps' : 'weight'
}

export interface IWeightEntry {
  _id: Types.ObjectId
  weight: number
  reps?: number
  sets?: number
  notes?: string
  date: Date
}

export interface IExercise extends Document {
  userId: string
  name: ExerciseName
  weightHistory: IWeightEntry[]
  createdAt: Date
  updatedAt: Date
}

const WeightEntrySchema = new Schema<IWeightEntry>({
  weight: {
    type: Number,
    min: [1, 'Weight must be at least 1 kg'],
    max: [300, 'Weight cannot exceed 300 kg'],
  },
  reps: {
    type: Number,
    min: [1, 'Reps must be at least 1'],
    max: [500, 'Reps cannot exceed 500'],
  },
  sets: {
    type: Number,
    min: [1, 'Sets must be at least 1'],
    max: [10, 'Sets cannot exceed 10'],
  },
  notes: {
    type: String,
    maxlength: [300, 'Notes cannot exceed 300 characters'],
  },
  date: {
    type: Date,
    required: true,
    default: Date.now,
  },
})

const ExerciseSchema = new Schema<IExercise>(
  {
    userId: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      required: true,
      enum: {
        values: EXERCISE_NAMES,
        message: '{VALUE} is not a valid exercise. Allowed exercises: ' + EXERCISE_NAMES.join(', '),
      },
    },
    weightHistory: {
      type: [WeightEntrySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
)

// One exercise per type per user
ExerciseSchema.index({ userId: 1, name: 1 }, { unique: true })

export default mongoose.model<IExercise>('Exercise', ExerciseSchema)
