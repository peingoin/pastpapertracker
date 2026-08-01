import { EXAM_PAPERS_BY_SUBJECT } from '@/data/ib/catalogue'
import { normalizeGradeColors } from '@/data/ib/gradeColors'
import type { GradeColors } from '@/data/ib/types'
import { cn } from '@/lib/cn'
import { cellFillStyle } from '@/components/cellVisuals'
import type { CellState } from '@/lib/stats'

/**
 * The subject's own cells at the smallest useful size. Deliberately the same
 * visual object as the matrix rows below it — one idea at two zoom levels,
 * rather than inventing a ring or a bar to say the same thing. Since the cells
 * carry grade colour, so does this: the rail is now a read on how the subject
 * is going, not merely how much of it is done.
 */
export function RailStrip({
  subjectId,
  cells,
  colors,
  className,
}: {
  subjectId: string
  cells: Map<string, CellState>
  colors?: GradeColors
  className?: string
}) {
  const papers = EXAM_PAPERS_BY_SUBJECT[subjectId] ?? []
  const palette = colors ?? normalizeGradeColors()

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
      {papers.map((p) => {
        const state = cells.get(p.id)
        return (
          <span
            key={p.id}
            style={cellFillStyle(state?.grade ?? null, (state?.attemptCount ?? 0) > 0, palette)}
            className="min-w-px flex-1 transition-colors duration-[--dur-slow]"
          />
        )
      })}
    </div>
  )
}
