import { CalendarDays, ChevronLeft, ChevronRight, TriangleAlert } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { EXAM_PAPER_BY_ID } from '@/data/ib/catalogue'
import { SUBJECTS, subjectHueStyle, subjectShortLabel } from '@/data/ib/subjects'
import {
  addDays,
  addMonths,
  formatMinutes,
  relativeDay,
  startOfMonth,
  startOfWeek,
  todayISO,
  toISODate,
  formatMonth,
} from '@/lib/dates'
import { groupByDay, planSummary, type PlanEntry } from '@/lib/plans'
import { cn } from '@/lib/cn'
import { useTrackerData } from '@/hooks/useData'
import { usePaperDrawer } from '@/hooks/usePaperDrawer'
import { Page } from '@/components/layout/Page'
import { MonthGrid } from '@/components/calendar/MonthGrid'
import { PlanAgenda } from '@/components/calendar/PlanAgenda'
import { PlanDayDrawer } from '@/components/calendar/PlanDayDrawer'
import { LogAttemptDrawer } from '@/components/attempts/LogAttemptDrawer'
import { Button, IconButton } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'

export function PlanCalendar() {
  const { attempts, plans, settings, cells, isLoading } = useTrackerData()
  const drawer = usePaperDrawer(attempts)
  const [params, setParams] = useSearchParams()
  const [month, setMonth] = useState(() => startOfMonth(new Date()))

  const today = todayISO()
  const dayIso = params.get('day')

  const byDay = useMemo(() => groupByDay(plans, cells, today), [plans, cells, today])
  const plannedPaperIds = useMemo(() => new Set(plans.map((p) => p.examPaperId)), [plans])

  const weekStart = toISODate(startOfWeek(new Date()))
  const weekEnd = toISODate(addDays(startOfWeek(new Date()), 6))
  const summary = useMemo(
    () => planSummary(plans, cells, weekStart, weekEnd, today),
    [plans, cells, weekStart, weekEnd, today],
  )

  const openDay = (iso: string) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      next.set('day', iso)
      return next
    })
  }

  const closeDay = () => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('day')
        return next
      },
      { replace: true },
    )
  }

  /**
   * Swap the day drawer for the log drawer in one update. Closing and opening
   * separately would leave both mounted: each setParams callback reads the
   * params from the last render, so the second one puts `day` back.
   */
  const openPaper = (examPaperId: string) => {
    if (!EXAM_PAPER_BY_ID.has(examPaperId)) return
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      next.delete('day')
      next.set('log', examPaperId)
      return next
    })
  }

  if (isLoading) {
    return (
      <Page title="Plan">
        <Skeleton className="h-[32rem] w-full" />
      </Page>
    )
  }

  const remainingToday = summary.today.filter((e) => e.state !== 'done')
  const todayMinutes = remainingToday.reduce((s, e) => s + e.minutes, 0)

  return (
    <Page
      title="Plan"
      wide
      lede={
        plans.length === 0
          ? 'Pick a day and add the papers you intend to sit. Logging a paper anywhere in the app ticks it off here.'
          : remainingToday.length > 0
            ? `${remainingToday.length} ${remainingToday.length === 1 ? 'paper' : 'papers'} to write today — ${formatMinutes(todayMinutes)} of exam time.`
            : summary.overdue.length > 0
              ? 'Nothing due today, but some planned papers have slipped past their date.'
              : 'Nothing due today.'
      }
      actions={
        <div className="flex items-center gap-1">
          <IconButton
            label="Previous month"
            size="sm"
            onClick={() => setMonth((m) => addMonths(m, -1))}
          >
            <ChevronLeft aria-hidden className="size-4" />
          </IconButton>
          <span
            aria-live="polite"
            className="min-w-36 text-center text-sm font-medium text-ink"
          >
            {formatMonth(month)}
          </span>
          <IconButton
            label="Next month"
            size="sm"
            onClick={() => setMonth((m) => addMonths(m, 1))}
          >
            <ChevronRight aria-hidden className="size-4" />
          </IconButton>
          <Button
            size="sm"
            variant="secondary"
            className="ml-1"
            onClick={() => setMonth(startOfMonth(new Date()))}
          >
            Today
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        {summary.overdue.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border border-danger/40 bg-danger-quiet px-3.5 py-2.5">
            <span className="flex items-center gap-2 text-sm font-medium text-danger">
              <TriangleAlert aria-hidden className="size-4" />
              {summary.overdue.length} planned{' '}
              {summary.overdue.length === 1 ? 'paper has' : 'papers have'} slipped
            </span>
            <span className="text-xs text-muted">
              Oldest was {relativeDay(summary.overdue[0].plan.plannedFor)}. Open the day to move
              or drop it.
            </span>
            <Button
              size="sm"
              variant="secondary"
              className="ml-auto"
              onClick={() => openDay(summary.overdue[0].plan.plannedFor)}
            >
              Review
            </Button>
          </div>
        )}

        {plans.length === 0 ? (
          <EmptyState
            icon={<CalendarDays className="size-6" />}
            title="No papers planned"
            body="Click any day to schedule a past paper. Days show how much exam time you've committed to, so you can see an over-loaded week before you live through it."
          />
        ) : null}

        <MonthGrid
          month={month}
          byDay={byDay}
          onOpenDay={openDay}
          onOpenPlan={(entry: PlanEntry) => openDay(entry.plan.plannedFor)}
          onMonthChange={setMonth}
        />

        <SubjectKey enabledSubjects={settings.enabledSubjects} />

        <PlanAgenda byDay={byDay} fromIso={today} onOpenDay={openDay} />
      </div>

      {dayIso && (
        <PlanDayDrawer
          dayIso={dayIso}
          entries={byDay.get(dayIso) ?? []}
          enabledSubjects={settings.enabledSubjects}
          cells={cells}
          plannedPaperIds={plannedPaperIds}
          onClose={closeDay}
          onOpenPaper={openPaper}
        />
      )}

      <LogAttemptDrawer
        paper={drawer.paper}
        attempt={drawer.attempt}
        settings={settings}
        onClose={drawer.close}
        onSaved={drawer.onSaved}
      />
    </Page>
  )
}

/** The colour key. Chips also carry the subject code, so this is a convenience. */
function SubjectKey({ enabledSubjects }: { enabledSubjects: string[] }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
      {SUBJECTS.filter((s) => enabledSubjects.includes(s.id)).map((s) => (
        <li key={s.id} className="flex items-center gap-1.5 text-xs text-muted">
          <span
            aria-hidden
            style={subjectHueStyle(s.id)}
            className={cn(
              'size-3 shrink-0 rounded-sm',
              'bg-[oklch(var(--subj-l)_var(--subj-c)_var(--h))]',
            )}
          />
          <span className="font-mono text-2xs">{s.code}</span>
          {subjectShortLabel(s.id)}
        </li>
      ))}
    </ul>
  )
}
