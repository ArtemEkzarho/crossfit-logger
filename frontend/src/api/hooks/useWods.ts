import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { AddWodResultData, CreateWodData } from '../../types/wod'
import { addWodResult, createWod, deleteWod, deleteWodResult, getWods } from '../wods'
import { useAuthToken } from './useAuthToken'

export function useWods() {
  const getToken = useAuthToken()
  return useQuery({
    queryKey: ['wods'],
    queryFn: async () => getWods(await getToken()),
  })
}

export function useCreateWod() {
  const getToken = useAuthToken()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateWodData) => createWod(data, await getToken()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['wods'] }),
  })
}

export function useDeleteWod() {
  const getToken = useAuthToken()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => deleteWod(id, await getToken()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['wods'] }),
  })
}

export function useAddWodResult() {
  const getToken = useAuthToken()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: AddWodResultData }) =>
      addWodResult(id, data, await getToken()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['wods'] }),
  })
}

export function useDeleteWodResult() {
  const getToken = useAuthToken()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ wodId, resultId }: { wodId: string; resultId: string }) =>
      deleteWodResult(wodId, resultId, await getToken()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['wods'] }),
  })
}
