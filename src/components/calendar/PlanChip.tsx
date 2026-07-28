import { Check, TriangleAlert } from 'lucide-react'
import { SUBJECT_BY_ID, subjectHueStyle } from '@/data/ib/subjects'
import { cn } from '@/lib/cn'
import type { PlanEntry } from '@/lib/plans'

/**
 * One planned paper. Colour carries the subject so a week heavy in one subject
 * is obvious at a glance, but the subject code is always present as text and
 * done/overdue carry their own glyph — colour is never the only signal.
 */
export function PlanChip({
  entry,
  onClick,
  compact = false,
}: {
  entry: PlanEntry
  onClick: () => void
  compact?: boolean
}) {
  const subject = SUBJECT_BY_ID.get(entry.subjectId)
  const done = entry.state === 'done'
  const overdue = entry.state === 'overdue'

  return (
    <button
      type="button"
      onClick={onClick}
      style={subjectHueStyle(entry.subjectId)}
      aria-label={`${subject?.name ?? entry.subjectId} ${subject?.level ?? ''}, ${entry.sessionLabel}, ${entry.paperCode} — ${
        done ? 'done' : overdue ? 'overdue' : 'planned'
      }`}
      className={cn(
        'group flex w-full cursor-pointer items-center gap-1 rounded-sm px-1 py-0.5 text-left',
        'transition-[filter] duration-[--dur] hover:brightness-110',
        done
          ? // Desaturated rather than faded — see --subj-done-* in tokens.css.
            'bg-[oklch(var(--subj-done-bg-l)_var(--subj-done-bg-c)_var(--h))] text-[oklch(var(--subj-done-l)_var(--subj-done-c)_var(--h))]'
          : 'bg-[oklch(var(--subj-bg-l)_var(--subj-bg-c)_var(--h))] text-[oklch(var(--subj-l)_var(--subj-c)_var(--h))]',
        overdue && 'ring-1 ring-danger ring-inset',
        compact ? 'text-2xs' : 'text-xs',
      )}
    >
      {done ? (
        <Check aria-hidden className="size-2.5 shrink-0" />
      ) : overdue ? (
        <TriangleAlert aria-hidden className="size-2.5 shrink-0 text-danger" />
      ) : (
        <span
          aria-hidden
          className="size-1.5 shrink-0 rounded-full bg-current"
        />
      )}
      <span className={cn('truncate font-medium', done && 'line-through')}>
        {subject?.code ?? '—'} {entry.paperCode}
      </span>
    </button>
  )
}
