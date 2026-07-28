import { ArrowLeft, Pause, Play, RotateCcw, Square } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { EXAM_PAPER_BY_ID, formatDuration } from '@/data/ib/catalogue'
import { subjectShortLabel } from '@/data/ib/subjects'
import { cn } from '@/lib/cn'
import { useTrackerData } from '@/hooks/useData'
import { Page } from '@/components/layout/Page'
import { Button } from '@/components/ui/Button'
import { LogAttemptDrawer } from '@/components/attempts/LogAttemptDrawer'

function format(totalSeconds: number): string {
  const abs = Math.abs(totalSeconds)
  const h = Math.floor(abs / 3600)
  const m = Math.floor((abs % 3600) / 60)
  const s = abs % 60
  const body = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${totalSeconds < 0 ? '+' : ''}${h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : body}`
}

export function ExamMode() {
  const { paperId = '' } = useParams()
  const navigate = useNavigate()
  const { attempts, settings } = useTrackerData()

  const paper = EXAM_PAPER_BY_ID.get(decodeURIComponent(paperId)) ?? null
  const totalSeconds = (paper?.durationMinutes ?? 0) * 60

  const [elapsed, setElapsed] = useState(0)
  const [running, setRunning] = useState(false)
  const [finished, setFinished] = useState(false)
  const startedAt = useRef<number | null>(null)
  const accumulated = useRef(0)

  const tick = useCallback(() => {
    if (startedAt.current === null) return
    setElapsed(accumulated.current + Math.floor((Date.now() - startedAt.current) / 1000))
  }, [])

  useEffect(() => {
    if (!running) return
    const id = setInterval(tick, 250)
    return () => clearInterval(id)
  }, [running, tick])

  const start = () => {
    startedAt.current = Date.now()
    setRunning(true)
  }

  const pause = () => {
    tick()
    accumulated.current = elapsed
    startedAt.current = null
    setRunning(false)
  }

  const reset = () => {
    accumulated.current = 0
    startedAt.current = null
    setElapsed(0)
    setRunning(false)
    setFinished(false)
  }

  const stop = () => {
    if (running) pause()
    setFinished(true)
  }

  // Warn before losing a running timer.
  useEffect(() => {
    if (!running) return
    const handler = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [running])

  if (!paper) {
    return (
      <Page title="Paper not found" lede="That paper is not in the catalogue.">
        <Link to="/coverage" className="text-sm text-primary hover:underline">
          Back to coverage
        </Link>
      </Page>
    )
  }

  const remaining = totalSeconds - elapsed
  const overtime = remaining < 0
  const progress = totalSeconds > 0 ? Math.min(elapsed / totalSeconds, 1) : 0

  const existing =
    attempts
      .filter((a) => a.examPaperId === paper.id)
      .sort((a, b) => (a.attemptedOn < b.attemptedOn ? 1 : -1))[0] ?? null

  return (
    <Page
      title="Timed mode"
      lede={
        <Link
          to="/queue"
          className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink"
        >
          <ArrowLeft aria-hidden className="size-3" />
          Back to queue
        </Link>
      }
    >
      <div className="mx-auto flex max-w-lg flex-col items-center gap-6 rounded-lg border border-border bg-surface px-6 py-10">
        <div className="text-center">
          <p className="text-sm text-muted">{subjectShortLabel(paper.subjectId)}</p>
          <p className="tnum mt-1 font-mono text-base text-ink">
            {paper.sessionId}
            {paper.timezone ? ` ${paper.timezone}` : ''} · {paper.paperCode}
          </p>
          <p className="mt-1 text-xs text-muted">
            {formatDuration(paper.durationMinutes)} · {paper.maxMarks} marks
          </p>
        </div>

        <div
          className="tnum font-mono text-2xl font-semibold tabular-nums sm:text-[3.5rem] sm:leading-none"
          style={{ color: overtime ? 'var(--accent)' : 'var(--ink)' }}
          role="timer"
          aria-live="off"
        >
          {format(remaining)}
        </div>
        <p aria-live="polite" className="sr-only">
          {overtime
            ? `Over time by ${format(remaining)}`
            : `${Math.floor(remaining / 60)} minutes remaining`}
        </p>

        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          aria-label="Time elapsed"
        >
          <div
            className={cn(
              'h-full rounded-full transition-[width] duration-1000 ease-linear',
              overtime ? 'bg-accent' : 'bg-primary',
            )}
            style={{ width: `${progress * 100}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          {!running ? (
            <Button
              variant="primary"
              onClick={start}
              iconLeft={<Play aria-hidden className="size-4" />}
            >
              {elapsed > 0 ? 'Resume' : 'Start'}
            </Button>
          ) : (
            <Button
              variant="secondary"
              onClick={pause}
              iconLeft={<Pause aria-hidden className="size-4" />}
            >
              Pause
            </Button>
          )}
          <Button
            variant="secondary"
            onClick={stop}
            disabled={elapsed === 0}
            iconLeft={<Square aria-hidden className="size-4" />}
          >
            Finish & log
          </Button>
          <Button
            variant="ghost"
            onClick={reset}
            disabled={elapsed === 0}
            iconLeft={<RotateCcw aria-hidden className="size-4" />}
          >
            Reset
          </Button>
        </div>

        {overtime && (
          <p className="text-center text-xs text-accent">
            You are past the official length. That gets recorded with the attempt.
          </p>
        )}
      </div>

      {finished && (
        <LogAttemptDrawer
          paper={paper}
          attempt={existing}
          settings={settings}
          prefillDurationSeconds={elapsed}
          prefillCompletedInTime={totalSeconds > 0 ? elapsed <= totalSeconds : null}
          onClose={() => setFinished(false)}
          onSaved={() => navigate(`/subjects/${paper.subjectId}`)}
        />
      )}
    </Page>
  )
}
