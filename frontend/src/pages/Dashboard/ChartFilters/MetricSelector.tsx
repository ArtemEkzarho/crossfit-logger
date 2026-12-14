import { FormControl, InputLabel, MenuItem, Select } from '@mui/material'
import { useAtom, useAtomValue } from 'jotai'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { getExerciseMetric } from '../../../types/exercise'
import { metricAtom, selectedExerciseAtom } from '../atoms'
import { getAvailableMetrics, type ChartMetric } from '../metrics'

export default function MetricSelector() {
  const { t } = useTranslation()
  const exercise = useAtomValue(selectedExerciseAtom)
  const [value, setValue] = useAtom(metricAtom)
  const [, setSearchParams] = useSearchParams()
  const maxKey = getExerciseMetric(exercise) === 'reps' ? 'maxReps' : 'maxWeight'

  const handleChange = (metric: ChartMetric) => {
    setValue(metric)
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.set('metric', metric)
        return next
      },
      { replace: true }
    )
  }

  return (
    <FormControl size="small" sx={{ minWidth: 200 }}>
      <InputLabel id="metric-select-label">{t('dashboard.metric.label')}</InputLabel>
      <Select
        labelId="metric-select-label"
        value={value}
        label={t('dashboard.metric.label')}
        onChange={(e) => handleChange(e.target.value as ChartMetric)}
      >
        {getAvailableMetrics(exercise).map((metric) => (
          <MenuItem key={metric} value={metric}>
            {t(`dashboard.metric.${metric === 'max' ? maxKey : metric}`)}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  )
}
