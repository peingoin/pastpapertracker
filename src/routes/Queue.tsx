import { CircleDashed, Flag, ListChecks, Play, TrendingDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EXAM_PAPER_BY_ID, formatDuration } from '@/data/ib/catalogue'
import { subjectShortLabel } from '@/data/ib/subjects'
import { buildQueue, type QueueItem } from '@/lib/stats'
import type { Plan } from '@/repo/types'
import { cn } from '@/lib/cn'
import { useTrackerData } from '@/hooks/useData'
import { usePaperDrawer } from '@/hooks/usePaperDrawer'
import { Page } from '@/components/layout/Page'
import { LogAttemptDrawer } from '@/components/attempts/LogAttemptDrawer'
import { SchedulePopover } from '@/components/calendar/SchedulePopover'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { Button } from '@/components/ui/Button'

const REASON: Record<
  QueueItem['reason'],
  { label: string; icon: typeof Flag; className: string }
> = {
  flagged: { label: 'Flagged', icon: Flag, className: 'text-accent' },
  unmarked: { label: 'Unmarked', icon: CircleDashed, className: 'text-cell-attempted' },
  'low-score': { label: 'Weak score', icon: TrendingDown, className: 'text-danger' },
  gap: { label: 'Never done', icon: ListChecks, className: 'text-muted' },
}

export function Queue() {
  const { attempts, plans, settings, cells, isLoading } = useTrackerData()
  const drawer = usePaperDrawer(attempts)

  const queue = buildQueue(attempts, cells, settings.enabledSubjects, 40)
  // Earliest plan per paper, so a queue row can show when it is already booked
  // and rescheduling moves that plan instead of adding another.
  const planFor = new Map<string, Plan>()
  for (const p of plans) {
    const current = planFor.get(p.examPaperId)
    if (!current || p.plannedFor < current.plannedFor) planFor.set(p.examPaperId, p)
  }

  if (isLoading) {
    return (
      <Page title="Revision queue">
        <Skeleton className="h-64 w-full" />
      </Page>
    )
  }

  const groups = (['flagged', 'unmarked', 'low-score', 'gap'] as QueueItem['reason'][])
    .map((reason) => ({ reason, items: queue.filter((q) => q.reason === reason) }))
    .filter((g) => g.items.length > 0)

  return (
    <Page
      title="Revision queue"
      lede="Ordered by what will move your grade most: redos you flagged, papers you never marked, weak scores, then the newest gaps."
    >
      {queue.length === 0 ? (
        <EmptyState
          icon={<ListChecks className="size-6" />}
          title="Queue is clear"
          body="Nothing flagged, nothing unmarked, and no weak scores. Open the coverage grid to pick your next paper."
          action={
            <Link to="/coverage">
              <Button variant="primary" size="sm">
                Open coverage grid
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="flex flex-col gap-6">
          {groups.map((group) => {
            const meta = REASON[group.reason]
            const Icon = meta.icon
            return (
              <section key={group.reason} className="flex flex-col gap-2">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <Icon aria-hidden className={cn('size-4', meta.className)} />
                  {meta.label}
                  <span className="tnum font-mono text-xs font-normal text-muted">
                    {group.items.length}
                  </span>
                </h2>
                <ul className="flex flex-col gap-px overflow-hidden rounded-lg border border-border">
                  {group.items.map((item) => {
                    const paper = EXAM_PAPER_BY_ID.get(item.examPaperId)
                    if (!paper) return null
                    return (
                      <li
                        key={item.examPaperId}
                        className="flex items-center gap-2 bg-surface px-3.5 py-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium text-ink">
                            {subjectShortLabel(paper.subjectId)}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
                            <span className="tnum font-mono">
                              {paper.sessionId}
                              {paper.timezone ? ` ${paper.timezone}` : ''} · {paper.paperCode}
                            </span>
                            <span aria-hidden className="text-faint">
                              ·
                            </span>
                            <span>{item.detail}</span>
                          </div>
                        </div>

                        <SchedulePopover
                          examPaperId={paper.id}
                          label={`${subjectShortLabel(paper.subjectId)} ${paper.sessionId} ${paper.paperCode}`}
                          plan={planFor.get(paper.id) ?? null}
                        />
                        {paper.durationMinutes > 0 && (
                          <Link to={`/exam/${encodeURIComponent(paper.id)}`} className="shrink-0">
                            <Button
                              size="sm"
                              variant="secondary"
                              iconLeft={<Play aria-hidden className="size-3" />}
                            >
                              <span className="hidden sm:inline">
                                {formatDuration(paper.durationMinutes)}
                              </span>
                              <span className="sm:hidden">Timer</span>
                            </Button>
                          </Link>
                        )}
                        <Button size="sm" variant="ghost" onClick={() => drawer.open(paper)}>
                          Log
                        </Button>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })}
        </div>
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
