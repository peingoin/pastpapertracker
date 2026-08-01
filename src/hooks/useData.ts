import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { repo } from '@/repo'
import {
  defaultSettings,
  type Attempt,
  type AttemptInput,
  type AuthUser,
  type Plan,
  type PlanInput,
} from '@/repo/types'
import { buildCellStates, gradeColorsFor, subjectStats, type SubjectStats } from '@/lib/stats'
import type { GradeColors } from '@/data/ib/types'

export function useAuthUser() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  const qc = useQueryClient()

  useEffect(() => {
    let alive = true
    repo.getUser().then((u) => {
      if (!alive) return
      setUser(u)
      setLoading(false)
    })
    const unsub = repo.onAuthChange((u) => {
      setUser(u)
      setLoading(false)
      qc.invalidateQueries()
    })
    return () => {
      alive = false
      unsub()
    }
  }, [qc])

  return { user, loading }
}

export function useAttempts(enabled = true) {
  return useQuery({
    queryKey: ['attempts'],
    queryFn: () => repo.listAttempts(),
    enabled,
    staleTime: 30_000,
  })
}

export function useSettings(enabled = true) {
  return useQuery({
    queryKey: ['settings'],
    queryFn: () => repo.getSettings(),
    enabled,
    staleTime: 60_000,
  })
}

export function useSaveAttempt() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: AttemptInput) => repo.saveAttempt(input),
    onSuccess: (saved) => {
      qc.setQueryData<Attempt[]>(['attempts'], (prev = []) => {
        const idx = prev.findIndex((a) => a.id === saved.id)
        if (idx >= 0) {
          const next = [...prev]
          next[idx] = saved
          return next
        }
        return [saved, ...prev]
      })
    },
  })
}

export function useDeleteAttempt() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => repo.deleteAttempt(id),
    onSuccess: (_v, id) => {
      qc.setQueryData<Attempt[]>(['attempts'], (prev = []) => prev.filter((a) => a.id !== id))
    },
  })
}

export function usePlans(enabled = true) {
  return useQuery({
    queryKey: ['plans'],
    queryFn: () => repo.listPlans(),
    enabled,
    staleTime: 30_000,
  })
}

export function useSavePlan() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: PlanInput) => repo.savePlan(input),
    onSuccess: (saved) => {
      qc.setQueryData<Plan[]>(['plans'], (prev = []) => {
        const idx = prev.findIndex((p) => p.id === saved.id)
        if (idx >= 0) {
          const next = [...prev]
          next[idx] = saved
          return next
        }
        return [...prev, saved]
      })
    },
  })
}

export function useDeletePlan() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => repo.deletePlan(id),
    onSuccess: (_v, id) => {
      qc.setQueryData<Plan[]>(['plans'], (prev = []) => prev.filter((p) => p.id !== id))
    },
  })
}

export function useSaveSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: repo.saveSettings.bind(repo),
    onSuccess: (saved) => qc.setQueryData(['settings'], saved),
  })
}

export function useCompleteOnboarding() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: { subjectIds: string[]; gradeColors: Record<string, GradeColors> }) =>
      repo.completeOnboarding(input.subjectIds, input.gradeColors),
    onSuccess: (saved) => qc.setQueryData(['settings'], saved),
  })
}

/** Everything the pages read, derived once. */
export function useTrackerData() {
  const attemptsQuery = useAttempts()
  const settingsQuery = useSettings()
  const plansQuery = usePlans()

  const attempts = useMemo(() => attemptsQuery.data ?? [], [attemptsQuery.data])
  const plans = useMemo(() => plansQuery.data ?? [], [plansQuery.data])
  const settings = settingsQuery.data ?? defaultSettings()

  const cells = useMemo(() => buildCellStates(attempts, settings), [attempts, settings])

  const stats: SubjectStats[] = useMemo(
    () => settings.enabledSubjects.map((id) => subjectStats(id, attempts, cells, settings)),
    [settings, attempts, cells],
  )

  /** Resolved once here so the matrix and rails stay presentational. */
  const gradeColors = useMemo(
    () => new Map(settings.enabledSubjects.map((id) => [id, gradeColorsFor(id, settings)])),
    [settings],
  )

  return {
    attempts,
    plans,
    settings,
    cells,
    stats,
    gradeColors,
    isLoading: attemptsQuery.isLoading || settingsQuery.isLoading || plansQuery.isLoading,
    error: attemptsQuery.error ?? settingsQuery.error ?? plansQuery.error,
  }
}
