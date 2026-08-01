import { DEFAULT_BOUNDARIES, gradeFromPercent } from '@/data/ib/boundaries'
import { EXAM_PAPER_BY_ID, EXAM_PAPERS_BY_SUBJECT } from '@/data/ib/catalogue'
import { normalizeGradeColors } from '@/data/ib/gradeColors'
import { SESSION_BY_ID } from '@/data/ib/sessions'
import { PAPER_SETS } from '@/data/ib/subjects'
import { TOPICS_BY_SUBJECT } from '@/data/ib/topics'
import type { Grade, GradeBoundary, GradeColors } from '@/data/ib/types'
import type { Attempt, UserSettings } from '@/repo/types'

export interface CellState {
  /**
   * The grade the best score on this paper earns, which is the only thing the
   * grid encodes now. null means attempted but never scored — a real state,
   * and distinct from having no attempt at all (no CellState in the map).
   */
  grade: Grade | null
  flagged: boolean
  /** Best percent across attempts on this paper, null when unscored. */
  pct: number | null
  attemptCount: number
  latest: Attempt | null
}

export const EMPTY_CELL: CellState = {
  grade: null,
  flagged: false,
  pct: null,
  attemptCount: 0,
  latest: null,
}

/**
 * examPaperId -> merged state across all attempts on that paper.
 *
 * Takes settings because the grade a percent earns depends on the subject's
 * boundaries, which the student can override. Deriving it here rather than at
 * render time means every surface — matrix, rail, queue, tooltip — agrees on
 * one answer instead of each recomputing it.
 */
export function buildCellStates(
  attempts: Attempt[],
  settings: UserSettings,
): Map<string, CellState> {
  const map = new Map<string, CellState>()

  for (const a of attempts) {
    const prev = map.get(a.examPaperId) ?? { ...EMPTY_CELL }
    const pct = a.rawScore !== null && a.maxMarks > 0 ? (a.rawScore / a.maxMarks) * 100 : null

    const isNewer = !prev.latest || a.attemptedOn >= prev.latest.attemptedOn
    const bestPct = pct === null ? prev.pct : prev.pct === null ? pct : Math.max(prev.pct, pct)
    const subjectId = EXAM_PAPER_BY_ID.get(a.examPaperId)?.subjectId

    map.set(a.examPaperId, {
      grade:
        bestPct === null || !subjectId
          ? null
          : gradeFromPercent(bestPct, boundariesFor(subjectId, settings)),
      flagged: prev.flagged || a.flaggedForRedo,
      pct: bestPct,
      attemptCount: prev.attemptCount + 1,
      latest: isNewer ? a : prev.latest,
    })
  }

  return map
}

export function boundariesFor(subjectId: string, settings: UserSettings): GradeBoundary[] {
  const override = settings.boundaries[subjectId]
  if (override && override.length === 7) return override
  return DEFAULT_BOUNDARIES[subjectId] ?? DEFAULT_BOUNDARIES['physics-sl']
}

/** Never throws and never returns a hole — an unconfigured subject gets defaults. */
export function gradeColorsFor(subjectId: string, settings: UserSettings): GradeColors {
  return normalizeGradeColors(settings.gradeColors?.[subjectId])
}

export interface SubjectStats {
  subjectId: string
  totalPapers: number
  /** Papers with at least one attempt. */
  startedPapers: number
  /** Attempted and scored, so they carry a grade colour on the grid. */
  scoredPapers: number
  flaggedPapers: number
  completionPct: number
  bestPct: number | null
  averagePct: number | null
  /** Average of the five most recent scored attempts. */
  recentPct: number | null
  lastAttemptOn: string | null
  lastSessionLabel: string | null
  estimatedGrade: number | null
  /** Fraction of the subject's paper weight that has any scored data. */
  gradeConfidence: number
  /** Which papers of the current syllabus fed the estimate. */
  gradeBasis: string[]
  totalMarksLost: number
}

