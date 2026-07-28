import { Flag, Timer, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDuration } from '@/data/ib/catalogue'
import { subjectShortLabel } from '@/data/ib/subjects'
import { TOPICS_BY_SUBJECT } from '@/data/ib/topics'
import type { AttemptStatus, ExamPaper } from '@/data/ib/types'
import { gradeFromPercent } from '@/data/ib/boundaries'
import { boundariesFor } from '@/lib/stats'
import { cn } from '@/lib/cn'
import { useDeleteAttempt, useSaveAttempt } from '@/hooks/useData'
import type { Attempt, TopicLoss, UserSettings } from '@/repo/types'
import { Button } from '@/components/ui/Button'
import { Drawer } from '@/components/ui/Drawer'
import { Field, TextArea, TextInput } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'
import { STATUS_META } from '@/components/status'

const STATUS_OPTIONS: AttemptStatus[] = ['attempted', 'marked', 'reviewed']

interface Props {
  paper: ExamPaper | null
  attempt: Attempt | null
  settings: UserSettings
  onClose: () => void
  onSaved: (examPaperId: string) => void
  /** Seconds recorded by exam mode, prefilled into the form. */
  prefillDurationSeconds?: number | null
  prefillCompletedInTime?: boolean | null
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

function draftKey(paperId: string) {
  return `ppt.draft.${paperId}`
}

export function LogAttemptDrawer({
  paper,
  attempt,
  settings,
  onClose,
  onSaved,
  prefillDurationSeconds = null,
  prefillCompletedInTime = null,
}: Props) {
  const save = useSaveAttempt()
  const remove = useDeleteAttempt()
  const toast = useToast()

  const [status, setStatus] = useState<AttemptStatus>('marked')
  const [attemptedOn, setAttemptedOn] = useState(today())
  const [scoreText, setScoreText] = useState('')
  const [notes, setNotes] = useState('')
  const [flagged, setFlagged] = useState(false)
  const [minutesText, setMinutesText] = useState('')
  const [wasTimed, setWasTimed] = useState(false)
  const [losses, setLosses] = useState<Record<string, string>>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})

  const topics = paper ? (TOPICS_BY_SUBJECT[paper.subjectId] ?? []) : []
  const isCoursework = paper ? paper.durationMinutes === 0 : false

  // Load an existing attempt, or an unsaved draft for this paper.
  useEffect(() => {
    if (!paper) return
    setTouched({})

    if (attempt) {
      setStatus(attempt.status)
      setAttemptedOn(attempt.attemptedOn)
      setScoreText(attempt.rawScore === null ? '' : String(attempt.rawScore))
      setNotes(attempt.notes)
      setFlagged(attempt.flaggedForRedo)
      setWasTimed(attempt.wasTimed)
      setMinutesText(
        attempt.durationSeconds ? String(Math.round(attempt.durationSeconds / 60)) : '',
      )
      setLosses(
        Object.fromEntries(attempt.topicLosses.map((t) => [t.topicId, String(t.marksLost)])),
      )
      return
    }

    let draft: Partial<Record<string, string>> | null = null
    try {
      const raw = localStorage.getItem(draftKey(paper.id))
      draft = raw ? JSON.parse(raw) : null
    } catch {
      draft = null
    }

    setStatus('marked')
    setAttemptedOn(draft?.attemptedOn ?? today())
    setScoreText(draft?.scoreText ?? '')
    setNotes(draft?.notes ?? '')
    setFlagged(false)
    setWasTimed(prefillDurationSeconds !== null)
    setMinutesText(
      prefillDurationSeconds !== null
        ? String(Math.round(prefillDurationSeconds / 60))
        : (draft?.minutesText ?? ''),
    )
    setLosses({})
  }, [paper, attempt, prefillDurationSeconds])

  // Autosave a draft so a mistaken dismiss does not lose the entry.
  useEffect(() => {
    if (!paper || attempt) return
    const id = setTimeout(() => {
      try {
        localStorage.setItem(
          draftKey(paper.id),
          JSON.stringify({ attemptedOn, scoreText, notes, minutesText }),
        )
      } catch {
        /* ignore */
      }
    }, 400)
    return () => clearTimeout(id)
  }, [paper, attempt, attemptedOn, scoreText, notes, minutesText])

  const score = scoreText.trim() === '' ? null : Number(scoreText)
  const maxMarks = paper?.maxMarks ?? 0

  const scoreError = useMemo(() => {
    if (score === null) return null
    if (!Number.isFinite(score)) return 'Enter a number.'
    if (score < 0) return 'Score cannot be negative.'
    if (score > maxMarks) return `This paper is out of ${maxMarks} marks.`
    return null
  }, [score, maxMarks])

  const dateError = attemptedOn > today() ? 'That date is in the future.' : null

  const pct = score !== null && maxMarks > 0 && !scoreError ? (score / maxMarks) * 100 : null
  const grade =
    pct !== null && paper ? gradeFromPercent(pct, boundariesFor(paper.subjectId, settings)) : null

  const totalLost = Object.values(losses).reduce((s, v) => s + (Number(v) || 0), 0)
  const marksDropped = score !== null ? maxMarks - score : null
  const lossMismatch =
    marksDropped !== null && totalLost > 0 && totalLost > marksDropped
      ? `Tagged ${totalLost} marks lost but only ${marksDropped} were dropped.`
      : null

  const canSave = !scoreError && !dateError && paper !== null

  async function handleSave() {
    if (!paper || !canSave) return

    const topicLosses: TopicLoss[] = Object.entries(losses)
      .map(([topicId, v]) => ({ topicId, marksLost: Number(v) || 0 }))
      .filter((t) => t.marksLost > 0)

    const minutes = Number(minutesText)
    await save.mutateAsync({
      ...(attempt ? { id: attempt.id } : {}),
      examPaperId: paper.id,
      attemptedOn,
      rawScore: score,
      maxMarks,
      durationSeconds: Number.isFinite(minutes) && minutes > 0 ? Math.round(minutes * 60) : null,
      wasTimed,
      completedInTime:
        prefillCompletedInTime ??
        (wasTimed && Number.isFinite(minutes) && minutes > 0 && paper.durationMinutes > 0
          ? minutes <= paper.durationMinutes
          : null),
      status,
      notes,
      flaggedForRedo: flagged,
      topicLosses,
    })

    try {
      localStorage.removeItem(draftKey(paper.id))
    } catch {
      /* ignore */
    }

    toast.push({
      tone: 'success',
      title: attempt ? 'Attempt updated' : 'Logged',
      detail:
        pct !== null
          ? `${paper.paperCode} · ${Math.round(pct)}%${grade ? ` · grade ${grade} est.` : ''}`
          : `${paper.paperCode} marked as ${STATUS_META[status].short.toLowerCase()}`,
    })

    onSaved(paper.id)
    onClose()
  }

  async function handleDelete() {
    if (!attempt) return
    await remove.mutateAsync(attempt.id)
    toast.push({ tone: 'info', title: 'Attempt deleted' })
    onClose()
  }

  if (!paper) return null

  return (
    <Drawer
      open
      onClose={onClose}
      title={`${paper.sessionId}${paper.timezone ? ` ${paper.timezone}` : ''} · ${paper.paperCode}`}
      subtitle={
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <Link
            to={`/subjects/${paper.subjectId}`}
            className="text-primary hover:underline"
            onClick={onClose}
          >
            {subjectShortLabel(paper.subjectId)}
          </Link>
          <span aria-hidden className="text-faint">
            ·
          </span>
          <span className="tnum font-mono text-xs">
            {paper.maxMarks} marks · {formatDuration(paper.durationMinutes)}
          </span>
        </span>
      }
      footer={
        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            onClick={handleSave}
            loading={save.isPending}
            disabled={!canSave}
            className="flex-1"
          >
            {attempt ? 'Save changes' : 'Log attempt'}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-sm font-medium text-ink">Where you got to</legend>
          <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Attempt status">
            {STATUS_OPTIONS.map((opt) => {
              const meta = STATUS_META[opt]
              const Icon = meta.icon
              const selected = status === opt
              return (
                <button
                  key={opt}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setStatus(opt)}
                  className={cn(
                    'flex min-h-11 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border px-2 py-2 text-xs transition-colors duration-[--dur]',
                    selected
                      ? 'border-primary bg-primary-quiet font-medium text-primary'
                      : 'border-border text-muted hover:border-border-strong hover:text-ink',
                  )}
                >
                  <Icon aria-hidden className={cn('size-4', selected ? '' : meta.className)} />
                  {meta.short}
                </button>
              )
            })}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Score"
            hint={`Out of ${maxMarks}`}
            error={touched.score ? scoreError : null}
          >
            {({ id, describedBy }) => (
              <TextInput
                id={id}
                aria-describedby={describedBy}
                type="number"
                inputMode="numeric"
                min={0}
                max={maxMarks}
                placeholder="—"
                value={scoreText}
                invalid={Boolean(touched.score && scoreError)}
                onChange={(e) => setScoreText(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, score: true }))}
              />
            )}
          </Field>

          <Field label="Date" error={touched.date ? dateError : null}>
            {({ id, describedBy }) => (
              <TextInput
                id={id}
                aria-describedby={describedBy}
                type="date"
                max={today()}
                value={attemptedOn}
                invalid={Boolean(touched.date && dateError)}
                onChange={(e) => setAttemptedOn(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, date: true }))}
              />
            )}
          </Field>
        </div>

        {pct !== null && (
          <div className="flex items-baseline justify-between rounded-md border border-border bg-surface-2 px-3 py-2.5">
            <span className="text-sm text-muted">
              {Math.round(pct)}% of {maxMarks}
            </span>
            {grade !== null && (
              <span className="flex items-baseline gap-1.5">
                <span className="tnum font-mono text-lg font-semibold text-ink">{grade}</span>
                <span className="text-xs text-muted">est. grade</span>
              </span>
            )}
          </div>
        )}

        {!isCoursework && (
          <Field
            label="Time taken"
            hint={`Official length is ${formatDuration(paper.durationMinutes)}. Leave blank if untimed.`}
          >
            {({ id, describedBy }) => (
              <div className="flex items-center gap-2">
                <TextInput
                  id={id}
                  aria-describedby={describedBy}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  placeholder="—"
                  value={minutesText}
                  onChange={(e) => {
                    setMinutesText(e.target.value)
                    setWasTimed(e.target.value.trim() !== '')
                  }}
                  className="max-w-28"
                />
                <span className="text-sm text-muted">minutes</span>
                {minutesText.trim() !== '' &&
                  Number(minutesText) > paper.durationMinutes && (
                    <span className="flex items-center gap-1 text-xs text-accent">
                      <Timer aria-hidden className="size-3.5" />
                      over time
                    </span>
                  )}
              </div>
            )}
          </Field>
        )}

        {topics.length > 0 && (
          <fieldset>
            <legend className="text-sm font-medium text-ink">Marks lost by topic</legend>
            <p className="mt-1 mb-2.5 text-xs text-muted">
              Optional. Tagging these is what builds the weak-topic view.
            </p>
            <div className="flex flex-col gap-1">
              {topics.map((t) => (
                <div key={t.id} className="flex items-center gap-2">
                  <label
                    htmlFor={`loss-${t.id}`}
                    className="min-w-0 flex-1 truncate text-sm text-muted"
                    title={t.name}
                  >
                    <span className="font-mono text-2xs text-faint">{t.code}</span> {t.name}
                  </label>
                  <input
                    id={`loss-${t.id}`}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    placeholder="0"
                    value={losses[t.id] ?? ''}
                    onChange={(e) => setLosses((l) => ({ ...l, [t.id]: e.target.value }))}
                    className="h-9 w-16 shrink-0 rounded-md border border-border bg-surface px-2 text-center text-sm text-ink placeholder:text-faint hover:border-border-strong"
                  />
                </div>
              ))}
            </div>
            {lossMismatch && (
              <p role="alert" className="mt-2 text-xs text-accent">
                {lossMismatch}
              </p>
            )}
          </fieldset>
        )}

        <Field label="Notes">
          {({ id }) => (
            <TextArea
              id={id}
              placeholder="What went wrong, what to revisit…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          )}
        </Field>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-border px-3 py-2.5 hover:border-border-strong">
          <input
            type="checkbox"
            checked={flagged}
            onChange={(e) => setFlagged(e.target.checked)}
            className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[var(--accent)]"
          />
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 text-sm font-medium text-ink">
              <Flag aria-hidden className="size-3.5 text-accent" />
              Flag for a redo
            </span>
            <span className="mt-0.5 block text-xs text-muted">
              Puts this paper at the top of your revision queue.
            </span>
          </span>
        </label>

        {attempt && (
          <div className="border-t border-border pt-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDelete}
              loading={remove.isPending}
              iconLeft={<Trash2 aria-hidden className="size-3.5" />}
              className="text-danger hover:bg-danger-quiet hover:text-danger"
            >
              Delete this attempt
            </Button>
          </div>
        )}
      </div>
    </Drawer>
  )
}
