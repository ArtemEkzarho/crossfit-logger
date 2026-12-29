import { useTranslation } from 'react-i18next'
import type { ExerciseMetric, WeightEntry } from '../../types/exercise'

/** "80 kg × 5 × 3", or "12 reps × 3 (+20 kg)" for a bodyweight exercise */
export function useEntryFormatter() {
  const { t, i18n } = useTranslation()
  const kg = (value: number) => `${value.toLocaleString(i18n.language)}${t('dashboard.unit.kg')}`

  return ({ weight, reps, sets }: WeightEntry, metric: ExerciseMetric) => {
    const setsPart = sets != null && sets > 1 && reps != null ? ` × ${sets}` : ''
    if (metric === 'weight') {
      return `${weight == null ? '—' : kg(weight)}${reps == null ? '' : ` × ${reps}`}${setsPart}`
    }
    const added = weight == null ? '' : ` (+${kg(weight)})`
    return `${reps ?? '—'}${t('dashboard.unit.reps')}${setsPart}${added}`
  }
}