export function subjectStats(
  subjectId: string,
  attempts: Attempt[],
  cells: Map<string, CellState>,
  settings: UserSettings,
): SubjectStats {
  const papers = EXAM_PAPERS_BY_SUBJECT[subjectId] ?? []
  const own = attempts.filter((a) => EXAM_PAPER_BY_ID.get(a.examPaperId)?.subjectId === subjectId)

  let started = 0
  let scoredCount = 0
  let flagged = 0

  for (const p of papers) {
    const c = cells.get(p.id)
    if (!c) continue
    started++
    if (c.grade !== null) scoredCount++
    if (c.flagged) flagged++
  }

  const scored = own
    .filter((a) => a.rawScore !== null && a.maxMarks > 0)
    .map((a) => ({ pct: (a.rawScore! / a.maxMarks) * 100, on: a.attemptedOn }))

  const sortedByDate = [...scored].sort((a, b) => (a.on < b.on ? 1 : -1))
  const recent = sortedByDate.slice(0, 5)

  const mean = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null)

  const lastAttempt = own.reduce<Attempt | null>(
    (best, a) => (!best || a.attemptedOn > best.attemptedOn ? a : best),
    null,
  )
  const lastPaper = lastAttempt ? EXAM_PAPER_BY_ID.get(lastAttempt.examPaperId) : null

  const { grade, confidence, basis } = estimateGrade(subjectId, cells, settings)

  return {
    subjectId,
    totalPapers: papers.length,
    startedPapers: started,
    scoredPapers: scoredCount,
    flaggedPapers: flagged,
    completionPct: papers.length ? (started / papers.length) * 100 : 0,
    bestPct: scored.length ? Math.max(...scored.map((s) => s.pct)) : null,
    averagePct: mean(scored.map((s) => s.pct)),
    recentPct: mean(recent.map((s) => s.pct)),
    lastAttemptOn: lastAttempt?.attemptedOn ?? null,
    lastSessionLabel: lastPaper
      ? `${lastPaper.sessionId}${lastPaper.timezone ? ` ${lastPaper.timezone}` : ''}`
      : null,
    estimatedGrade: grade,
    gradeConfidence: confidence,
    gradeBasis: basis,
    totalMarksLost: own.reduce(
      (sum, a) => sum + a.topicLosses.reduce((s, t) => s + t.marksLost, 0),
      0,
    ),
  }
}

/**
 * Weighted across the subject's current paper structure, using each paper's
 * best recent percent. Weights are renormalised over the papers you have data
 * for, so a subject where you have only done Paper 1 still yields a number —
 * with a confidence figure the UI shows alongside it.
 */
function estimateGrade(
  subjectId: string,
  cells: Map<string, CellState>,
  settings: UserSettings,
): { grade: number | null; confidence: number; basis: string[] } {
  const sets = PAPER_SETS[subjectId] ?? []
  const current = sets[sets.length - 1]
  if (!current) return { grade: null, confidence: 0, basis: [] }

  const papers = EXAM_PAPERS_BY_SUBJECT[subjectId] ?? []
  const basis: string[] = []
  let weightedSum = 0
  let weightUsed = 0
  const totalWeight = current.papers.reduce((s, p) => s + p.weight, 0)

  for (const spec of current.papers) {
    // Best three recent scored attempts on this paper code, most recent first.
    const scores = papers
      .filter((p) => p.paperCode === spec.code)
      .map((p) => ({ paper: p, cell: cells.get(p.id) }))
      .filter((x) => x.cell?.pct != null)
      .sort((a, b) => (a.paper.sessionId < b.paper.sessionId ? 1 : -1))
      .slice(0, 3)
      .map((x) => x.cell!.pct!)

    if (!scores.length) continue
    const avg = scores.reduce((s, x) => s + x, 0) / scores.length
    weightedSum += avg * spec.weight
    weightUsed += spec.weight
    basis.push(spec.code)
  }

  if (weightUsed === 0) return { grade: null, confidence: 0, basis: [] }

  const pct = weightedSum / weightUsed
  return {
    grade: gradeFromPercent(pct, boundariesFor(subjectId, settings)),
    confidence: totalWeight > 0 ? weightUsed / totalWeight : 0,
    basis,
  }
}

export interface TopicLossSummary {
  topicId: string
  code: string
  name: string
  marksLost: number
  attempts: number
}

export function topicLossSummary(
  subjectId: string,
  attempts: Attempt[],
): TopicLossSummary[] {
  const topics = TOPICS_BY_SUBJECT[subjectId] ?? []
  const byId = new Map(topics.map((t) => [t.id, t]))
  const acc = new Map<string, { marksLost: number; attempts: number }>()

  for (const a of attempts) {
    if (EXAM_PAPER_BY_ID.get(a.examPaperId)?.subjectId !== subjectId) continue
    for (const loss of a.topicLosses) {
      if (loss.marksLost <= 0) continue
      const cur = acc.get(loss.topicId) ?? { marksLost: 0, attempts: 0 }
      cur.marksLost += loss.marksLost
      cur.attempts += 1
      acc.set(loss.topicId, cur)
    }
  }

  return [...acc.entries()]
    .map(([topicId, v]) => ({
      topicId,
      code: byId.get(topicId)?.code ?? topicId,
      name: byId.get(topicId)?.name ?? topicId,
      ...v,
    }))
    .sort((a, b) => b.marksLost - a.marksLost)
}

