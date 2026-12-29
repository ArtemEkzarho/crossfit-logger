import { FormControl, InputLabel, MenuItem, Select } from '@mui/material'
import { useAtom } from 'jotai'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { periodAtom } from '../atoms'
import { PERIOD_OPTIONS, type Period } from '../periods'

export default function PeriodSelector() {
  const { t } = useTranslation()
  const [value, setValue] = useAtom(periodAtom)
  const [, setSearchParams] = useSearchParams()

  const handleChange = (period: Period) => {
    setValue(period)
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.set('period', String(period))
        return next
      },
      { replace: true }
    )
  }

  return (
    <FormControl size="small" sx={{ minWidth: 120 }}>
      <InputLabel id="period-select-label">{t('dashboard.period.label')}</InputLabel>
      <Select
        labelId="period-select-label"
        value={value}
        label={t('dashboard.period.label')}
        onChange={(e) => handleChange(e.target.value as Period)}
      >
        {PERIOD_OPTIONS.map((days) => (
          <MenuItem key={days} value={days}>
            {t(`dashboard.period.${days}`)}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  )
}
