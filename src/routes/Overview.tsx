import { ArrowRight, CalendarDays, Flag, PenLine, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EXAM_PAPER_BY_ID } from '@/data/ib/catalogue'
import { subjectHueStyle, subjectShortLabel } from '@/data/ib/subjects'
import { cn } from '@/lib/cn'
import { addDays, relativeDay, startOfWeek, toISODate } from '@/lib/dates'
import { planSummary } from '@/lib/plans'
import { buildQueue, formatPct, predictedTotal } from '@/lib/stats'
import { useTrackerData } from '@/hooks/useData'
import { usePaperDrawer } from '@/hooks/usePaperDrawer'
import { Page, Section } from '@/components/layout/Page'
import { CoverageMatrix } from '@/components/coverage/CoverageMatrix'
import { CoverageLegend } from '@/components/coverage/CoverageLegend'
import { RailStrip } from '@/components/coverage/RailStrip'
import { LogAttemptDrawer } from '@/components/attempts/LogAttemptDrawer'
import { EmptyState } from '@/components/ui/EmptyState'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { cellFillStyle, FLAGGED_RING, gradeLabel } from '@/components/cellVisuals'
import { normalizeGradeColors } from '@/data/ib/gradeColors'
import { gradeFromPercent } from '@/data/ib/boundaries'
import { boundariesFor } from '@/lib/stats'