export interface TrendPoint {
  /** X-axis text: the date you sat it. A trend over time needs a time axis. */
  label: string
  /** Full paper identity, shown in the tooltip and the screen-reader table. */
  paper: string
  sessionId: string
  pct: number
  paperCode: string
  attemptedOn: string
}

export function scoreTrend(subjectId: string, attempts: Attempt[]): TrendPoint[] {
  return attempts
    .filter((a) => {
      const p = EXAM_PAPER_BY_ID.get(a.examPaperId)
      return p?.subjectId === subjectId && a.rawScore !== null && a.maxMarks > 0
    })
    .map((a) => {
      const p = EXAM_PAPER_BY_ID.get(a.examPaperId)!
      const d = new Date(a.attemptedOn)
      return {
        label: d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
        paper: `${p.sessionId}${p.timezone ? ` ${p.timezone}` : ''} · ${p.paperCode}`,
        sessionId: p.sessionId,
        paperCode: p.paperCode,
        pct: Math.round((a.rawScore! / a.maxMarks) * 1000) / 10,
        attemptedOn: a.attemptedOn,
      }
    })
    .sort((a, b) => (a.attemptedOn < b.attemptedOn ? -1 : 1))
}

export interface QueueItem {
  examPaperId: string
  reason: 'flagged' | 'low-score' | 'gap' | 'unscored'
  detail: string
  priority: number
}

/**
 * Revision queue. Flagged redos first (you asked for them), then unscored
 * attempts sitting in limbo, then genuinely weak scores, then the most recent
 * untouched papers — recent sessions matter more than 2016 ones.
 */
export function buildQueue(
  attempts: Attempt[],
  cells: Map<string, CellState>,
  enabledSubjects: string[],
  limit = 24,
): QueueItem[] {
  const items: QueueItem[] = []
  const enabled = new Set(enabledSubjects)

  for (const [paperId, cell] of cells) {
    const paper = EXAM_PAPER_BY_ID.get(paperId)
    if (!paper || !enabled.has(paper.subjectId)) continue

    if (cell.flagged) {
      items.push({
        examPaperId: paperId,
        reason: 'flagged',
        detail: 'You flagged this for a redo',
        priority: 0,
      })
    } else if (cell.pct === null) {
      items.push({
        examPaperId: paperId,
        reason: 'unscored',
        detail: 'Attempted but never scored',
        priority: 1,
      })
    } else if (cell.pct < 55) {
      items.push({
        examPaperId: paperId,
        reason: 'low-score',
        detail: `Scored ${Math.round(cell.pct)}% — worth a second pass`,
        priority: 2,
      })
    }
  }

  // Coverage gaps: newest untouched papers in the subjects you are furthest
  // behind in, so the suggestion is useful rather than exhaustive.
  const gapsBySubject = new Map<string, string[]>()
  for (const subjectId of enabledSubjects) {
    const papers = (EXAM_PAPERS_BY_SUBJECT[subjectId] ?? [])
      .filter((p) => !cells.has(p.id))
      .sort((a, b) => (a.sessionId < b.sessionId ? 1 : -1))
      .slice(0, 3)
      .map((p) => p.id)
    if (papers.length) gapsBySubject.set(subjectId, papers)
  }
  for (const [, papers] of gapsBySubject) {
    for (const id of papers) {
      const p = EXAM_PAPER_BY_ID.get(id)!
      const session = SESSION_BY_ID.get(p.sessionId)
      items.push({
        examPaperId: id,
        reason: 'gap',
        detail: `Never attempted · ${session?.label ?? p.sessionId}`,
        priority: 3,
      })
    }
  }

  void attempts
  return items.sort((a, b) => a.priority - b.priority).slice(0, limit)
}

/** Sum of estimated subject grades. Core points are not modelled. */
export function predictedTotal(
  statsList: SubjectStats[],
): { total: number; counted: number; outOf: number } {
  const graded = statsList.filter((s) => s.estimatedGrade !== null)
  return {
    total: graded.reduce((sum, s) => sum + (s.estimatedGrade ?? 0), 0),
    counted: graded.length,
    outOf: statsList.length * 7,
  }
}

export function formatPct(pct: number | null, digits = 0): string {
  if (pct === null || Number.isNaN(pct)) return '—'
  return `${pct.toFixed(digits)}%`
}
