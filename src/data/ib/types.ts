export type Level = 'SL' | 'HL'
export type Month = 'May' | 'Nov'
export type Timezone = 'TZ1' | 'TZ2' | null

export interface Subject {
  id: string
  code: string
  name: string
  level: Level
  group: number
  sortOrder: number
  /**
   * OKLCH hue used for this subject on the calendar. Spread around the wheel so
   * six chips stay separable; every chip also carries the subject code as text,
   * so colour is never the only signal.
   */
  hue: number
}

export interface PaperSpec {
  /** Stable within a subject: P1, P1A, P1B, P2, P3, HLE */
  code: string
  name: string
  maxMarks: number
  durationMinutes: number
  /** Coursework and November sittings have no timezone split. */
  timezoned: boolean
  /** Weight toward the subject's final external grade, 0-1. */
  weight: number
  note?: string
}

/**
 * Papers change when a syllabus changes. Rather than a global "era" enum,
 * each subject carries dated sets — Physics/Chemistry moved to two papers at
 * M25, Economics changed at M22, English Lit at M21, French B at M20.
 */
export interface PaperSet {
  /** Session id, inclusive. */
  from: SessionId
  /** Session id, inclusive. null = still current. */
  to: SessionId | null
  label: string
  papers: PaperSpec[]
}

export type SessionId = string // 'M19', 'N24'

export interface ExamSession {
  id: SessionId
  year: number
  month: Month
  /** Sortable: May 2019 -> 4038, Nov 2019 -> 4039 */
  ordinal: number
  label: string
}

export interface Topic {
  id: string
  subjectId: string
  code: string
  name: string
}

/** One real past paper that exists in the world. The unit users attempt. */
export interface ExamPaper {
  id: string
  subjectId: string
  sessionId: SessionId
  paperCode: string
  paperName: string
  timezone: Timezone
  maxMarks: number
  durationMinutes: number
}

export type AttemptStatus = 'attempted' | 'marked' | 'reviewed'

/** What the matrix renders per cell. 'not-started' is the absence of an attempt. */
export type CellStatus = 'not-started' | AttemptStatus

export interface GradeBoundary {
  grade: 1 | 2 | 3 | 4 | 5 | 6 | 7
  /** Lower bound, percent of total marks. */
  lowerPct: number
}
