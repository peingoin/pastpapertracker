import { EXAM_PAPER_BY_ID, paperRowsFor } from '@/data/ib/catalogue'
import { SESSIONS } from '@/data/ib/sessions'
import { subjectShortLabel } from '@/data/ib/subjects'
import type { ExamPaper, ExamSession, Timezone } from '@/data/ib/types'

export interface MatrixColumn {
  key: string
  session: ExamSession
  timezone: Timezone
  /** First column of its session group. */
  isGroupStart: boolean
  groupSize: number
  /**
   * First column of its calendar year. Labels sit at year level, not session
   * level — twenty-two session labels across thirty-two 16px columns collide,
   * and people think in years anyway.
   */
  isYearStart: boolean
}

export function buildColumns(sessions: ExamSession[] = SESSIONS): MatrixColumn[] {
  let lastYear: number | null = null

  return sessions.flatMap<MatrixColumn>((session) => {
    const startsYear = session.year !== lastYear
    lastYear = session.year

    if (session.month === 'May') {
      return (['TZ1', 'TZ2'] as Timezone[]).map((tz, i) => ({
        key: `${session.id}|${tz}`,
        session,
        timezone: tz,
        isGroupStart: i === 0,
        groupSize: 2,
        isYearStart: startsYear && i === 0,
      }))
    }
    return [
      {
        key: session.id,
        session,
        timezone: null,
        isGroupStart: true,
        groupSize: 1,
        isYearStart: startsYear,
      },
    ]
  })
}

export type MatrixSlot =
  | { kind: 'paper'; paper: ExamPaper }
  /** Untimezoned paper already rendered in the sibling column. */
  | { kind: 'spanned' }
  /** No such paper exists in this session (syllabus had a different structure). */
  | { kind: 'absent' }

export function slotAt(subjectId: string, paperCode: string, col: MatrixColumn): MatrixSlot {
  if (col.timezone) {
    const withTz = EXAM_PAPER_BY_ID.get(
      `${subjectId}|${col.session.id}|${paperCode}|${col.timezone}`,
    )
    if (withTz) return { kind: 'paper', paper: withTz }

    // Coursework and other untimezoned papers sit once inside a May session.
    const untimezoned = EXAM_PAPER_BY_ID.get(`${subjectId}|${col.session.id}|${paperCode}`)
    if (untimezoned) {
      return col.timezone === 'TZ1' ? { kind: 'paper', paper: untimezoned } : { kind: 'spanned' }
    }
    return { kind: 'absent' }
  }

  const paper = EXAM_PAPER_BY_ID.get(`${subjectId}|${col.session.id}|${paperCode}`)
  return paper ? { kind: 'paper', paper } : { kind: 'absent' }
}

export interface SubjectBlock {
  subjectId: string
  label: string
  rows: { paperCode: string; paperName: string }[]
}

export function buildBlocks(subjectIds: string[]): SubjectBlock[] {
  return subjectIds.map((subjectId) => ({
    subjectId,
    label: subjectShortLabel(subjectId),
    rows: paperRowsFor(subjectId).map((r) => ({
      paperCode: r.paperCode,
      paperName: r.paperName,
    })),
  }))
}
