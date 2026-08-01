import { Circle, CircleDashed, Flag } from 'lucide-react'
import type { CSSProperties } from 'react'
import { FLAGGED_OUTLINE, UNSCORED_COLOR } from '@/data/ib/gradeColors'
import type { Grade, GradeColors } from '@/data/ib/types'

/**
 * How a cell is filled. The colour is the student's own choice per subject, so
 * this returns a style object rather than a class — Tailwind cannot know a
 * palette that lives in the database.
 *
 * Colour is not the only signal: every cell carries its grade in the aria-label
 * and in the tooltip, and the two states that are not a grade (untouched,
 * unscored) are distinguished by fill weight as well as hue.
 */
export function cellFillStyle(
  grade: Grade | null,
  attempted: boolean,
  colors: GradeColors,
): CSSProperties {
  if (!attempted) return {}
  return { backgroundColor: grade === null ? UNSCORED_COLOR : colors[grade] }
}

/** Dark red ring, drawn inset so a flagged cell stays exactly the same size. */
export const FLAGGED_RING: CSSProperties = {
  boxShadow: `inset 0 0 0 2px ${FLAGGED_OUTLINE}`,
}

export function gradeLabel(grade: Grade | null, attempted: boolean): string {
  if (!attempted) return 'Not started'
  return grade === null ? 'Attempted, not scored' : `Grade ${grade} est.`
}

export const UNSCORED_META = {
  label: 'Attempted, not scored',
  short: 'Not scored',
  icon: CircleDashed,
}

export const NOT_STARTED_META = {
  label: 'Not started',
  short: 'Not started',
  icon: Circle,
}

export const FLAG_META = {
  label: 'Flagged for redo',
  icon: Flag,
  className: 'text-danger',
}
