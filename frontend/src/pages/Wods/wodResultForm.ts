export interface ResultFormData {
  resultMinutes: string
  resultSeconds: string
  resultRounds: string
  resultReps: string
  resultTotalReps: string
  notes: string
  rxd: boolean
}

export const emptyResultForm = (): ResultFormData => ({
  resultMinutes: '',
  resultSeconds: '',
  resultRounds: '',
  resultReps: '',
  resultTotalReps: '',
  notes: '',
  rxd: false,
})
