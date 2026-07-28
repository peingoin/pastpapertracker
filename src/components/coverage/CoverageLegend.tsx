import type { CellStatus } from '@/data/ib/types'
import { cn } from '@/lib/cn'
import { FLAG_META, STATUS_META } from '@/components/status'

const SWATCH: Record<CellStatus, string> = {
  'not-started': 'bg-cell-empty ring-1 ring-cell-empty-border ring-inset',
  attempted: 'bg-cell-attempted',
  marked: 'bg-cell-marked',
  reviewed: 'bg-cell-reviewed',
}

const ORDER: CellStatus[] = ['not-started', 'attempted', 'marked', 'reviewed']

/** Always visible next to the matrix — the key is not a hover affordance. */
export function CoverageLegend({ className }: { className?: string }) {
  return (
    <ul className={cn('flex flex-wrap items-center gap-x-4 gap-y-1.5', className)}>
      {ORDER.map((status) => {
        const meta = STATUS_META[status]
        const Icon = meta.icon
        return (
          <li key={status} className="flex items-center gap-1.5 text-xs text-muted">
            <span aria-hidden className={cn('size-3 shrink-0 rounded-[3px]', SWATCH[status])} />
            <Icon aria-hidden className={cn('size-3 shrink-0', meta.className)} />
            {meta.short}
          </li>
        )
      })}
      <li className="flex items-center gap-1.5 text-xs text-muted">
        <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-cell-flagged" />
        <FLAG_META.icon aria-hidden className={cn('size-3 shrink-0', FLAG_META.className)} />
        Flagged
      </li>
    </ul>
  )
}
