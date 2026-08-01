import { DEFAULT_GRADE_COLORS, GRADES } from '@/data/ib/gradeColors'
import type { Grade, GradeColors } from '@/data/ib/types'
import { cn } from '@/lib/cn'

/**
 * Seven swatches, 7 down to 1. Native `<input type="color">` rather than a
 * bespoke picker: it is keyboard accessible, it is the control people already
 * know, and it costs nothing to ship.
 *
 * The grade number sits under each swatch as text, so the row is still
 * readable when two grades share a colour — which the defaults do deliberately.
 */
export function GradePalette({
  colors,
  onChange,
  disabled = false,
  size = 'md',
  idPrefix,
}: {
  colors: GradeColors
  onChange: (grade: Grade, hex: string) => void
  disabled?: boolean
  size?: 'sm' | 'md'
  /** Distinguishes the labels when several palettes share a page. */
  idPrefix: string
}) {
  const swatch = size === 'sm' ? 'size-7' : 'size-9'

  return (
    <div className="flex flex-wrap gap-2">
      {GRADES.map((g) => (
        <div key={g} className="flex flex-col items-center gap-1">
          <input
            id={`${idPrefix}-grade-${g}`}
            type="color"
            value={colors[g]}
            disabled={disabled}
            onChange={(e) => onChange(g, e.target.value)}
            aria-label={`Colour for grade ${g}`}
            // A colour input renders its own swatch with a default border and
            // padding that vary by browser; stripping both is what makes these
            // read as the same object as the cells they control.
            className={cn(
              swatch,
              'cursor-pointer rounded-md border border-border bg-transparent p-0.5',
              'hover:border-border-strong disabled:cursor-not-allowed disabled:opacity-50',
              '[&::-webkit-color-swatch]:rounded [&::-webkit-color-swatch]:border-none',
              '[&::-webkit-color-swatch-wrapper]:p-0 [&::-moz-color-swatch]:rounded',
              '[&::-moz-color-swatch]:border-none',
            )}
          />
          <label
            htmlFor={`${idPrefix}-grade-${g}`}
            className="tnum cursor-pointer font-mono text-2xs text-muted"
          >
            {g}
          </label>
        </div>
      ))}
    </div>
  )
}

export function isDefaultPalette(colors: GradeColors): boolean {
  return GRADES.every((g) => colors[g] === DEFAULT_GRADE_COLORS[g])
}
