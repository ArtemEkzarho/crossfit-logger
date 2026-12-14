import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import type { ExerciseMetric, WeightEntry } from '../../types/exercise'

export function useFormatters() {
  const { t, i18n } = useTranslation()
  const locale = i18n.language

  return useMemo(() => {
    const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 })
    const signed = new Intl.NumberFormat(locale, {
      maximumFractionDigits: 1,
      signDisplay: 'exceptZero',
    })
    const shortDate = new Intl.DateTimeFormat(locale, {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    })
    const fullDate = new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    })

    const formatValue = (value: number, unit: ExerciseMetric) =>
      `${number.format(value)}${t(unit === 'reps' ? 'dashboard.unit.reps' : 'dashboard.unit.kg')}`

    return {
      formatValue,
      formatChange: (value: number, unit: ExerciseMetric) =>
        `${signed.format(value)}${t(unit === 'reps' ? 'dashboard.unit.reps' : 'dashboard.unit.kg')}`,
      formatPercent: (value: number) => `${signed.format(value)}%`,
      formatShortDate: (day: number) => shortDate.format(day),
      formatDate: (day: number) => fullDate.format(day),
      /** "100 kg × 5 × 3" or "20 reps × 3" */
      formatEntry: (entry: WeightEntry, unit: ExerciseMetric) => {
        const parts =
          unit === 'reps'
            ? [entry.reps != null && formatValue(entry.reps, 'reps'), entry.sets]
            : [
                entry.weight != null && formatValue(entry.weight, 'weight'),
                // Sets without reps would read as reps
                entry.reps,
                entry.reps != null && entry.sets,
              ]
        return parts.filter(Boolean).join(' × ')
      },
    }
  }, [t, locale])
}
