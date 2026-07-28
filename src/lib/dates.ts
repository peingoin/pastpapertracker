/**
 * Local-date helpers. Everything is handled as a local calendar day and
 * serialised as YYYY-MM-DD by hand — `toISOString()` converts to UTC first,
 * which silently shifts a plan to the previous day for anyone west of GMT.
 */

export type ISODate = string // YYYY-MM-DD

export function toISODate(d: Date): ISODate {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function fromISODate(s: ISODate): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function todayISO(): ISODate {
  return toISODate(new Date())
}

export function addDays(d: Date, n: number): Date {
  const out = new Date(d)
  out.setDate(out.getDate() + n)
  return out
}

export function addMonths(d: Date, n: number): Date {
  // Clamp to the last day when the target month is shorter (31 Jan + 1 month).
  const out = new Date(d.getFullYear(), d.getMonth() + n, 1)
  const lastDay = new Date(out.getFullYear(), out.getMonth() + 1, 0).getDate()
  out.setDate(Math.min(d.getDate(), lastDay))
  return out
}

export function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

/** Monday-first, matching how school timetables are written. */
export function startOfWeek(d: Date): Date {
  const out = new Date(d)
  const shift = (out.getDay() + 6) % 7
  out.setDate(out.getDate() - shift)
  out.setHours(0, 0, 0, 0)
  return out
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

/**
 * Six Monday-first weeks covering the month. Always six so the grid does not
 * change height as you page through months — a jumping layout makes the
 * next/previous buttons feel broken.
 */
export function monthGrid(month: Date): Date[][] {
  const first = startOfWeek(startOfMonth(month))
  const weeks: Date[][] = []
  for (let w = 0; w < 6; w++) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(first, w * 7 + i)))
  }
  return weeks
}

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function formatMonth(d: Date): string {
  return d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
}

export function formatDayLong(d: Date): string {
  return d.toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

export function formatDayShort(iso: ISODate): string {
  return fromISODate(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}

/** "in 3 days" / "yesterday" / "today" — relative, without a date library. */
export function relativeDay(iso: ISODate, from: Date = new Date()): string {
  const a = fromISODate(iso)
  const b = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  const days = Math.round((a.getTime() - b.getTime()) / 86_400_000)
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  if (days === -1) return 'yesterday'
  if (days > 0) return `in ${days} days`
  return `${Math.abs(days)} days ago`
}

export function formatMinutes(total: number): string {
  if (total <= 0) return '—'
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}
