import { Check, Clock, Plus, Trash2, TriangleAlert } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  EXAM_PAPERS_BY_SUBJECT,
  formatDuration,
  paperRowsFor,
} from '@/data/ib/catalogue'
import { ordinalOf, SESSION_BY_ID } from '@/data/ib/sessions'
import { SUBJECT_BY_ID, subjectHueStyle, subjectShortLabel } from '@/data/ib/subjects'
import { cn } from '@/lib/cn'
import { formatDayLong, formatMinutes, fromISODate } from '@/lib/dates'
import type { PlanEntry } from '@/lib/plans'
import { useDeletePlan, useSavePlan } from '@/hooks/useData'
import type { CellState } from '@/lib/stats'
import { Button } from '@/components/ui/Button'
import { Drawer } from '@/components/ui/Drawer'
import { Select, TextInput } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'

interface Props {
  dayIso: string
  entries: PlanEntry[]
  enabledSubjects: string[]
  cells: Map<string, CellState>
  plannedPaperIds: Set<string>
  onClose: () => void
  onOpenPaper: (examPaperId: string) => void
}

export function PlanDayDrawer({
  dayIso,
  entries,
  enabledSubjects,
  cells,
  plannedPaperIds,
  onClose,
  onOpenPaper,
}: Props) {
  const savePlan = useSavePlan()
  const deletePlan = useDeletePlan()
  const toast = useToast()

  const [subjectId, setSubjectId] = useState(enabledSubjects[0] ?? '')
  const [paperCode, setPaperCode] = useState('')
  const [sessionKey, setSessionKey] = useState('')
  const [note, setNote] = useState('')

  const paperRows = useMemo(() => (subjectId ? paperRowsFor(subjectId) : []), [subjectId])

  const effectivePaperCode = paperCode || paperRows[0]?.paperCode || ''

  /** Candidate sittings for the chosen subject + paper, untouched ones first. */
  const candidates = useMemo(() => {
    if (!subjectId || !effectivePaperCode) return []
    return (EXAM_PAPERS_BY_SUBJECT[subjectId] ?? [])
      .filter((p) => p.paperCode === effectivePaperCode)
      .map((p) => ({
        paper: p,
        done: cells.has(p.id),
        planned: plannedPaperIds.has(p.id),
      }))
      .sort((a, b) => {
        // Newest first, but push already-done and already-planned to the bottom.
        // Session ids sort chronologically only by ordinal — "N25" is a later
        // string than "M26" but an earlier sitting.
        const rank = (x: typeof a) => (x.done ? 2 : x.planned ? 1 : 0)
        return (
          rank(a) - rank(b) ||
          ordinalOf(b.paper.sessionId) - ordinalOf(a.paper.sessionId) ||
          (a.paper.timezone ?? '').localeCompare(b.paper.timezone ?? '')
        )
      })
  }, [subjectId, effectivePaperCode, cells, plannedPaperIds])

  const selected =
    candidates.find((c) => c.paper.id === sessionKey) ??
    candidates.find((c) => !c.done && !c.planned) ??
    candidates[0]

  const totalMinutes = entries
    .filter((e) => e.state !== 'done')
    .reduce((s, e) => s + e.minutes, 0)

  async function add() {
    if (!selected) return
    await savePlan.mutateAsync({
      examPaperId: selected.paper.id,
      plannedFor: dayIso,
      note,
    })
    toast.push({
      tone: 'success',
      title: 'Added to your plan',
      detail: `${subjectShortLabel(selected.paper.subjectId)} · ${selected.paper.sessionId}${
        selected.paper.timezone ? ` ${selected.paper.timezone}` : ''
      } ${selected.paper.paperCode}`,
    })
    setNote('')
    setSessionKey('')
  }

  async function remove(planId: string) {
    await deletePlan.mutateAsync(planId)
    toast.push({ tone: 'info', title: 'Removed from your plan' })
  }

  const alreadyPlanned = selected ? plannedPaperIds.has(selected.paper.id) : false

  return (
    <Drawer
      open
      onClose={onClose}
      title={formatDayLong(fromISODate(dayIso))}
      subtitle={
        entries.length === 0 ? (
          'Nothing planned yet'
        ) : (
          <span className="flex items-center gap-1.5">
            <Clock aria-hidden className="size-3.5" />
            <span className="tnum font-mono">{formatMinutes(totalMinutes)}</span> of papers left
          </span>
        )
      }
    >
      <div className="flex flex-col gap-6">
        {entries.length > 0 && (
          <section className="flex flex-col gap-1.5">
            <h3 className="text-sm font-medium text-ink">Planned</h3>
            <ul className="flex flex-col gap-1.5">
              {entries.map((entry) => {
                const subject = SUBJECT_BY_ID.get(entry.subjectId)
                return (
                  <li
                    key={entry.plan.id}
                    style={subjectHueStyle(entry.subjectId)}
                    className={cn(
                      'flex items-center gap-2.5 rounded-md border px-3 py-2',
                      'border-[oklch(var(--subj-edge-l)_var(--subj-edge-c)_var(--h))]',
                      entry.state === 'done'
                        ? 'bg-[oklch(var(--subj-done-bg-l)_var(--subj-done-bg-c)_var(--h))]'
                        : 'bg-[oklch(var(--subj-bg-l)_var(--subj-bg-c)_var(--h))]',
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        entry.state === 'done'
                          ? 'text-[oklch(var(--subj-done-l)_var(--subj-done-c)_var(--h))]'
                          : 'text-[oklch(var(--subj-l)_var(--subj-c)_var(--h))]',
                      )}
                    >
                      {entry.state === 'done' ? (
                        <Check className="size-4" />
                      ) : entry.state === 'overdue' ? (
                        <TriangleAlert className="size-4 text-danger" />
                      ) : (
                        <Clock className="size-4" />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          'truncate text-sm font-medium',
                          entry.state === 'done'
                            ? 'text-[oklch(var(--subj-done-l)_var(--subj-done-c)_var(--h))] line-through'
                            : 'text-[oklch(var(--subj-l)_var(--subj-c)_var(--h))]',
                        )}
                      >
                        {subject ? `${subject.name} ${subject.level}` : entry.subjectId}
                      </p>
                      <p className="tnum font-mono text-xs text-muted">
                        {entry.sessionLabel} · {entry.paperCode} · {formatMinutes(entry.minutes)}
                      </p>
                      {entry.plan.note && (
                        <p className="mt-0.5 text-xs text-muted">{entry.plan.note}</p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onOpenPaper(entry.plan.examPaperId)}
                      >
                        {entry.state === 'done' ? 'View' : 'Log'}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Remove ${entry.sessionLabel} ${entry.paperCode} from this day`}
                        onClick={() => remove(entry.plan.id)}
                        className="text-muted hover:text-danger"
                      >
                        <Trash2 aria-hidden className="size-3.5" />
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        <section className="flex flex-col gap-3 border-t border-border pt-5">
          <h3 className="text-sm font-medium text-ink">Add a paper</h3>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted">Subject</span>
            <Select
              value={subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value)
                setPaperCode('')
                setSessionKey('')
              }}
            >
              {enabledSubjects.map((id) => (
                <option key={id} value={id}>
                  {subjectShortLabel(id)}
                </option>
              ))}
            </Select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted">Paper</span>
              <Select
                value={effectivePaperCode}
                onChange={(e) => {
                  setPaperCode(e.target.value)
                  setSessionKey('')
                }}
              >
                {paperRows.map((r) => (
                  <option key={r.paperCode} value={r.paperCode}>
                    {r.paperCode}
                  </option>
                ))}
              </Select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted">Session</span>
              <Select
                value={selected?.paper.id ?? ''}
                onChange={(e) => setSessionKey(e.target.value)}
              >
                {candidates.map((c) => (
                  <option key={c.paper.id} value={c.paper.id}>
                    {SESSION_BY_ID.get(c.paper.sessionId)?.label ?? c.paper.sessionId}
                    {c.paper.timezone ? ` ${c.paper.timezone}` : ''}
                    {c.done ? ' — done' : c.planned ? ' — planned' : ''}
                  </option>
                ))}
              </Select>
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted">Note (optional)</span>
            <TextInput
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Timed, or focus on section B…"
            />
          </label>

          {selected && (
            <p className="text-xs text-muted">
              {formatDuration(selected.paper.durationMinutes)} · {selected.paper.maxMarks} marks
              {alreadyPlanned && ' · already on your plan'}
            </p>
          )}

          <Button
            variant="primary"
            onClick={add}
            loading={savePlan.isPending}
            disabled={!selected || alreadyPlanned}
            iconLeft={<Plus aria-hidden className="size-4" />}
          >
            {alreadyPlanned ? 'Already planned' : 'Add to this day'}
          </Button>

          <p className="text-xs text-muted">
            Looking for what to do next? The{' '}
            <Link to="/queue" className="text-primary hover:underline" onClick={onClose}>
              revision queue
            </Link>{' '}
            ranks papers by what will move your grade most.
          </p>
        </section>
      </div>
    </Drawer>
  )
}
