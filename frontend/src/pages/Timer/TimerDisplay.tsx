import { Box, Chip, Paper, Stack, Typography } from '@mui/material'
import { useAtomValue } from 'jotai'
import { useTranslation } from 'react-i18next'
import {
  currentRoundAtom,
  displaySecAtom,
  durationMinAtom,
  modeAtom,
  phaseAtom,
  preCountdownAtom,
  statusAtom,
  tabataRoundsAtom,
  timerColorAtom,
} from './timerAtoms'
import { fmt } from './timerHelpers'

function SubLabel() {
  const mode = useAtomValue(modeAtom)
  const status = useAtomValue(statusAtom)
  const currentRound = useAtomValue(currentRoundAtom)
  const durationMin = useAtomValue(durationMinAtom)
  const tabataRounds = useAtomValue(tabataRoundsAtom)
  const phase = useAtomValue(phaseAtom)
  const { t } = useTranslation()

  if (mode === 'EMOM') {
    return (
      <Typography variant="h6" color="text.secondary">
        {t('timer.display.minute', { current: currentRound, total: durationMin })}
      </Typography>
    )
  }

  if (mode === 'Tabata' && status !== 'idle') {
    return (
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <Chip
          label={phase === 'work' ? t('timer.display.work') : t('timer.display.rest')}
          color={phase === 'work' ? 'success' : 'warning'}
          size="medium"
        />
        <Typography variant="h6" color="text.secondary">
          {t('timer.display.round', { current: currentRound, total: tabataRounds })}
        </Typography>
      </Stack>
    )
  }

  return null
}

export default function TimerDisplay() {
  const status = useAtomValue(statusAtom)
  const preCountdown = useAtomValue(preCountdownAtom)
  const displaySec = useAtomValue(displaySecAtom)
  const color = useAtomValue(timerColorAtom)
  const { t } = useTranslation()

  const mode = useAtomValue(modeAtom)
  const isIdle = status === 'idle'
  const isCountdown = status === 'countdown'
  const text = isCountdown ? String(preCountdown) : fmt(displaySec)

  return (
    <Paper
      sx={{
        p: { xs: 2, sm: 4 },
        mb: { xs: 2, sm: 3 },
        textAlign: 'center',
        // Before the start the settings show the same, and the button must stay in view
        '@media (max-height: 500px)': { p: 1.5, mb: 1.5, display: isIdle ? 'none' : 'block' },
      }}
    >
      <Typography
        component="div"
        role="timer"
        sx={{
          // As big as fits, also with three digits of minutes and on a phone held sideways
          fontSize: text.length > 5 ? 'min(21vw, 30vh, 8rem)' : 'min(25vw, 30vh, 9rem)',
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
          color: isCountdown ? 'warning.main' : color,
          lineHeight: 1,
          transition: 'color 0.3s',
        }}
      >
        {text}
      </Typography>
      {(!isIdle || mode === 'EMOM') && (
        <Box
          sx={{
            mt: { xs: 1, sm: 2 },
            minHeight: 40,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          {isCountdown ? (
            <Typography variant="h6" color="text.secondary">
              {t('timer.display.getReady')}
            </Typography>
          ) : status === 'done' ? (
            <Chip label={t('timer.display.done')} color="error" size="medium" />
          ) : (
            <SubLabel />
          )}
        </Box>
      )}
    </Paper>
  )
}
