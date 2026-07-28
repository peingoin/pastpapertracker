import { Plus } from 'lucide-react'
import { useCallback, useEffect, useRef } from 'react'
import { subjectHueStyle } from '@/data/ib/subjects'
import { cn } from '@/lib/cn'
import {
  addDays,
  addMonths,
  formatDayLong,
  formatMinutes,
  isSameDay,
  monthGrid,
  startOfMonth,
  startOfWeek,
  todayISO,
  toISODate,
  WEEKDAYS,
} from '@/lib/dates'
import { dayWorkload, type PlanEntry } from '@/lib/plans'
import { PlanChip } from './PlanChip'

interface Props {
  month: Date
  byDay: Map<string, PlanEntry[]>
  onOpenDay: (iso: string) => void
  onOpenPlan: (entry: PlanEntry) => void
  /** Keyboard navigation past either edge of the grid pages the month. */
  onMonthChange: (month: Date) => void
}

/** How many chips fit before a day cell starts hiding them behind a count. */
const MAX_VISIBLE = 3

export function MonthGrid({ month, byDay, onOpenDay, onOpenPlan, onMonthChange }: Props) {
  const weeks = monthGrid(month)
  const days = weeks.flat()
  const today = todayISO()
  const monthIndex = startOfMonth(month).getMonth()
  const gridRef = useRef<HTMLDivElement>(null)
  /** Set when a key press pages the month; claimed once the new grid exists. */
  const pendingFocus = useRef<string | null>(null)

  // Exactly one day is in the tab order (roving tabindex): today when this
  // month contains it, otherwise the first of the month.
  const tabbableIso =
    days.find((d) => toISODate(d) === today && d.getMonth() === monthIndex) ??
    days.find((d) => d.getMonth() === monthIndex && d.getDate() === 1) ??
    days[0]

  const focusDay = useCallback((iso: string) => {
    const el = gridRef.current?.querySelector<HTMLElement>(`[data-day="${iso}"]`)
    el?.focus()
    return Boolean(el)
  }, [])

  // A key press that leaves the six rendered weeks pages the month instead of
  // dead-ending, so the grid can be walked from January to December by arrow.
  useEffect(() => {
    const iso = pendingFocus.current
    if (!iso) return
    pendingFocus.current = null
    focusDay(iso)
  }, [month, focusDay])

  const goTo = useCallback(
    (target: Date, forcePage = false) => {
      const iso = toISODate(target)
      if (!forcePage && focusDay(iso)) return
      pendingFocus.current = iso
      onMonthChange(startOfMonth(target))
    },
    [focusDay, onMonthChange],
  )

  /**
   * Arrow keys move a day at a time, up/down a week — the calendar convention.
   * Home/End jump to the ends of the focused week, PageUp/PageDown a month.
   */
  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const iso = (document.activeElement as HTMLElement | null)?.dataset.day
      if (!iso) return
      const [y, m, d] = iso.split('-').map(Number)
      // Date rolls over month and year boundaries for us.
      const focused = new Date(y, m - 1, d)

      switch (e.key) {
        case 'ArrowRight':
          goTo(addDays(focused, 1))
          break
        case 'ArrowLeft':
          goTo(addDays(focused, -1))
          break
        case 'ArrowDown':
          goTo(addDays(focused, 7))
          break
        case 'ArrowUp':
          goTo(addDays(focused, -7))
          break
        case 'Home':
          goTo(startOfWeek(focused))
          break
        case 'End':
          goTo(addDays(startOfWeek(focused), 6))
          break
        // Paging always changes the month, even when the target day happens to
        // be one of the neighbouring days already on screen.
        case 'PageUp':
          goTo(addMonths(focused, -1), true)
          break
        case 'PageDown':
          goTo(addMonths(focused, 1), true)
          break
        default:
          return
      }
      e.preventDefault()
    },
    [goTo],
  )

  return (
    // Rows are real elements rather than a flat seven-column grid: a gridcell
    // has to be inside a row for a screen reader to read out a position.
    <div
      ref={gridRef}
      role="grid"
      aria-label="Past paper plan by day"
      onKeyDown={onKeyDown}
      className="overflow-hidden rounded-lg border border-border bg-surface"
    >
      <div
        role="row"
        className="grid grid-cols-7 border-b border-border bg-surface-2 text-center"
      >
        {WEEKDAYS.map((d) => (
          <div key={d} role="columnheader" className="px-1 py-1.5 text-2xs font-medium text-muted">
            <span aria-hidden>{d.slice(0, 3)}</span>
            <span className="sr-only">{d}</span>
          </div>
        ))}
      </div>

      {weeks.map((week, w) => (
        <div key={w} role="row" className="grid grid-cols-7">
          {week.map((date, i) => {
            const iso = toISODate(date)
            const entries = byDay.get(iso)
            const outside = date.getMonth() !== monthIndex
            const isToday = iso === today
            const minutes = dayWorkload(entries)
            const hidden = entries ? Math.max(0, entries.length - MAX_VISIBLE) : 0

            return (
              <div
                key={iso}
                role="gridcell"
                className={cn(
                  'flex min-h-24 flex-col gap-0.5 border-r border-b border-border p-1 sm:min-h-28',
                  i === 6 && 'border-r-0',
                  w === weeks.length - 1 && 'border-b-0',
                  outside && 'bg-surface-2/40',
                )}
              >
                <button
                  type="button"
                  data-day={iso}
                  tabIndex={isSameDay(date, tabbableIso) ? 0 : -1}
                  onClick={() => onOpenDay(iso)}
                  aria-label={`${formatDayLong(date)} — ${
                    entries?.length ? `${entries.length} planned` : 'nothing planned'
                  }. Add a paper.`}
                  className={cn(
                    'group flex cursor-pointer items-center justify-between gap-1 rounded-sm px-1 py-0.5',
                    'transition-colors duration-[--dur] hover:bg-surface-hover',
                  )}
                >
                  <span
                    className={cn(
                      'tnum inline-grid size-5 place-items-center rounded-full font-mono text-xs',
                      isToday && 'bg-primary font-semibold text-on-primary',
                      !isToday && outside && 'text-faint',
                      !isToday && !outside && 'text-muted',
                    )}
                  >
                    {date.getDate()}
                  </span>
                  {minutes > 0 ? (
                    // A ~45px cell cannot hold "2h 15m" beside the date without
                    // wrapping under it; the agenda repeats the figure anyway.
                    <span className="tnum hidden font-mono text-2xs text-faint sm:inline">
                      {formatMinutes(minutes)}
                    </span>
                  ) : (
                    <Plus
                      aria-hidden
                      className="size-3 text-faint opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                    />
                  )}
                </button>

                {/* Below sm a 45px cell cannot hold "CHM P1" — it truncates to
                    "C…". Dots carry the shape of the month there, and the agenda
                    underneath carries the words. */}
                <button
                  type="button"
                  onClick={() => onOpenDay(iso)}
                  aria-hidden
                  tabIndex={-1}
                  className="flex cursor-pointer flex-wrap content-start gap-1 px-1 sm:hidden"
                >
                  {entries?.map((entry) => (
                    <span
                      key={entry.plan.id}
                      style={subjectHueStyle(entry.subjectId)}
                      className={cn(
                        'size-2 rounded-full',
                        entry.state === 'done'
                          ? 'bg-[oklch(var(--subj-done-l)_var(--subj-done-c)_var(--h))]'
                          : 'bg-[oklch(var(--subj-l)_var(--subj-c)_var(--h))]',
                        entry.state === 'overdue' &&
                          'ring-1 ring-danger ring-offset-1 ring-offset-surface',
                      )}
                    />
                  ))}
                </button>

                <div className="hidden min-h-0 flex-col gap-0.5 sm:flex">
                  {entries?.slice(0, MAX_VISIBLE).map((entry) => (
                    <PlanChip key={entry.plan.id} entry={entry} onClick={() => onOpenPlan(entry)} />
                  ))}
                  {hidden > 0 && (
                    <button
                      type="button"
                      onClick={() => onOpenDay(iso)}
                      className="cursor-pointer px-1 text-left text-2xs text-muted hover:text-ink"
                    >
                      +{hidden} more
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
