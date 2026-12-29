import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ExerciseName, LogEntryData, UpdateWeightEntryData } from '../../types/exercise'
import {
  deleteExercise,
  deleteWeightEntry,
  getExerciseAnalytics,
  getExerciseByName,
  getExercises,
  logEntries,
  updateWeightEntry,
} from '../exercises'
import { useAuthToken } from './useAuthToken'

export function useExercises() {
  const getToken = useAuthToken()

  return useQuery({
    queryKey: ['exercises'],
    queryFn: async () => getExercises(await getToken()),
  })
}

export function useExerciseAnalytics(name: ExerciseName) {
  const getToken = useAuthToken()

  return useQuery({
    queryKey: ['exercises', 'analytics', name],
    queryFn: async () => getExerciseAnalytics(name, await getToken()),
    staleTime: 60 * 1000, // 1 minute — no refetch when switching back to a cached exercise
  })
}

export function useExercise(name: string) {
  const getToken = useAuthToken()

  return useQuery({
    queryKey: ['exercises', name],
    queryFn: async () => getExerciseByName(name, await getToken()),
    enabled: !!name,
  })
}

export function useLogEntries() {
  const getToken = useAuthToken()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ name, entries }: { name: ExerciseName; entries: LogEntryData[] }) =>
      logEntries(name, entries, await getToken()),
    onSuccess: (exercise) => {
      queryClient.invalidateQueries({ queryKey: ['exercises'] })
      queryClient.setQueryData(['exercises', exercise.name], exercise)
    },
  })
}

export function useUpdateWeightEntry() {
  const getToken = useAuthToken()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      name,
      entryId,
      data,
    }: {
      name: string
      entryId: string
      data: UpdateWeightEntryData
    }) => updateWeightEntry(name, entryId, data, await getToken()),
    onSuccess: (exercise) => {
      queryClient.invalidateQueries({ queryKey: ['exercises'] })
      queryClient.setQueryData(['exercises', exercise.name], exercise)
    },
  })
}

export function useDeleteWeightEntry() {
  const getToken = useAuthToken()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ name, entryId }: { name: string; entryId: string }) =>
      deleteWeightEntry(name, entryId, await getToken()),
    onSuccess: (exercise) => {
      queryClient.invalidateQueries({ queryKey: ['exercises'] })
      queryClient.setQueryData(['exercises', exercise.name], exercise)
    },
  })
}

export function useDeleteExercise() {
  const getToken = useAuthToken()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (name: string) => deleteExercise(name, await getToken()),
    onSuccess: (_result, name) => {
      // Otherwise the page of the deleted exercise would show the cached data
      queryClient.removeQueries({ queryKey: ['exercises', name] })
      queryClient.invalidateQueries({ queryKey: ['exercises'] })
    },
  })
}
