import type { WodMovement, WodType } from '../../types/wod'
import { todayISO } from '../../utils/dates'

export interface WodFormData {
  date: string
  type: WodType
  name: string
  movements: WodMovement[]
  notes: string
}

export const emptyWodForm = (): WodFormData => ({
  date: todayISO(),
  type: 'forTime',
  name: '',
  movements: [{ name: '', reps: undefined, weight: undefined, sets: undefined }],
  notes: '',
})
