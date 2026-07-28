import { EXAM_PAPERS_BY_SUBJECT } from '@/data/ib/catalogue'
import { cn } from '@/lib/cn'
import type { CellState } from '@/lib/stats'

const TICK: Record<CellState['status'], string> = {
  'not-started': 'bg-rail-empty',
  attempted: 'bg-cell-attempted',
  marked: 'bg-cell-marked',
  reviewed: 'bg-cell-reviewed',
}

/**
 * The subject's own cells at the smallest useful size. Deliberately the same
 * visual object as the matrix rows below it — one idea at two zoom levels,
 * rather than inventing a ring or a bar to say the same thing.
 */
export function RailStrip({
  subjectId,
  cells,
  className,
}: {
  subjectId: string
  cells: Map<string, CellState>
  className?: string
}) {
  const papers = EXAM_PAPERS_BY_SUBJECT[subjectId] ?? []

  return (
    // No gaps between ticks: at ~90 papers per subject each tick is barely a
    // pixel, and gaps turn the bar into visual noise instead of a filling bar.
    <div
      aria-hidden
      className={cn(
        'flex h-2 w-full items-stretch overflow-hidden rounded-sm bg-rail-empty',
        className,
      )}
    >
      {papers.map((p) => (
        <span
          key={p.id}
          className={cn(
            'min-w-px flex-1 transition-colors duration-[--dur-slow]',
            TICK[cells.get(p.id)?.status ?? 'not-started'],
          )}
        />
      ))}
    </div>
  )
}
