import { Box, Container, Tab, Tabs, Typography } from '@mui/material'
import { useAtomValue, useSetAtom } from 'jotai'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useWakeLock } from '../../hooks/useWakeLock'
import TimerConfig from './TimerConfig'
import TimerControls from './TimerControls'
import TimerDisplay from './TimerDisplay'
import {
  audioSignalAtom,
  durationMinAtom,
  isActiveAtom,
  modeAtom,
  setModeAtom,
  statusAtom,
  tabataRestAtom,
  tabataRoundsAtom,
  tabataWorkAtom,
  tickAtom,
  type Mode,
} from './timerAtoms'
import { playCountdown, playDone, playTransition } from './timerAudio'
import { MODES } from './workout'

const MODE_LABELS: Record<Mode, string> = {
  AMRAP: 'AMRAP',
  EMOM: 'EMOM',
  ForTime: 'For Time',
  Tabata: 'Tabata',
}

/** Often enough to show each second on time; the time itself comes from the clock */
const TICK_MS = 100

/** Replaces the settings during a workout, to leave the screen to the time */
function WorkoutSummary() {
  const mode = useAtomValue(modeAtom)
  const minutes = useAtomValue(durationMinAtom)
  const work = useAtomValue(tabataWorkAtom)
  const rest = useAtomValue(tabataRestAtom)
  const rounds = useAtomValue(tabataRoundsAtom)
  const { t } = useTranslation()

  const details =
    mode === 'Tabata'
      ? t('timer.config.tabataSummary', { work, rest, rounds })
      : mode === 'ForTime'
        ? null
        : t('timer.config.minutesSummary', { minutes })

  return (
    <Typography variant="h6" component="h1" sx={{ mb: 1, textAlign: 'center' }}>
      {[MODE_LABELS[mode], details].filter(Boolean).join(' · ')}
    </Typography>
  )
}

export default function Timer() {
  const status = useAtomValue(statusAtom)
  const mode = useAtomValue(modeAtom)
  const isActive = useAtomValue(isActiveAtom)
  const audioSignal = useAtomValue(audioSignalAtom)
  const tick = useSetAtom(tickAtom)
  const setMode = useSetAtom(setModeAtom)
  const { t } = useTranslation()
  const isTicking = status === 'running' || status === 'countdown'

  useWakeLock(isTicking)

  useEffect(() => {
    if (!isTicking) return
    tick()
    const id = setInterval(tick, TICK_MS)
    // Catch up right after returning to the page
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [isTicking, tick])

  // Audio — audioSignal always gets a new object reference, so this fires on every emission.
  // The signal left from the previous visit to the page must not sound again.
  const lastSignal = useRef(audioSignal)
  useEffect(() => {
    if (!audioSignal || audioSignal === lastSignal.current) return
    lastSignal.current = audioSignal
    if (audioSignal.event === 'countdown') playCountdown()
    else if (audioSignal.event === 'transition') playTransition()
    else if (audioSignal.event === 'done') playDone()
  }, [audioSignal])

  return (
    <Container maxWidth="sm">
      <Box sx={{ my: { xs: 2, sm: 4 }, '@media (max-height: 500px)': { my: isActive ? 1 : 2 } }}>
        {isActive ? (
          <WorkoutSummary />
        ) : (
          <>
            <Typography
              variant="h3"
              component="h1"
              gutterBottom
              sx={{
                fontSize: { xs: '2rem', sm: '3rem' },
                '@media (max-height: 500px)': { display: 'none' },
              }}
            >
              {t('timer.title')}
            </Typography>
            <Tabs
              value={MODES.indexOf(mode)}
              onChange={(_, i) => setMode(MODES[i])}
              variant="fullWidth"
              sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}
            >
              {MODES.map((m) => (
                <Tab
                  key={m}
                  label={MODE_LABELS[m]}
                  sx={{ minWidth: 0, px: 0.5, whiteSpace: 'nowrap' }}
                />
              ))}
            </Tabs>
            <TimerConfig />
          </>
        )}
        <TimerDisplay />
        <TimerControls />
      </Box>
    </Container>
  )
}
