import type {
  ExerciseMetric,
  ExerciseName,
  LogEntryData,
  UpdateWeightEntryData,
  WeightEntry,
} from '../../types/exercise'
import { getExerciseMetric } from '../../types/exercise'
import { todayISO } from '../../utils/dates'
import { stepNumber, type StepRange } from '../../utils/step'

export type SetField = 'weight' | 'reps' | 'sets'

/** One line of the form: equal sets. Texts as typed, so that they can be empty or wrong. */
export interface SetRow extends Record<SetField, string> {
  id: number
}

export interface EntryForm {
  name: ExerciseName | ''
  date: string
  notes: string
  rows: SetRow[]
}

export type FieldError = 'required' | 'range' | 'whole'

// The same limits as on the server
export const RANGES: Record<SetField, StepRange> = {
  weight: { min: 1, max: 300, step: 2.5 },
  reps: { min: 1, max: 500, step: 1 },
  sets: { min: 1, max: 10, step: 1 },
}
export const MAX_ROWS = 10

const PLATES_STEP = RANGES.weight.step
const EMPTY_BAR = 20

export const emptyForm = (name: ExerciseName | '' = ''): EntryForm => ({
  name,
  date: todayISO(),
  notes: '',
  rows: [{ id: 1, weight: '', reps: '', sets: '' }],
})

export const getFormMetric = ({ name }: EntryForm): ExerciseMetric =>
  name ? getExerciseMetric(name) : 'weight'

const toRow = ({ weight, reps, sets }: WeightEntry, id: number): SetRow => ({
  id,
  weight: weight?.toString() ?? '',
  reps: reps?.toString() ?? '',
  sets: sets?.toString() ?? '',
})

export const formFromEntry = (name: ExerciseName, entry: WeightEntry): EntryForm => ({
  name,
  date: entry.date.slice(0, 10),
  notes: entry.notes ?? '',
  rows: [toRow(entry, 1)],
})

/** Undefined for an empty field, NaN for anything but a number. A comma is a decimal point too. */
export function parseField(text: string): number | undefined {
  const trimmed = text.trim().replace(',', '.')
  return trimmed === '' ? undefined : Number(trimmed)
}

// ── Checks ────────────────────────────────────────────────────────────────────

interface CheckOptions {
  /** Entries logged before reps became required can stay without them */
  isRepsOptional?: boolean
}

export function getRowErrors(
  row: SetRow,
  metric: ExerciseMetric,
  { isRepsOptional = false }: CheckOptions = {}
): Partial<Record<SetField, FieldError>> {
  const isRequired = {
    weight: metric === 'weight',
    reps: metric === 'reps' || !isRepsOptional,
    sets: false,
  }

  const errors: Partial<Record<SetField, FieldError>> = {}
  for (const field of ['weight', 'reps', 'sets'] as const) {
    const value = parseField(row[field])
    const { min, max } = RANGES[field]
    if (value === undefined) {
      if (isRequired[field]) errors[field] = 'required'
    } else if (!(value >= min && value <= max)) errors[field] = 'range'
    else if (field !== 'weight' && !Number.isInteger(value)) errors[field] = 'whole'
  }
  return errors
}

export function isFormValid(form: EntryForm, options?: CheckOptions): boolean {
  const metric = getFormMetric(form)
  return (
    form.name !== '' &&
    form.date !== '' &&
    form.rows.every((row) => Object.keys(getRowErrors(row, metric, options)).length === 0)
  )
}

/** Whether closing the form would lose something typed */
export function isFormDirty(form: EntryForm, initial: EntryForm): boolean {
  const typed = ({ notes, rows }: EntryForm) =>
    JSON.stringify([notes, rows.map(({ weight, reps, sets }) => [weight, reps, sets])])
  return typed(form) !== typed(initial)
}

// ── Editing ───────────────────────────────────────────────────────────────────

/** Adds a copy of the last set: usually only one number changes */
export function addRow(rows: SetRow[]): SetRow[] {
  const id = Math.max(...rows.map((row) => row.id)) + 1
  return [...rows, { ...rows[rows.length - 1], id }]
}

export function fillFromSession(form: EntryForm, entries: WeightEntry[]): EntryForm {
  // New ids, so that the fields don't keep anything from the previous rows
  const firstId = Math.max(...form.rows.map((row) => row.id)) + 1
  return {
    ...form,
    rows: entries.slice(0, MAX_ROWS).map((entry, i) => toRow(entry, firstId + i)),
  }
}

/** The text after pressing − or +. An empty field gets the value to start from. */
export function stepValue(
  field: SetField,
  text: string,
  direction: 1 | -1,
  metric: ExerciseMetric = 'weight'
): string {
  const value = parseField(text)
  if (value === undefined || Number.isNaN(value)) {
    if (field !== 'weight') return '1'
    return String(metric === 'weight' ? EMPTY_BAR : PLATES_STEP)
  }
  return String(stepNumber(value, direction, RANGES[field]))
}

/** The closest weight that can be loaded with ordinary plates */
export const roundToPlates = (weight: number): number =>
  Math.max(PLATES_STEP, Math.round(weight / PLATES_STEP) * PLATES_STEP)

// ── Saving ────────────────────────────────────────────────────────────────────

export function toEntries({ rows, notes, date }: EntryForm): LogEntryData[] {
  return rows.map((row, i) => ({
    weight: parseField(row.weight),
    reps: parseField(row.reps),
    sets: parseField(row.sets),
    // The notes are about the whole session, so they are not repeated in every entry
    notes: (i === 0 && notes.trim()) || undefined,
    date,
  }))
}

/** Cleared optional fields are sent as null: the server keeps fields that are missing */
export function toUpdateData({ rows, notes, date }: EntryForm): UpdateWeightEntryData {
  const [row] = rows
  return {
    weight: parseField(row.weight) ?? null,
    reps: parseField(row.reps) ?? null,
    sets: parseField(row.sets) ?? null,
    notes: notes.trim() || null,
    date,
  }
}
