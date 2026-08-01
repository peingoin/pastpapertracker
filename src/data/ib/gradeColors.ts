import type { Grade, GradeColors } from './types'

/** 7 down to 1 — the order every picker and legend in the app reads in. */
export const GRADES: Grade[] = [7, 6, 5, 4, 3, 2, 1]

/**
 * Hex rather than OKLCH tokens, because these are the one colour in the app the
 * student owns: they come back out of `<input type="color">`, which speaks hex
 * and nothing else. Everything chrome-coloured stays on the token system.
 *
 * Grades 5 and 4 share a yellow, and 3 through 1 share a red. That is the
 * requested default and it is a deliberate coarseness — the grid is meant to
 * answer "am I where I want to be" at a glance, not to encode seven distinct
 * values. Any grade can be given its own colour in Settings.
 */
export const DEFAULT_GRADE_COLORS: GradeColors = {
  7: '#15803d',
  6: '#4ade80',
  5: '#eab308',
  4: '#eab308',
  3: '#dc2626',
  2: '#dc2626',
  1: '#dc2626',
}

/**
 * Logged but not yet scored. Deliberately a neutral outside the red-to-green
 * range so it never reads as a grade — it is the absence of one.
 */
export const UNSCORED_COLOR = '#6b7280'

/** Flag outline. Dark enough to sit legibly on top of any grade fill. */
export const FLAGGED_OUTLINE = '#7f1d1d'

export function isGrade(n: number): n is Grade {
  return Number.isInteger(n) && n >= 1 && n <= 7
}

/** Fills gaps from the defaults so a partial record can never render a hole. */
export function normalizeGradeColors(partial?: Partial<GradeColors> | null): GradeColors {
  if (!partial) return { ...DEFAULT_GRADE_COLORS }
  return GRADES.reduce<GradeColors>(
    (acc, g) => {
      acc[g] = partial[g] ?? DEFAULT_GRADE_COLORS[g]
      return acc
    },
    { ...DEFAULT_GRADE_COLORS },
  )
}
