import { CalendarPlus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { addDays, formatDayShort, todayISO, toISODate } from '@/lib/dates'
import { cn } from '@/lib/cn'
import { useSavePlan } from '@/hooks/useData'
import type { Plan } from '@/repo/types'
import { Button } from '@/components/ui/Button'
import { TextInput } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'

/** The upcoming Saturday, or today when it is already the weekend. */
function weekendISO(now = new Date()): string {
  const day = now.getDay() // Sunday 0 … Saturday 6
  return day === 0 || day === 6 ? toISODate(now) : toISODate(addDays(now, 6 - day))
}

/**
 * Schedule a paper without leaving the queue. Quick relative choices cover the
 * common case; the date field covers everything else, so this never becomes a
 * dead end for "the Saturday after next".
 */
export function SchedulePopover({
  examPaperId,
  label,
  plan,
}: {
  examPaperId: string
  label: string
  /** The paper's existing plan, if any — picking a date moves it rather than
   *  adding a second copy of the same paper to the calendar. */
  plan: Plan | null
}) {
  const [open, setOpen] = useState(false)
  const [date, setDate] = useState(plan?.plannedFor ?? todayISO())
  const savePlan = useSavePlan()
  const toast = useToast()
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  async function schedule(iso: string) {
    try {
      await savePlan.mutateAsync({
        // Reusing the id turns the save into a move.
        ...(plan ? { id: plan.id, note: plan.note } : { note: '' }),
        examPaperId,
        plannedFor: iso,
      })
      toast.push({
        tone: 'success',
        title: plan ? `Moved to ${formatDayShort(iso)}` : `Planned for ${formatDayShort(iso)}`,
        detail: label,
      })
      setOpen(false)
    } catch (err) {
      toast.push({
        tone: 'warning',
        title: 'Could not save that plan',
        detail: err instanceof Error ? err.message : 'Please try again.',
      })
    }
  }

  // Deduplicated by date, keeping the most specific label — on a Friday
  // "Tomorrow" and "This weekend" are the same day, and offering both twice
  // reads as a bug.
  const quick = [
    { label: 'Today', iso: todayISO() },
    { label: 'Tomorrow', iso: toISODate(addDays(new Date(), 1)) },
    { label: 'This weekend', iso: weekendISO() },
    { label: 'Next week', iso: toISODate(addDays(new Date(), 7)) },
  ].filter((q, i, all) => all.findIndex((o) => o.iso === q.iso) === i)

  return (
    <div ref={rootRef} className="relative">
      <Button
        size="sm"
        variant="ghost"
        aria-expanded={open}
        aria-haspopup="dialog"
        // Below sm the date label is display:none, which would leave the
        // trigger with no accessible name at all.
        aria-label={
          plan
            ? `Reschedule ${label}, currently ${formatDayShort(plan.plannedFor)}`
            : `Schedule ${label}`
        }
        onClick={() => setOpen((v) => !v)}
        iconLeft={<CalendarPlus aria-hidden className="size-3.5" />}
        className={cn(plan && 'text-primary')}
      >
        <span aria-hidden className="hidden sm:inline">
          {plan ? formatDayShort(plan.plannedFor) : 'Plan'}
        </span>
      </Button>

      {open && (
        <div
          role="dialog"
          aria-label={`Schedule ${label}`}
          className="absolute right-0 z-20 mt-1 w-56 rounded-lg border border-border bg-surface-2 p-2 shadow-lg"
          style={{ zIndex: 'var(--z-dropdown)' }}
        >
          <div className="flex flex-col gap-0.5">
            {quick.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => schedule(q.iso)}
                className="flex cursor-pointer items-center justify-between rounded px-2 py-1.5 text-left text-sm text-ink hover:bg-surface-hover"
              >
                {q.label}
                <span className="tnum font-mono text-2xs text-muted">
                  {formatDayShort(q.iso)}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-2 flex items-end gap-1.5 border-t border-border pt-2">
            <label className="flex flex-1 flex-col gap-1">
              <span className="text-2xs font-medium text-muted">Pick a date</span>
              <TextInput
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-9 text-sm"
              />
            </label>
            <Button
              size="sm"
              variant="primary"
              onClick={() => schedule(date)}
              loading={savePlan.isPending}
            >
              Add
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