export function Overview() {
  const { attempts, plans, settings, cells, stats, gradeColors, isLoading } = useTrackerData()
  const drawer = usePaperDrawer(attempts)

  const weekStart = toISODate(startOfWeek(new Date()))
  const weekEnd = toISODate(addDays(startOfWeek(new Date()), 6))
  const summary = planSummary(plans, cells, weekStart, weekEnd)
  const dueNow = [...summary.today.filter((e) => e.state !== 'done'), ...summary.overdue]

  const totalStarted = stats.reduce((s, x) => s + x.startedPapers, 0)
  const predicted = predictedTotal(stats)
  const queue = buildQueue(attempts, cells, settings.enabledSubjects, 5)

  const recent = [...attempts]
    .sort((a, b) => (a.attemptedOn < b.attemptedOn ? 1 : -1))
    .slice(0, 6)

  if (isLoading) {
    return (
      <Page title="Overview">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-64 w-full" />
        </div>
      </Page>
    )
  }

  return (
    <Page
      title="Overview"
      wide
      lede={
        totalStarted === 0
          ? 'Nothing logged yet. Pick any cell in the grid below to record your first paper.'
          : undefined
      }
    >
      <div className="flex flex-col gap-12">
        {dueNow.length > 0 && (
          <Section
            title="On your plan"
            action={
              <Link
                to="/plan"
                className="flex items-center gap-1 text-xs text-primary hover:underline"
              >
                Calendar
                <ArrowRight aria-hidden className="size-3" />
              </Link>
            }
          >
            <ul className="flex flex-wrap gap-2">
              {dueNow.slice(0, 6).map((entry) => {
                const paper = EXAM_PAPER_BY_ID.get(entry.plan.examPaperId)
                if (!paper) return null
                const late = entry.state === 'overdue'
                return (
                  <li key={entry.plan.id}>
                    <button
                      type="button"
                      onClick={() => drawer.open(paper)}
                      style={subjectHueStyle(entry.subjectId)}
                      className={cn(
                        'flex cursor-pointer items-center gap-2.5 rounded-md border px-3.5 py-2.5 text-left transition-[filter] hover:brightness-110',
                        'border-[oklch(var(--subj-edge-l)_var(--subj-edge-c)_var(--h))]',
                        'bg-[oklch(var(--subj-bg-l)_var(--subj-bg-c)_var(--h))]',
                        late && 'border-danger/50',
                      )}
                    >
                      <span className="text-[oklch(var(--subj-l)_var(--subj-c)_var(--h))]">
                        {late ? (
                          <TriangleAlert aria-hidden className="size-3.5 text-danger" />
                        ) : (
                          <CalendarDays aria-hidden className="size-3.5" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-[oklch(var(--subj-l)_var(--subj-c)_var(--h))]">
                          {subjectShortLabel(entry.subjectId)}
                        </span>
                        <span className="tnum block font-mono text-2xs text-muted">
                          {entry.sessionLabel} · {entry.paperCode} ·{' '}
                          {late ? relativeDay(entry.plan.plannedFor) : 'today'}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </Section>
        )}

        {/* The grid and the per-subject standing are the same story at two
            zoom levels, so on a wide screen they sit side by side rather than
            stacking and leaving the right half of the page empty. The split
            waits for 1750px because 32 session columns need ~900px before the
            matrix would rather scroll than share the row — an xl (1280px)
            split makes it narrower than it was when stacked. */}
        <div className="grid gap-12 min-[1750px]:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] min-[1750px]:gap-10">
          <Section
            title="Coverage"
            // A grid item defaults to min-width:auto, so without this the
            // matrix's intrinsic width sets the column width instead of the
            // other way round.
            className="min-w-0"
            action={
              <Link
                to="/coverage"
                className="flex items-center gap-1 text-xs text-primary hover:underline"
              >
                Full grid
                <ArrowRight aria-hidden className="size-3" />
              </Link>
            }
          >
            <CoverageMatrix
              subjectIds={settings.enabledSubjects}
              cells={cells}
              stats={stats}
              gradeColors={gradeColors}
              onOpenPaper={drawer.open}
              justSavedId={drawer.justSavedId}
              dense
            />
            <CoverageLegend />
          </Section>

          <Section title="Where you stand">
            {/* Between md and the 1750px split this list owns the full page
                width, where a single column strands the rail and the metadata
                at opposite ends of a 1290px row. Two columns keep the eye
                travel short. Above 1750px it is back in the narrow rail beside
                the matrix, so one column is right again. An odd subject count
                lets the last row span both, rather than leaving a notch. */}
            <ul
              className={cn(
                'grid gap-px overflow-hidden rounded-lg border border-border',
                'md:max-[1749px]:grid-cols-2',
                'md:max-[1749px]:[&>li:last-child:nth-child(odd)]:col-span-2',
              )}
            >
              {stats.map((s) => (
                <li key={s.subjectId}>
                  <Link
                    to={`/subjects/${s.subjectId}`}
                    className="flex items-center gap-4 bg-surface px-4 py-4 transition-colors hover:bg-surface-hover"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-base font-medium text-ink">
                          {subjectShortLabel(s.subjectId)}
                        </span>
                        <span className="tnum shrink-0 font-mono text-sm text-muted">
                          {s.startedPapers}/{s.totalPapers}
                        </span>
                      </div>
                      <RailStrip
                        subjectId={s.subjectId}
                        cells={cells}
                        colors={gradeColors.get(s.subjectId)}
                        className="mt-2.5"
                      />
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-muted">
                        <span className="tnum font-mono">best {formatPct(s.bestPct)}</span>
                        {s.lastSessionLabel && (
                          <>
                            <span aria-hidden className="text-faint">
                              ·
                            </span>
                            <span className="tnum font-mono">last {s.lastSessionLabel}</span>
                          </>
                        )}
                        {s.flaggedPapers > 0 && (
                          <>
                            <span aria-hidden className="text-faint">
                              ·
                            </span>
                            <span className="flex items-center gap-1 text-accent">
                              <Flag aria-hidden className="size-3" />
                              {s.flaggedPapers} flagged
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      {s.estimatedGrade !== null ? (
                        <>
                          <div className="tnum font-mono text-2xl font-semibold text-ink">
                            {s.estimatedGrade}
                          </div>
                          <div className="text-2xs text-faint">est.</div>
                        </>
                      ) : (
                        <div className="text-2xs text-faint">no score yet</div>
                      )}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>

            {predicted.counted > 0 && (
              <p className="text-xs text-muted">
                Estimated subject total{' '}
                <strong className="tnum font-mono font-semibold text-ink">
                  {predicted.total}
                </strong>{' '}
                across {predicted.counted} scored{' '}
                {predicted.counted === 1 ? 'subject' : 'subjects'} — grade boundaries are
                estimates, and core points are not included.
              </p>
            )}
          </Section>
        </div>

        {/* Both of these are activity logs — reading one against the other is
            the point, so they share a row. */}
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-10">
            <Section
              title="Up next"
              action={
                <Link
                  to="/queue"
                  className="flex items-center gap-1 text-xs text-primary hover:underline"
                >
                  Full queue
                  <ArrowRight aria-hidden className="size-3" />
                </Link>
              }
            >
              {queue.length === 0 ? (
                <EmptyState
                  icon={<PenLine className="size-6" />}
                  title="Nothing queued"
                  body="Flag a paper for a redo, or log a score below 55%, and it will show up here."
                />
              ) : (
                <ul className="flex flex-col gap-px overflow-hidden rounded-lg border border-border">
                  {queue.map((item) => {
                    const paper = EXAM_PAPER_BY_ID.get(item.examPaperId)
                    if (!paper) return null
                    return (
                      <li key={item.examPaperId}>
                        <button
                          type="button"
                          onClick={() => drawer.open(paper)}
                          className="flex w-full cursor-pointer items-center gap-3 bg-surface px-4 py-3.5 text-left transition-colors hover:bg-surface-hover"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-base text-ink">
                              {subjectShortLabel(paper.subjectId)}
                            </div>
                            <div className="text-sm text-muted">{item.detail}</div>
                          </div>
                          <span className="tnum shrink-0 font-mono text-sm text-faint">
                            {paper.sessionId}
                            {paper.timezone ? ` ${paper.timezone}` : ''} · {paper.paperCode}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Section>

            <Section title="Recently logged">
              {recent.length === 0 ? (
                <EmptyState
                  icon={<PenLine className="size-6" />}
                  title="No attempts logged"
                  body="Click any square in the coverage grid to record a paper you've done."
                  action={
                    <Button variant="secondary" size="sm" onClick={() => {}} disabled>
                      Pick a cell above
                    </Button>
                  }
                />
              ) : (
                <ul className="flex flex-col gap-px overflow-hidden rounded-lg border border-border">
                  {recent.map((a) => {
                    const paper = EXAM_PAPER_BY_ID.get(a.examPaperId)
                    if (!paper) return null
                    const pct =
                      a.rawScore !== null && a.maxMarks > 0
                        ? Math.round((a.rawScore / a.maxMarks) * 100)
                        : null
                    // The grade this one attempt earned, not the cell's best —
                    // this is a log of what happened, so it shows that attempt.
                    const grade =
                      pct === null
                        ? null
                        : gradeFromPercent(pct, boundariesFor(paper.subjectId, settings))
                    return (
                      <li key={a.id}>
                        <button
                          type="button"
                          onClick={() => drawer.open(paper)}
                          className="flex w-full cursor-pointer items-center gap-3 bg-surface px-4 py-3.5 text-left transition-colors hover:bg-surface-hover"
                        >
                          <span
                            aria-hidden
                            title={gradeLabel(grade, true)}
                            style={{
                              ...cellFillStyle(
                                grade,
                                true,
                                gradeColors.get(paper.subjectId) ?? normalizeGradeColors(),
                              ),
                              ...(a.flaggedForRedo ? FLAGGED_RING : {}),
                            }}
                            className="size-3.5 shrink-0 rounded-[3px]"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-base text-ink">
                              {subjectShortLabel(paper.subjectId)}
                            </div>
                            <div className="tnum font-mono text-sm text-muted">
                              {paper.sessionId}
                              {paper.timezone ? ` ${paper.timezone}` : ''} · {paper.paperCode}
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <div className="tnum font-mono text-base text-ink">
                              {pct === null ? '—' : `${pct}%`}
                            </div>
                            <div className="tnum font-mono text-xs text-faint">
                              {a.attemptedOn}
                            </div>
                          </div>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Section>
        </div>
      </div>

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
