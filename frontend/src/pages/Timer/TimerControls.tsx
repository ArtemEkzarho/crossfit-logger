import { CheckCircle, Close, PauseCircle, PlayCircle, RestartAlt } from '@mui/icons-material'
import { Button, Stack } from '@mui/material'
import { useAtomValue, useSetAtom } from 'jotai'
import { useTranslation } from 'react-i18next'
import {
  cancelAtom,
  finishAtom,
  modeAtom,
  pauseAtom,
  resetAtom,
  startAtom,
  statusAtom,
} from './timerAtoms'
import { unlockAudio } from './timerAudio'

// Easy to hit in the middle of a workout
const buttonSx = { flex: 1, minHeight: 56, touchAction: 'manipulation' }

export default function TimerControls() {
  const status = useAtomValue(statusAtom)
  const mode = useAtomValue(modeAtom)
  const start = useSetAtom(startAtom)
  const pause = useSetAtom(pauseAtom)
  const finish = useSetAtom(finishAtom)
  const cancel = useSetAtom(cancelAtom)
  const reset = useSetAtom(resetAtom)
  const { t } = useTranslation()

  const handleStart = () => {
    unlockAudio()
    start()
  }

  return (
    <Stack direction="row" spacing={2} sx={{ maxWidth: 400, mx: 'auto' }}>
      {status === 'running' && (
        <Button
          variant={mode === 'ForTime' ? 'outlined' : 'contained'}
          startIcon={<PauseCircle />}
          onClick={pause}
          sx={buttonSx}
        >
          {t('timer.controls.pause')}
        </Button>
      )}
      {status === 'running' && mode === 'ForTime' && (
        <Button
          variant="contained"
          color="success"
          startIcon={<CheckCircle />}
          onClick={finish}
          sx={buttonSx}
        >
          {t('timer.controls.finish')}
        </Button>
      )}
      {status === 'countdown' && (
        <Button
          variant="contained"
          color="warning"
          startIcon={<Close />}
          onClick={cancel}
          sx={buttonSx}
        >
          {t('timer.controls.cancel')}
        </Button>
      )}
      {status === 'paused' && (
        <Button variant="outlined" startIcon={<RestartAlt />} onClick={reset} sx={buttonSx}>
          {t('timer.controls.reset')}
        </Button>
      )}
      {(status === 'idle' || status === 'paused') && (
        <Button variant="contained" startIcon={<PlayCircle />} onClick={handleStart} sx={buttonSx}>
          {t(status === 'paused' ? 'timer.controls.resume' : 'timer.controls.start')}
        </Button>
      )}
      {status === 'done' && (
        <Button variant="contained" startIcon={<RestartAlt />} onClick={reset} sx={buttonSx}>
          {t('timer.controls.new')}
        </Button>
      )}
    </Stack>
  )
}
