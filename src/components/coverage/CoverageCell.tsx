import { memo } from 'react'
import { cn } from '@/lib/cn'
import { subjectShortLabel } from '@/data/ib/subjects'
import type { ExamPaper } from '@/data/ib/types'
import { EMPTY_CELL, type CellState } from '@/lib/stats'
import { STATUS_META } from '@/components/status'

const FILL: Record<CellState['status'], string> = {
  // ring-inset rather than a border so the box size never changes between
  // states — a 1px border on the empty state alone would shift the whole grid.
  'not-started': 'bg-cell-empty ring-1 ring-cell-empty-border ring-inset',
  attempted: 'bg-cell-attempted',
  marked: 'bg-cell-marked',
  reviewed: 'bg-cell-reviewed',
}

export function cellAriaLabel(paper: ExamPaper, state: CellState): string {
  const where = `${subjectShortLabel(paper.subjectId)}, ${paper.sessionId}${
    paper.timezone ? ` ${paper.timezone}` : ''
  }, ${paper.paperCode}`
  const status = STATUS_META[state.status].label
  const score =
    state.pct !== null ? `, best ${Math.round(state.pct)} percent` : ''
  const flag = state.flagged ? ', flagged for redo' : ''
  return `${where} — ${status}${score}${flag}`
}

interface Props {
  paper: ExamPaper
  state: CellState | undefined
  focusable: boolean
  justSaved: boolean
  onOpen: (paper: ExamPaper) => void
  onFocus: () => void
  dataCell: string
}

/**
 * One past paper. Untouched cells are near-invisible outlines; completed ones
 * are solid. That contrast is what makes a worked-through subject read as a
 * band of colour from across the room.
 */
export const CoverageCell = memo(function CoverageCell({
  paper,
  state = EMPTY_CELL,
  focusable,
  justSaved,
  onOpen,
  onFocus,
  dataCell,
}: Props) {
  return (
    <button
      type="button"
      role="gridcell"
      data-cell={dataCell}
      tabIndex={focusable ? 0 : -1}
      aria-label={cellAriaLabel(paper, state)}
      onFocus={onFocus}
      onClick={() => onOpen(paper)}
      className={cn(
        'relative size-full cursor-pointer rounded-[3px]',
        'transition-[background-color,transform] duration-[--dur] ease-[--ease-out-quart]',
        'hover:z-10 hover:brightness-115 motion-safe:hover:scale-[1.18]',
        FILL[state.status],
        justSaved && 'motion-safe:animate-[cell-fill_240ms_var(--ease-out-quart)]',
      )}
    >
      {state.flagged && (
        <span
          aria-hidden
          className="absolute -top-px -right-px size-1.5 rounded-full bg-cell-flagged ring-1 ring-bg"
        />
      )}
    </button>
  )
})
