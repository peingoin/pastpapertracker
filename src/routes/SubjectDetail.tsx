import { ArrowLeft, ChartLine, Target } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { EXAM_PAPERS_BY_SUBJECT, paperRowsFor } from '@/data/ib/catalogue'
import { SUBJECT_BY_ID, subjectLabel } from '@/data/ib/subjects'
import { formatPct, scoreTrend, topicLossSummary } from '@/lib/stats'
import { useTrackerData } from '@/hooks/useData'
import { usePaperDrawer } from '@/hooks/usePaperDrawer'
import { Page, Section } from '@/components/layout/Page'
import { CoverageMatrix } from '@/components/coverage/CoverageMatrix'
import { CoverageLegend } from '@/components/coverage/CoverageLegend'
import { LogAttemptDrawer } from '@/components/attempts/LogAttemptDrawer'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'

export function SubjectDetail() {
  const { subjectId = '' } = useParams()
  const { attempts, settings, cells, stats, gradeColors, isLoading } = useTrackerData()
  const drawer = usePaperDrawer(attempts)

  const subject = SUBJECT_BY_ID.get(subjectId)
  const s = stats.find((x) => x.subjectId === subjectId)

  const trend = useMemo(() => scoreTrend(subjectId, attempts), [subjectId, attempts])
  const topics = useMemo(() => topicLossSummary(subjectId, attempts), [subjectId, attempts])
  const perPaper = useMemo(() => {
    const rows = paperRowsFor(subjectId)
    const papers = EXAM_PAPERS_BY_SUBJECT[subjectId] ?? []
    return rows.map((r) => {
      const scored = papers
        .filter((p) => p.paperCode === r.paperCode)
        .map((p) => cells.get(p.id)?.pct)
        .filter((v): v is number => v != null)
      return {
        paperCode: r.paperCode,
        paperName: r.paperName,
        count: scored.length,
        avg: scored.length ? scored.reduce((a, b) => a + b, 0) / scored.length : null,
        best: scored.length ? Math.max(...scored) : null,
      }
    })
  }, [subjectId, cells])

  if (isLoading) {
    return (
      <Page title="Subject">
        <Skeleton className="h-96 w-full" />
      </Page>
    )
  }

  if (!subject || !s) {
    return (
      <Page title="Subject not found" lede="That subject is not one you are tracking. Turn it on in Settings if you take it.">
        <Link to="/" className="text-sm text-primary hover:underline">
          Back to overview
        </Link>
      </Page>
    )
  }

  return (
    <Page
      title={subjectLabel(subjectId)}
      wide
      lede={
        <>
          <Link
            to="/coverage"
            className="mb-2 inline-flex items-center gap-1 text-xs text-muted hover:text-ink"
          >
            <ArrowLeft aria-hidden className="size-3" />
            All subjects
          </Link>
          <br />
          <span className="tnum font-mono">
            {s.startedPapers}/{s.totalPapers} papers
          </span>{' '}
          · best {formatPct(s.bestPct)} · average {formatPct(s.averagePct)}
          {s.recentPct !== null && <> · last five {formatPct(s.recentPct)}</>}
        </>
      }
      actions={
        s.estimatedGrade !== null ? (
          <div className="rounded-lg border border-border bg-surface px-4 py-2 text-right">
            <div className="tnum font-mono text-2xl leading-none font-semibold text-ink">
              {s.estimatedGrade}
            </div>
            <div className="mt-1 text-2xs text-muted">
              est. grade · weighted across {s.gradeBasis.join(' · ')}
            </div>
          </div>
        ) : null
      }
    >
      <div className="flex flex-col gap-8">
        <Section title="Coverage">
          <CoverageMatrix
            subjectIds={[subjectId]}
            cells={cells}
            stats={stats}
            gradeColors={gradeColors}
            onOpenPaper={drawer.open}
            justSavedId={drawer.justSavedId}
          />
          <CoverageLegend colors={gradeColors.get(subjectId)} />
        </Section>

        <div className="grid gap-8 lg:grid-cols-2">
          <Section title="Score over time">
            {trend.length < 2 ? (
              <EmptyState
                icon={<ChartLine className="size-6" />}
                title="Not enough scored papers yet"
                body="Log at least two scored attempts and a trend line will appear here."
              />
            ) : (
              <div className="rounded-lg border border-border bg-surface p-3">
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={trend} margin={{ top: 8, right: 8, bottom: 4, left: -20 }}>
                    <CartesianGrid stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: 'var(--muted)', fontSize: 11 }}
                      stroke="var(--border)"
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      domain={[0, 100]}
                      unit="%"
                      tick={{ fill: 'var(--muted)', fontSize: 11 }}
                      stroke="var(--border)"
                    />
                    <RTooltip
                      contentStyle={{
                        background: 'var(--surface-2)',
                        border: '1px solid var(--border)',
                        borderRadius: 8,
                        color: 'var(--ink)',
                        fontSize: 12,
                      }}
                      labelFormatter={(_l, p) => p?.[0]?.payload?.paper ?? ''}
                      formatter={(v) => [`${v}%`, 'Score']}
                    />
                    {/* No entrance animation: the data must be readable the
                        instant the page paints, and a 1.5s reveal is exactly
                        what breaks under reduced motion and in screenshots. */}
                    <Line
                      type="monotone"
                      dataKey="pct"
                      stroke="var(--primary)"
                      strokeWidth={2}
                      dot={{ r: 3, fill: 'var(--primary)' }}
                      activeDot={{ r: 5 }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
                <table className="sr-only">
                  <caption>Score by paper over time</caption>
                  <thead>
                    <tr>
                      <th scope="col">Paper</th>
                      <th scope="col">Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trend.map((t, i) => (
                      <tr key={i}>
                        <td>
                          {t.paper} on {t.label}
                        </td>
                        <td>{t.pct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>

          <Section title="Where the marks go">
            {topics.length === 0 ? (
              <EmptyState
                icon={<Target className="size-6" />}
                title="No topics tagged yet"
                body="When you log an attempt, fill in the marks-lost-by-topic fields and this chart will show what is actually costing you."
              />
            ) : (
              <div className="rounded-lg border border-border bg-surface p-3">
                <ResponsiveContainer width="100%" height={Math.max(180, topics.length * 34)}>
                  <BarChart
                    data={topics}
                    layout="vertical"
                    margin={{ top: 4, right: 16, bottom: 4, left: 8 }}
                  >
                    <CartesianGrid stroke="var(--border)" horizontal={false} />
                    <XAxis
                      type="number"
                      tick={{ fill: 'var(--muted)', fontSize: 11 }}
                      stroke="var(--border)"
                    />
                    <YAxis
                      type="category"
                      dataKey="code"
                      width={54}
                      tick={{ fill: 'var(--muted)', fontSize: 11 }}
                      stroke="var(--border)"
                    />
                    <RTooltip
                      cursor={{ fill: 'var(--surface-hover)' }}
                      contentStyle={{
                        background: 'var(--surface-2)',
                        border: '1px solid var(--border)',
                        borderRadius: 8,
                        color: 'var(--ink)',
                        fontSize: 12,
                      }}
                      formatter={(v, _n, item) => [
                        `${v} marks over ${item.payload.attempts} papers`,
                        item.payload.name as string,
                      ]}
                    />
                    <Bar
                      dataKey="marksLost"
                      fill="var(--accent)"
                      radius={[0, 3, 3, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
                <ul className="sr-only">
                  {topics.map((t) => (
                    <li key={t.topicId}>
                      {t.name}: {t.marksLost} marks lost across {t.attempts} papers
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Section>
        </div>

        <Section title="By paper">
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[32rem] border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-surface-2">
                  <th scope="col" className="px-3 py-2 text-xs font-medium text-muted">
                    Paper
                  </th>
                  <th scope="col" className="px-3 py-2 text-right text-xs font-medium text-muted">
                    Scored
                  </th>
                  <th scope="col" className="px-3 py-2 text-right text-xs font-medium text-muted">
                    Average
                  </th>
                  <th scope="col" className="px-3 py-2 text-right text-xs font-medium text-muted">
                    Best
                  </th>
                </tr>
              </thead>
              <tbody>
                {perPaper.map((row) => (
                  <tr key={row.paperCode} className="border-b border-border last:border-b-0">
                    <td className="px-3 py-2.5">
                      <div className="font-mono text-xs text-muted">{row.paperCode}</div>
                      <div className="text-sm text-ink">{row.paperName}</div>
                    </td>
                    <td className="tnum px-3 py-2.5 text-right font-mono text-sm text-muted">
                      {row.count}
                    </td>
                    <td className="tnum px-3 py-2.5 text-right font-mono text-sm text-ink">
                      {formatPct(row.avg)}
                    </td>
                    <td className="tnum px-3 py-2.5 text-right font-mono text-sm text-ink">
                      {formatPct(row.best)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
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
