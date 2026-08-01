import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/cn'
import { SESSIONS } from '@/data/ib/sessions'
import { normalizeGradeColors } from '@/data/ib/gradeColors'
import type { ExamPaper, ExamSession, GradeColors } from '@/data/ib/types'
import type { CellState, SubjectStats } from '@/lib/stats'
import { CoverageCell } from './CoverageCell'
import { RailStrip } from './RailStrip'
import { buildBlocks, buildColumns, slotAt, type MatrixColumn } from './model'

interface Props {
  subjectIds: string[]
  cells: Map<string, CellState>
  stats: SubjectStats[]
  /** subjectId -> palette. Missing entries fall back to the defaults. */
  gradeColors: Map<string, GradeColors>
  onOpenPaper: (paper: ExamPaper) => void
  /** Exam paper id that was just saved — plays the fill sweep once. */
  justSavedId?: string | null
  sessions?: ExamSession[]
  /** Compact variant for the overview page. */
  dense?: boolean
}

interface FlatRow {
  kind: 'paper'
  subjectId: string
  paperCode: string
  paperName: string
}

export function CoverageMatrix({
  subjectIds,
  cells,
  stats,
  gradeColors,
  onOpenPaper,
  justSavedId,
  sessions = SESSIONS,
  dense = false,
}: Props) {
  const columns = useMemo(() => buildColumns(sessions), [sessions])
  const blocks = useMemo(() => buildBlocks(subjectIds), [subjectIds])
  const statsById = useMemo(() => new Map(stats.map((s) => [s.subjectId, s])), [stats])

  const flatRows = useMemo<FlatRow[]>(
    () =>
      blocks.flatMap((b) =>
        b.rows.map((r) => ({
          kind: 'paper' as const,
          subjectId: b.subjectId,
          paperCode: r.paperCode,
          paperName: r.paperName,
        })),
      ),
    [blocks],
  )

  const [active, setActive] = useState({ row: 0, col: 0 })
  const gridRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const [cellPx, setCellPx] = useState(dense ? 14 : 18)

  /**
   * The cell is the unit the whole grid is built from, so its size decides
   * whether the matrix fills its column or strands dead space beside it. It is
   * measured rather than fixed: divide the space left after the sticky label
   * and the inter-cell margins by the column count, then clamp. The floor keeps
   * it legible (and scrollable) on a phone; the ceiling stops a 32-column grid
   * of squares from growing so tall on an ultrawide monitor that the page
   * becomes a staircase.
   */
  useLayoutEffect(() => {
    const scroller = scrollRef.current
    if (!scroller) return

    const cols = columns.length
    const yearStarts = columns.filter((c) => c.isYearStart).length
    // Must mirror the spacing classes below, or the estimate drifts.
    const perCellMargin = dense ? 2 : 4
    const yearStartExtra = dense ? 5 : 6
    const min = dense ? 14 : 16
    const max = dense ? 26 : 34

    const measure = () => {
      const label = gridRef.current?.querySelector<HTMLElement>('[data-matrix-label]')
      const free =
        scroller.clientWidth -
        (label?.offsetWidth ?? 144) -
        cols * perCellMargin -
        yearStarts * yearStartExtra -
        1 // a hair of slack, so a rounding error cannot summon a scrollbar
      const next = Math.max(min, Math.min(max, Math.floor(free / cols)))
      setCellPx((prev) => (prev === next ? prev : next))
    }

    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(scroller)
    return () => ro.disconnect()
  }, [columns, dense])

  // Open on the most recent sessions. Landing on 2016 means landing on empty
  // cells — the papers you are actually working through are at the right edge.
  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollLeft = el.scrollWidth
  }, [columns.length, subjectIds.length])

  const focusCell = useCallback((row: number, col: number) => {
    const el = gridRef.current?.querySelector<HTMLElement>(`[data-cell="${row}-${col}"]`)
    if (el) {
      el.focus()
      return true
    }
    return false
  }, [])

  /**
   * Arrow keys walk the grid, skipping columns where no paper exists (a
   * subject's Paper 3 stops existing after N24, for instance). Position is read
   * from the focused element rather than React state — state has not flushed
   * yet when keys arrive in quick succession, which silently drops movements.
   */
  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const current = (document.activeElement as HTMLElement | null)?.dataset.cell
      if (!current) return
      const [row, col] = current.split('-').map(Number)

      const step = (dRow: number, dCol: number) => {
        e.preventDefault()
        let r = row
        let c = col
        // Keep stepping past gaps until a real cell is found or we run out.
        for (;;) {
          r += dRow
          c += dCol
          if (r < 0 || r >= flatRows.length || c < 0 || c >= columns.length) return
          if (focusCell(r, c)) return
        }
      }

      const toRowEdge = (from: 'start' | 'end') => {
        e.preventDefault()
        const range =
          from === 'start'
            ? [...columns.keys()]
            : [...columns.keys()].reverse()
        for (const c of range) if (focusCell(row, c)) return
      }

      switch (e.key) {
        case 'ArrowRight':
          return step(0, 1)
        case 'ArrowLeft':
          return step(0, -1)
        case 'ArrowDown':
          return step(1, 0)
        case 'ArrowUp':
          return step(-1, 0)
        case 'Home':
          return toRowEdge('start')
        case 'End':
          return toRowEdge('end')
      }
    },
    [columns, flatRows.length, focusCell],
  )

  const cellSize = 'size-[var(--cell)]'
  const labelWidth = dense ? 'w-36' : 'w-36 sm:w-44'

  let rowIndex = -1

  return (
    // The card fills its column and the cells scale to match, so the grid ends
    // where the panel ends. Hugging the grid instead (w-fit) left a growing
    // band of empty page beside it as the viewport widened.
    // max-w-full matters as much as w-full: the inner grid is min-w-max, and
    // without a cap that intrinsic width propagates up through the grid item
    // and scrolls the whole page on a phone.
    <div className="w-full max-w-full overflow-hidden rounded-lg border border-border bg-surface">
      <div ref={scrollRef} className="no-scrollbar overflow-x-auto overscroll-x-contain">
        <div
          ref={gridRef}
          role="grid"
          aria-label="Past paper coverage by subject and exam session"
          aria-rowcount={flatRows.length}
          aria-colcount={columns.length}
          onKeyDown={onKeyDown}
          // mx-auto only bites once the cells hit their ceiling and slack is
          // left over: the grid then sits centred in the panel rather than
          // pinned left with all the empty space on one side.
          className="mx-auto min-w-max"
          style={{ '--cell': `${cellPx}px` } as React.CSSProperties}
        >
          <SessionHeader columns={columns} labelWidth={labelWidth} cellSize={cellSize} dense={dense} />

          {blocks.map((block) => {
            const s = statsById.get(block.subjectId)
            const colors = gradeColors.get(block.subjectId) ?? normalizeGradeColors()
            return (
              <div key={block.subjectId} className="border-t border-border first:border-t-0">
                {/* Subject band: the rail. Same object as the rows beneath it. */}
                <div role="row" className="flex items-center bg-surface-2/60">
                  <div
                    className={cn(
                      'sticky left-0 z-10 shrink-0 bg-surface-2 px-3 py-2',
                      labelWidth,
                    )}
                  >
                    <Link
                      to={`/subjects/${block.subjectId}`}
                      className="group flex items-center gap-1 text-xs font-semibold text-ink hover:text-primary"
                    >
                      <span className="truncate">{block.label}</span>
                      <ChevronRight
                        aria-hidden
                        className="size-3 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                      />
                    </Link>
                    {s && (
                      <div className="mt-1.5 flex items-center gap-2">
                        <RailStrip subjectId={block.subjectId} cells={cells} colors={colors} />
                        <span className="tnum font-mono text-2xs whitespace-nowrap text-muted">
                          {s.startedPapers}/{s.totalPapers}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex-1" />
                </div>

                {block.rows.map((row) => {
                  rowIndex += 1
                  const thisRow = rowIndex
                  return (
                    <div key={row.paperCode} role="row" className="flex items-center">
                      <div
                        role="rowheader"
                        className={cn(
                          'sticky left-0 z-10 shrink-0 border-r border-border bg-surface px-3 py-0.5',
                          labelWidth,
                        )}
                      >
                        <span className="font-mono text-2xs text-muted">{row.paperCode}</span>
                      </div>

                      <div className="flex items-center py-0.5">
                        {columns.map((col, colIndex) => {
                          const slot = slotAt(block.subjectId, row.paperCode, col)
                          const key = `${row.paperCode}-${col.key}`
                          // Must match the header's spacing exactly or columns drift.
                          const spacing = cn(
                            dense ? 'mx-px' : 'mx-0.5',
                            col.isYearStart && (dense ? 'ml-1.5' : 'ml-2'),
                          )

                          if (slot.kind !== 'paper') {
                            return (
                              <div
                                key={key}
                                aria-hidden
                                className={cn('shrink-0', cellSize, spacing)}
                              />
                            )
                          }

                          return (
                            <div key={key} className={cn('shrink-0', cellSize, spacing)}>
                              <CoverageCell
                                paper={slot.paper}
                                state={cells.get(slot.paper.id)}
                                colors={colors}
                                focusable={active.row === thisRow && active.col === colIndex}
                                justSaved={justSavedId === slot.paper.id}
                                onOpen={onOpenPaper}
                                onFocus={() => setActive({ row: thisRow, col: colIndex })}
                                dataCell={`${thisRow}-${colIndex}`}
                              />
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function SessionHeader({
  columns,
  labelWidth,
  cellSize,
  dense,
}: {
  columns: MatrixColumn[]
  labelWidth: string
  cellSize: string
  dense: boolean
}) {
  return (
    <div role="row" className="flex items-end border-b border-border bg-surface pb-1.5">
      <div
        data-matrix-label
        className={cn('sticky left-0 z-10 shrink-0 bg-surface px-3 pt-2', labelWidth)}
      >
        <span className="text-2xs font-medium text-faint">Year</span>
      </div>
      <div className="flex items-end pt-2">
        {columns.map((col) => (
          <div
            key={col.key}
            role="columnheader"
            className={cn(
              'relative shrink-0 text-center',
              cellSize,
              dense ? 'mx-px' : 'mx-0.5',
              col.isYearStart && !dense && 'ml-2',
              col.isYearStart && dense && 'ml-1.5',
            )}
          >
            {col.isYearStart && (
              <span className="absolute bottom-0 left-0 font-mono text-2xs whitespace-nowrap text-muted">
                &rsquo;{String(col.session.year).slice(2)}
              </span>
            )}
            <span className="sr-only">
              {col.session.label}
              {col.timezone ? ` ${col.timezone}` : ''}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
