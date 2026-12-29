import type { AddWodResultData, CreateWodData, Wod } from '../types/wod'
import { request } from './client'

export function getWods(token: string) {
  return request<Wod[]>('/wods', token)
}

export function createWod(data: CreateWodData, token: string) {
  return request<Wod>('/wods', token, { method: 'POST', body: data })
}

export function deleteWod(id: string, token: string) {
  return request<{ message: string }>(`/wods/${id}`, token, { method: 'DELETE' })
}

export function addWodResult(id: string, data: AddWodResultData, token: string) {
  return request<Wod>(`/wods/${id}/results`, token, { method: 'POST', body: data })
}

export function deleteWodResult(wodId: string, resultId: string, token: string) {
  return request<Wod>(`/wods/${wodId}/results/${resultId}`, token, { method: 'DELETE' })
}
