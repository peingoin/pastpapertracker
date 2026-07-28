import { Check, TriangleAlert } from 'lucide-react'
import { SUBJECT_BY_ID, subjectHueStyle, subjectShortLabel } from '@/data/ib/subjects'
import { cn } from '@/lib/cn'
import { formatMinutes, fromISODate, relativeDay } from '@/lib/dates'
import type { PlanEntry } from '@/lib/plans'

/**
 * The written form of the calendar. On phones it is the only readable view of
 * what is coming; everywhere it is the text alternative to a colour-coded grid,
 * so the plan never depends on distinguishing six hues.
 */
export function PlanAgenda({
  byDay,
  fromIso,
  days = 14,
  onOpenDay,
}: {
  byDay: Map<string, PlanEntry[]>
  fromIso: string
  days?: number
  onOpenDay: (iso: string) => void
}) {
  const start = fromISODate(fromIso)
  const upcoming: { iso: string; entries: PlanEntry[] }[] = []

  for (let i = 0; i < days; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate(),
    ).padStart(2, '0')}`
    const entries = byDay.get(iso)
    if (entries?.length) upcoming.push({ iso, entries })
  }

  if (upcoming.length === 0) return null

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold text-ink">Next {days} days</h2>
      <ol className="flex flex-col gap-px overflow-hidden rounded-lg border border-border">
        {upcoming.map(({ iso, entries }) => {
          const remaining = entries
            .filter((e) => e.state !== 'done')
            .reduce((s, e) => s + e.minutes, 0)
          return (
            <li key={iso} className="bg-surface px-3.5 py-3">
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onOpenDay(iso)}
                  className="cursor-pointer text-sm font-medium text-ink hover:text-primary"
                >
                  {fromISODate(iso).toLocaleDateString(undefined, {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                  })}
                  <span className="ml-1.5 text-xs font-normal text-muted">
                    {relativeDay(iso)}
                  </span>
                </button>
                {remaining > 0 && (
                  <span className="tnum shrink-0 font-mono text-xs text-muted">
                    {formatMinutes(remaining)}
                  </span>
                )}
              </div>

              <ul className="flex flex-col gap-1">
                {entries.map((entry) => {
                  const subject = SUBJECT_BY_ID.get(entry.subjectId)
                  const done = entry.state === 'done'
                  return (
                    <li key={entry.plan.id} className="flex items-center gap-2">
                      <span
                        aria-hidden
                        style={subjectHueStyle(entry.subjectId)}
                        className={cn(
                          'size-2 shrink-0 rounded-full',
                          done
                            ? 'bg-[oklch(var(--subj-done-l)_var(--subj-done-c)_var(--h))]'
                            : 'bg-[oklch(var(--subj-l)_var(--subj-c)_var(--h))]',
                        )}
                      />
                      <span
                        className={cn(
                          'min-w-0 flex-1 truncate text-sm',
                          done ? 'text-muted line-through' : 'text-ink',
                        )}
                      >
                        {subjectShortLabel(entry.subjectId)}
                      </span>
                      <span className="tnum shrink-0 font-mono text-xs text-muted">
                        {entry.sessionLabel} · {entry.paperCode}
                      </span>
                      {done ? (
                        <span className="flex shrink-0 items-center gap-1 text-2xs text-success">
                          <Check aria-hidden className="size-3" />
                          done
                        </span>
                      ) : entry.state === 'overdue' ? (
                        <span className="flex shrink-0 items-center gap-1 text-2xs text-danger">
                          <TriangleAlert aria-hidden className="size-3" />
                          late
                        </span>
                      ) : (
                        <span className="shrink-0 text-2xs text-transparent select-none">
                          done
                        </span>
                      )}
                      <span className="sr-only">
                        {subject?.name} {subject?.level}, {entry.sessionLabel},{' '}
                        {entry.paperCode}, {entry.state}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
