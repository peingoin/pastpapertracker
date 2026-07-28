import type { ExamSession, Month, SessionId } from './types'

export const FIRST_YEAR = 2016
export const LAST_YEAR = 2026

/** May 2019 -> 4038, Nov 2019 -> 4039. Sorts chronologically. */
export function sessionOrdinal(year: number, month: Month): number {
  return year * 2 + (month === 'May' ? 0 : 1)
}

export function sessionIdOf(year: number, month: Month): SessionId {
  return `${month === 'May' ? 'M' : 'N'}${String(year).slice(2)}`
}

function build(): ExamSession[] {
  const out: ExamSession[] = []
  for (let year = FIRST_YEAR; year <= LAST_YEAR; year++) {
    for (const month of ['May', 'Nov'] as Month[]) {
      // November 2026 has not been sat yet (today is mid-2026).
      if (year === LAST_YEAR && month === 'Nov') continue
      out.push({
        id: sessionIdOf(year, month),
        year,
        month,
        ordinal: sessionOrdinal(year, month),
        label: `${month} ${year}`,
      })
    }
  }
  return out
}

export const SESSIONS: ExamSession[] = build()

export const SESSION_BY_ID = new Map(SESSIONS.map((s) => [s.id, s]))

export function ordinalOf(id: SessionId): number {
  const s = SESSION_BY_ID.get(id)
  if (s) return s.ordinal
  // Allow paper-set bounds that sit outside the generated range.
  const month: Month = id.startsWith('M') ? 'May' : 'Nov'
  const yy = Number(id.slice(1))
  return sessionOrdinal(2000 + yy, month)
}
