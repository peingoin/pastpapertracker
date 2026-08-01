import { FLAGGED_OUTLINE, GRADES, normalizeGradeColors, UNSCORED_COLOR } from '@/data/ib/gradeColors'
import type { GradeColors } from '@/data/ib/types'
import { cn } from '@/lib/cn'
import { FLAG_META } from '@/components/cellVisuals'

/**
 * Always visible next to the matrix — the key is not a hover affordance.
 *
 * Grades that share a colour are collapsed into one entry ("5–4"), because the
 * default palette gives 5 and 4 the same yellow and listing it twice would
 * imply a distinction the grid does not draw.
 */
function collapse(colors: GradeColors) {
  const runs: { label: string; color: string }[] = []
  for (const g of GRADES) {
    const last = runs[runs.length - 1]
    if (last && last.color === colors[g]) {
      // GRADES runs 7 down to 1, so the run's first entry is always the higher.
      last.label = `${last.label.split('–')[0]}–${g}`
      continue
    }
    runs.push({ label: String(g), color: colors[g] })
  }
  return runs
}

export function CoverageLegend({
  colors,
  className,
}: {
  /** Omitted on surfaces spanning several subjects, where no one palette applies. */
  colors?: GradeColors
  className?: string
}) {
  const palette = colors ?? normalizeGradeColors()

  return (
    <ul className={cn('flex flex-wrap items-center gap-x-4 gap-y-1.5', className)}>
      {collapse(palette).map((run) => (
        <li key={run.label} className="flex items-center gap-1.5 text-xs text-muted">
          <span
            aria-hidden
            style={{ backgroundColor: run.color }}
            className="size-3 shrink-0 rounded-[3px]"
          />
          <span className="tnum font-mono">{run.label}</span>
        </li>
      ))}

      <li className="flex items-center gap-1.5 text-xs text-muted">
        <span
          aria-hidden
          style={{ backgroundColor: UNSCORED_COLOR }}
          className="size-3 shrink-0 rounded-[3px]"
        />
        Not scored
      </li>

      <li className="flex items-center gap-1.5 text-xs text-muted">
        <span
          aria-hidden
          className="size-3 shrink-0 rounded-[3px] bg-cell-empty ring-1 ring-cell-empty-border ring-inset"
        />
        Not started
      </li>

      <li className="flex items-center gap-1.5 text-xs text-muted">
        <span
          aria-hidden
          style={{ boxShadow: `inset 0 0 0 2px ${FLAGGED_OUTLINE}` }}
          className="size-3 shrink-0 rounded-[3px]"
        />
        <FLAG_META.icon aria-hidden className={cn('size-3 shrink-0', FLAG_META.className)} />
        Flagged
      </li>
    </ul>
  )
}
