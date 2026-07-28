import { EXAM_PAPER_BY_ID } from '@/data/ib/catalogue'
import { todayISO } from '@/lib/dates'
import type { CellState } from '@/lib/stats'
import type { Plan } from '@/repo/types'

export type PlanState = 'done' | 'today' | 'overdue' | 'upcoming'

export interface PlanEntry {
  plan: Plan
  state: PlanState
  /** Minutes this paper takes, for the day's workload figure. */
  minutes: number
  subjectId: string
  paperCode: string
  sessionLabel: string
}

/**
 * A plan is done when an attempt exists for its paper — completion is derived,
 * never stored, so logging a paper anywhere in the app settles its plan.
 */
export function planState(plan: Plan, cells: Map<string, CellState>, today = todayISO()): PlanState {
  if (cells.has(plan.examPaperId)) return 'done'
  if (plan.plannedFor === today) return 'today'
  return plan.plannedFor < today ? 'overdue' : 'upcoming'
}

export function toEntry(plan: Plan, cells: Map<string, CellState>, today = todayISO()): PlanEntry | null {
  const paper = EXAM_PAPER_BY_ID.get(plan.examPaperId)
  if (!paper) return null
  return {
    plan,
    state: planState(plan, cells, today),
    minutes: paper.durationMinutes,
    subjectId: paper.subjectId,
    paperCode: paper.paperCode,
    sessionLabel: `${paper.sessionId}${paper.timezone ? ` ${paper.timezone}` : ''}`,
  }
}

/** ISO date -> that day's plans, sorted by subject order then paper. */
export function groupByDay(
  plans: Plan[],
  cells: Map<string, CellState>,
  today = todayISO(),
): Map<string, PlanEntry[]> {
  const map = new Map<string, PlanEntry[]>()
  for (const plan of plans) {
    const entry = toEntry(plan, cells, today)
    if (!entry) continue
    const list = map.get(plan.plannedFor) ?? []
    list.push(entry)
    map.set(plan.plannedFor, list)
  }
  for (const list of map.values()) {
    list.sort((a, b) =>
      a.subjectId === b.subjectId
        ? a.paperCode.localeCompare(b.paperCode)
        : a.subjectId.localeCompare(b.subjectId),
    )
  }
  return map
}

export function dayWorkload(entries: PlanEntry[] | undefined): number {
  if (!entries) return 0
  return entries.filter((e) => e.state !== 'done').reduce((sum, e) => sum + e.minutes, 0)
}

export interface PlanSummary {
  overdue: PlanEntry[]
  today: PlanEntry[]
  upcomingWeek: PlanEntry[]
  doneThisWeek: number
}

export function planSummary(
  plans: Plan[],
  cells: Map<string, CellState>,
  weekStartIso: string,
  weekEndIso: string,
  today = todayISO(),
): PlanSummary {
  const entries = plans
    .map((p) => toEntry(p, cells, today))
    .filter((e): e is PlanEntry => e !== null)

  const inWeek = (e: PlanEntry) =>
    e.plan.plannedFor >= weekStartIso && e.plan.plannedFor <= weekEndIso

  return {
    overdue: entries
      .filter((e) => e.state === 'overdue')
      .sort((a, b) => a.plan.plannedFor.localeCompare(b.plan.plannedFor)),
    today: entries.filter((e) => e.state === 'today'),
    upcomingWeek: entries
      .filter((e) => e.state === 'upcoming' && inWeek(e))
      .sort((a, b) => a.plan.plannedFor.localeCompare(b.plan.plannedFor)),
    doneThisWeek: entries.filter((e) => e.state === 'done' && inWeek(e)).length,
  }
}
