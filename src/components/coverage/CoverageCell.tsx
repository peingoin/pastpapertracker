import { memo } from 'react'
import { cn } from '@/lib/cn'
import { subjectShortLabel } from '@/data/ib/subjects'
import type { ExamPaper, GradeColors } from '@/data/ib/types'
import { EMPTY_CELL, type CellState } from '@/lib/stats'
import { cellFillStyle, FLAGGED_RING, gradeLabel } from '@/components/cellVisuals'

export function cellAriaLabel(
  paper: ExamPaper,
  state: CellState,
  attempted: boolean,
): string {
  const where = `${subjectShortLabel(paper.subjectId)}, ${paper.sessionId}${
    paper.timezone ? ` ${paper.timezone}` : ''
  }, ${paper.paperCode}`
  const score = state.pct !== null ? `, best ${Math.round(state.pct)} percent` : ''
  const flag = state.flagged ? ', flagged for redo' : ''
  return `${where} — ${gradeLabel(state.grade, attempted)}${score}${flag}`
}

interface Props {
  paper: ExamPaper
  state: CellState | undefined
  colors: GradeColors
  focusable: boolean
  justSaved: boolean
  onOpen: (paper: ExamPaper) => void
  onFocus: () => void
  dataCell: string
}

/**
 * One past paper, filled with the colour the student assigned to the grade it
 * earned. Untouched cells stay near-invisible outlines, so a worked-through
 * subject reads as a band of colour from across the room — and now the band
 * says how well it went, not just that it happened.
 */
export const CoverageCell = memo(function CoverageCell({
  paper,
  state = EMPTY_CELL,
  colors,
  focusable,
  justSaved,
  onOpen,
  onFocus,
  dataCell,
}: Props) {
  // attemptCount rather than a grade check: a paper sat but not yet scored is
  // still a paper you have touched, and must not render as untouched.
  const attempted = state.attemptCount > 0

  return (
    <button
      type="button"
      role="gridcell"
      data-cell={dataCell}
      tabIndex={focusable ? 0 : -1}
      aria-label={cellAriaLabel(paper, state, attempted)}
      onFocus={onFocus}
      onClick={() => onOpen(paper)}
      style={{
        ...cellFillStyle(state.grade, attempted, colors),
        ...(state.flagged ? FLAGGED_RING : {}),
      }}
      className={cn(
        'relative size-full cursor-pointer rounded-[3px]',
        'transition-[background-color,transform] duration-[--dur] ease-[--ease-out-quart]',
        'hover:z-10 hover:brightness-115 motion-safe:hover:scale-[1.18]',
        // ring-inset rather than a border so the box size never changes between
        // states — a 1px border on the empty state alone would shift the grid.
        !attempted && 'bg-cell-empty ring-1 ring-cell-empty-border ring-inset',
        justSaved && 'motion-safe:animate-[cell-fill_240ms_var(--ease-out-quart)]',
      )}
    />
  )
})
