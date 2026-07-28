import { Circle, CircleCheck, CircleDashed, CircleDot, Flag } from 'lucide-react'
import type { CellStatus } from '@/data/ib/types'

/**
 * The single status vocabulary for the whole app. Each state pairs a distinct
 * glyph with a distinct colour so it survives greyscale and colour blindness.
 */
export const STATUS_META: Record<
  CellStatus,
  { label: string; short: string; icon: typeof Circle; className: string }
> = {
  'not-started': {
    label: 'Not started',
    short: 'Not started',
    icon: Circle,
    className: 'text-faint',
  },
  attempted: {
    label: 'Attempted, not marked',
    short: 'Attempted',
    icon: CircleDashed,
    className: 'text-cell-attempted',
  },
  marked: { label: 'Marked', short: 'Marked', icon: CircleDot, className: 'text-primary' },
  reviewed: { label: 'Reviewed', short: 'Reviewed', icon: CircleCheck, className: 'text-success' },
}

export const FLAG_META = {
  label: 'Flagged for redo',
  icon: Flag,
  className: 'text-accent',
}

export function StatusIcon({
  status,
  className = 'size-3.5',
}: {
  status: CellStatus
  className?: string
}) {
  const Icon = STATUS_META[status].icon
  return <Icon aria-hidden className={className} />
}
