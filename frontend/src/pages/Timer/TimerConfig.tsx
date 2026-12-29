import { Box, Typography } from '@mui/material'
import { useAtom, useAtomValue } from 'jotai'
import { useTranslation } from 'react-i18next'
import NumberField from './NumberField'
import {
  DURATION_RANGE,
  TABATA_REST_RANGE,
  TABATA_ROUNDS_RANGE,
  TABATA_WORK_RANGE,
} from './settings'
import {
  durationMinAtom,
  modeAtom,
  tabataRestAtom,
  tabataRoundsAtom,
  tabataWorkAtom,
} from './timerAtoms'

export default function TimerConfig() {
  const mode = useAtomValue(modeAtom)
  const [durationMin, setDurationMin] = useAtom(durationMinAtom)
  const [tabataWork, setTabataWork] = useAtom(tabataWorkAtom)
  const [tabataRest, setTabataRest] = useAtom(tabataRestAtom)
  const [tabataRounds, setTabataRounds] = useAtom(tabataRoundsAtom)
  const { t } = useTranslation()

  if (mode === 'ForTime') {
    return (
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {t('timer.config.forTimeHint')}
      </Typography>
    )
  }

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(136px, 1fr))',
        gap: 2,
        mb: 2,
      }}
    >
      {mode === 'Tabata' ? (
        <>
          <NumberField
            label={t('timer.config.work')}
            value={tabataWork}
            onChange={setTabataWork}
            {...TABATA_WORK_RANGE}
            helperText={t('timer.config.workHelper')}
          />
          <NumberField
            label={t('timer.config.rest')}
            value={tabataRest}
            onChange={setTabataRest}
            {...TABATA_REST_RANGE}
            helperText={t('timer.config.restHelper')}
          />
          <NumberField
            label={t('timer.config.rounds')}
            value={tabataRounds}
            onChange={setTabataRounds}
            {...TABATA_ROUNDS_RANGE}
            helperText={t('timer.config.roundsHelper')}
          />
        </>
      ) : (
        <NumberField
          label={t('timer.config.duration')}
          value={durationMin}
          onChange={setDurationMin}
          {...DURATION_RANGE}
          helperText={t('timer.config.durationHelper')}
        />
      )}
    </Box>
  )
}
