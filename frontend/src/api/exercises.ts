import type { Exercise, LogWeightData, UpdateWeightEntryData } from '../types/exercise'
import { request } from './client'

const exercisePath = (name: string) => `/exercises/${encodeURIComponent(name)}`

export function getExercises(token: string) {
  return request<Exercise[]>('/exercises', token)
}

export function getExerciseAnalytics(name: string, token: string) {
  return request<Exercise[]>(`/exercises/analytics/${encodeURIComponent(name)}`, token)
}

export function getExerciseByName(name: string, token: string) {
  return request<Exercise>(exercisePath(name), token)
}

export function logWeight(data: LogWeightData, token: string) {
  return request<Exercise>('/exercises', token, { method: 'POST', body: data })
}

export function updateWeightEntry(
  name: string,
  entryId: string,
  data: UpdateWeightEntryData,
  token: string
) {
  return request<Exercise>(`${exercisePath(name)}/entries/${entryId}`, token, {
    method: 'PUT',
    body: data,
  })
}

export function deleteWeightEntry(name: string, entryId: string, token: string) {
  return request<Exercise>(`${exercisePath(name)}/entries/${entryId}`, token, { method: 'DELETE' })
}

export function deleteExercise(name: string, token: string) {
  return request<{ message: string }>(exercisePath(name), token, { method: 'DELETE' })
}
