import type { Grade, GradeBoundary } from './types'

/**
 * ESTIMATES, not published figures. Real IB grade boundaries move every
 * session and are only released with results. These are typical recent values
 * for each subject; the UI always renders derived grades with an "est." marker
 * and Settings lets you override any row.
 */
export const DEFAULT_BOUNDARIES: Record<string, GradeBoundary[]> = {
  'physics-sl': [
    { grade: 7, lowerPct: 67 },
    { grade: 6, lowerPct: 56 },
    { grade: 5, lowerPct: 43 },
    { grade: 4, lowerPct: 33 },
    { grade: 3, lowerPct: 22 },
    { grade: 2, lowerPct: 13 },
    { grade: 1, lowerPct: 0 },
  ],
  'biology-hl': [
    { grade: 7, lowerPct: 70 },
    { grade: 6, lowerPct: 60 },
    { grade: 5, lowerPct: 48 },
    { grade: 4, lowerPct: 37 },
    { grade: 3, lowerPct: 26 },
    { grade: 2, lowerPct: 15 },
    { grade: 1, lowerPct: 0 },
  ],
  'business-hl': [
    { grade: 7, lowerPct: 75 },
    { grade: 6, lowerPct: 65 },
    { grade: 5, lowerPct: 54 },
    { grade: 4, lowerPct: 43 },
    { grade: 3, lowerPct: 31 },
    { grade: 2, lowerPct: 18 },
    { grade: 1, lowerPct: 0 },
  ],
  'chemistry-hl': [
    { grade: 7, lowerPct: 70 },
    { grade: 6, lowerPct: 60 },
    { grade: 5, lowerPct: 48 },
    { grade: 4, lowerPct: 37 },
    { grade: 3, lowerPct: 25 },
    { grade: 2, lowerPct: 14 },
    { grade: 1, lowerPct: 0 },
  ],
  'math-aa-sl': [
    { grade: 7, lowerPct: 75 },
    { grade: 6, lowerPct: 63 },
    { grade: 5, lowerPct: 50 },
    { grade: 4, lowerPct: 37 },
    { grade: 3, lowerPct: 24 },
    { grade: 2, lowerPct: 13 },
    { grade: 1, lowerPct: 0 },
  ],
  'economics-hl': [
    { grade: 7, lowerPct: 73 },
    { grade: 6, lowerPct: 63 },
    { grade: 5, lowerPct: 52 },
    { grade: 4, lowerPct: 41 },
    { grade: 3, lowerPct: 30 },
    { grade: 2, lowerPct: 17 },
    { grade: 1, lowerPct: 0 },
  ],
  'english-lit-hl': [
    { grade: 7, lowerPct: 73 },
    { grade: 6, lowerPct: 65 },
    { grade: 5, lowerPct: 56 },
    { grade: 4, lowerPct: 47 },
    { grade: 3, lowerPct: 36 },
    { grade: 2, lowerPct: 22 },
    { grade: 1, lowerPct: 0 },
  ],
  'french-b-sl': [
    { grade: 7, lowerPct: 76 },
    { grade: 6, lowerPct: 66 },
    { grade: 5, lowerPct: 55 },
    { grade: 4, lowerPct: 42 },
    { grade: 3, lowerPct: 29 },
    { grade: 2, lowerPct: 16 },
    { grade: 1, lowerPct: 0 },
  ],
}

/** Percent -> grade, using the subject's boundary table (highest match wins). */
export function gradeFromPercent(pct: number, boundaries: GradeBoundary[]): Grade {
  const sorted = [...boundaries].sort((a, b) => b.lowerPct - a.lowerPct)
  for (const b of sorted) if (pct >= b.lowerPct) return b.grade
  return 1
}
