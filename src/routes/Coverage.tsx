import { Table2, LayoutGrid } from 'lucide-react'
import { useMemo, useState } from 'react'
import { EXAM_PAPERS_BY_SUBJECT } from '@/data/ib/catalogue'
import { SESSIONS } from '@/data/ib/sessions'
import { subjectShortLabel } from '@/data/ib/subjects'
import type { ExamPaper } from '@/data/ib/types'
import { EMPTY_CELL, gradeColorsFor, type CellState } from '@/lib/stats'
import { cn } from '@/lib/cn'
import { useTrackerData } from '@/hooks/useData'
import type { UserSettings } from '@/repo/types'
import { usePaperDrawer } from '@/hooks/usePaperDrawer'
import { Page } from '@/components/layout/Page'
import { CoverageMatrix } from '@/components/coverage/CoverageMatrix'
import { CoverageLegend } from '@/components/coverage/CoverageLegend'
import { LogAttemptDrawer } from '@/components/attempts/LogAttemptDrawer'
import { Select } from '@/components/ui/Field'
import { Skeleton } from '@/components/ui/Skeleton'
import { cellFillStyle, FLAGGED_RING, gradeLabel } from '@/components/cellVisuals'

type View = 'grid' | 'table'

export function Coverage() {
  const { attempts, settings, cells, stats, gradeColors, isLoading } = useTrackerData()
  const drawer = usePaperDrawer(attempts)

  const [view, setView] = useState<View>('grid')
  const [subjectFilter, setSubjectFilter] = useState('all')
  const [fromYear, setFromYear] = useState('2016')

  const subjectIds =
    subjectFilter === 'all' ? settings.enabledSubjects : [subjectFilter]

  const sessions = useMemo(
    () => SESSIONS.filter((s) => s.year >= Number(fromYear)),
    [fromYear],
  )

  const years = useMemo(() => [...new Set(SESSIONS.map((s) => s.year))], [])

  if (isLoading) {
    return (
      <Page title="Coverage" wide>
        <Skeleton className="h-96 w-full" />
      </Page>
    )
  }

  return (
    <Page
      title="Coverage"
      wide
      lede="Every past paper that exists for the subjects you take. Click any square to log or edit an attempt."
      actions={
        <div
          role="group"
          aria-label="View mode"
          className="flex rounded-md border border-border p-0.5"
        >
          {(
            [
              ['grid', 'Grid', LayoutGrid],
              ['table', 'Table', Table2],
            ] as const
          ).map(([value, label, Icon]) => (
            <button
              key={value}
              type="button"
              aria-pressed={view === value}
              onClick={() => setView(value)}
              className={cn(
                'flex min-h-9 cursor-pointer items-center gap-1.5 rounded px-2.5 text-xs transition-colors',
                view === value
                  ? 'bg-primary-quiet font-medium text-primary'
                  : 'text-muted hover:text-ink',
              )}
            >
              <Icon aria-hidden className="size-3.5" />
              {label}
            </button>
          ))}
        </div>
      }
    >
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted">Subject</span>
          <Select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="h-9 w-52 text-sm"
          >
            <option value="all">All subjects</option>
            {settings.enabledSubjects.map((id) => (
              <option key={id} value={id}>
                {subjectShortLabel(id)}
              </option>
            ))}
          </Select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted">From</span>
          <Select
            value={fromYear}
            onChange={(e) => setFromYear(e.target.value)}
            className="h-9 w-28 text-sm"
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </Select>
        </label>

        {/* Only meaningful when one subject is on screen: with "All subjects"
            the palettes may differ per subject and no single key is true. */}
        <CoverageLegend
          colors={subjectFilter === 'all' ? undefined : gradeColors.get(subjectFilter)}
          className="ml-auto pb-1.5"
        />
      </div>

      {view === 'grid' ? (
        <CoverageMatrix
          subjectIds={subjectIds}
          cells={cells}
          stats={stats}
          gradeColors={gradeColors}
          sessions={sessions}
          onOpenPaper={drawer.open}
          justSavedId={drawer.justSavedId}
        />
      ) : (
        <CoverageTable
          subjectIds={subjectIds}
          fromYear={Number(fromYear)}
          cells={cells}
          settings={settings}
          onOpen={drawer.open}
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

/**
 * The same data without relying on colour or spatial position — usable with a
 * screen reader, sortable, and honest about what is missing.
 */
function CoverageTable({
  subjectIds,
  fromYear,
  cells,
  settings,
  onOpen,
}: {
  subjectIds: string[]
  fromYear: number
  cells: Map<string, CellState>
  settings: UserSettings
  onOpen: (paper: ExamPaper) => void
}) {
  const rows = subjectIds
    .flatMap((id) => EXAM_PAPERS_BY_SUBJECT[id] ?? [])
    .filter((p) => Number(`20${p.sessionId.slice(1)}`) >= fromYear)
    .sort((a, b) => (a.sessionId < b.sessionId ? 1 : a.sessionId > b.sessionId ? -1 : 0))

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full min-w-[40rem] border-collapse text-left">
        <caption className="sr-only">
          Past papers with estimated grade and best score
        </caption>
        <thead>
          <tr className="border-b border-border bg-surface-2">
            <th scope="col" className="px-3 py-2.5 text-sm font-medium text-muted">
              Subject
            </th>
            <th scope="col" className="px-3 py-2.5 text-sm font-medium text-muted">
              Session
            </th>
            <th scope="col" className="px-3 py-2.5 text-sm font-medium text-muted">
              Paper
            </th>
            <th scope="col" className="px-3 py-2.5 text-sm font-medium text-muted">
              Grade
            </th>
            <th scope="col" className="px-3 py-2.5 text-right text-sm font-medium text-muted">
              Best
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => {
            const state = cells.get(p.id) ?? EMPTY_CELL
            const attempted = state.attemptCount > 0
            return (
              <tr
                key={p.id}
                className="border-b border-border last:border-b-0 hover:bg-surface-hover"
              >
                <td className="px-3 py-2.5 text-base text-ink">{subjectShortLabel(p.subjectId)}</td>
                <td className="tnum px-3 py-2.5 font-mono text-sm text-muted">
                  {p.sessionId}
                  {p.timezone ? ` ${p.timezone}` : ''}
                </td>
                <td className="px-3 py-2.5 font-mono text-sm text-muted">{p.paperCode}</td>
                <td className="px-3 py-2.5">
                  <span className="flex items-center gap-1.5 text-sm text-muted">
                    {attempted && (
                      <span
                        aria-hidden
                        style={{
                          ...cellFillStyle(state.grade, true, gradeColorsFor(p.subjectId, settings)),
                          ...(state.flagged ? FLAGGED_RING : {}),
                        }}
                        className="size-3 shrink-0 rounded-[3px]"
                      />
                    )}
                    {gradeLabel(state.grade, attempted)}
                  </span>
                </td>
                <td className="tnum px-3 py-2.5 text-right font-mono text-base text-ink">
                  {state.pct === null ? (
                    <button
                      type="button"
                      onClick={() => onOpen(p)}
                      className="cursor-pointer text-sm text-primary hover:underline"
                    >
                      Log
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onOpen(p)}
                      className="cursor-pointer hover:underline"
                    >
                      {Math.round(state.pct)}%
                    </button>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
