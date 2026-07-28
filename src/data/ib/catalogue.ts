import { ordinalOf, SESSIONS } from './sessions'
import { PAPER_SETS, SUBJECTS } from './subjects'
import type { ExamPaper, ExamSession, PaperSpec, SessionId, Timezone } from './types'

function paperSetFor(subjectId: string, sessionId: SessionId): PaperSpec[] {
  const sets = PAPER_SETS[subjectId] ?? []
  const ord = ordinalOf(sessionId)
  for (const set of sets) {
    const from = ordinalOf(set.from)
    const to = set.to === null ? Infinity : ordinalOf(set.to)
    if (ord >= from && ord <= to) return set.papers
  }
  return []
}

/**
 * Timezone rules: May sittings are split into TZ1/TZ2; November is a single
 * sitting. Coursework (HL Essay) is never timezoned.
 */
function timezonesFor(session: ExamSession, paper: PaperSpec): Timezone[] {
  if (!paper.timezoned) return [null]
  return session.month === 'May' ? ['TZ1', 'TZ2'] : [null]
}

function buildCatalogue(): ExamPaper[] {
  const out: ExamPaper[] = []
  for (const subject of SUBJECTS) {
    for (const session of SESSIONS) {
      for (const paper of paperSetFor(subject.id, session.id)) {
        for (const tz of timezonesFor(session, paper)) {
          out.push({
            id: `${subject.id}|${session.id}|${paper.code}${tz ? `|${tz}` : ''}`,
            subjectId: subject.id,
            sessionId: session.id,
            paperCode: paper.code,
            paperName: paper.name,
            timezone: tz,
            maxMarks: paper.maxMarks,
            durationMinutes: paper.durationMinutes,
          })
        }
      }
    }
  }
  return out
}

export const EXAM_PAPERS: ExamPaper[] = buildCatalogue()

export const EXAM_PAPER_BY_ID = new Map(EXAM_PAPERS.map((p) => [p.id, p]))

export const EXAM_PAPERS_BY_SUBJECT = EXAM_PAPERS.reduce<Record<string, ExamPaper[]>>((acc, p) => {
  ;(acc[p.subjectId] ??= []).push(p)
  return acc
}, {})

/** Distinct paper rows a subject shows in the matrix, in syllabus order. */
export interface PaperRow {
  subjectId: string
  paperCode: string
  paperName: string
  key: string
}

export function paperRowsFor(subjectId: string): PaperRow[] {
  const seen = new Map<string, PaperRow>()
  // Walk newest-first so the current syllabus name wins the label.
  for (let i = SESSIONS.length - 1; i >= 0; i--) {
    for (const p of paperSetFor(subjectId, SESSIONS[i].id)) {
      if (!seen.has(p.code)) {
        seen.set(p.code, {
          subjectId,
          paperCode: p.code,
          paperName: p.name,
          key: `${subjectId}|${p.code}`,
        })
      }
    }
  }
  const order = ['P1', 'P2', 'P3', 'HLE']
  return [...seen.values()].sort(
    (a, b) => order.indexOf(a.paperCode) - order.indexOf(b.paperCode),
  )
}

/** Human label used in headings, aria-labels and the log drawer. */
export function paperLabel(p: ExamPaper): string {
  const session = p.sessionId
  return p.timezone ? `${session} ${p.timezone} · ${p.paperCode}` : `${session} · ${p.paperCode}`
}

export function formatDuration(minutes: number): string {
  if (minutes <= 0) return 'Coursework'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}
