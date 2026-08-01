import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export function Page({
  title,
  lede,
  actions,
  children,
  wide = false,
}: {
  title: string
  lede?: ReactNode
  actions?: ReactNode
  children: ReactNode
  wide?: boolean
}) {
  return (
    <div
      className={cn(
        'mx-auto px-4 py-6 sm:px-6 lg:px-8 lg:py-10',
        wide ? 'max-w-[100rem]' : 'max-w-5xl',
      )}
    >
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold text-ink">{title}</h1>
          {lede && <div className="mt-2 max-w-prose text-sm text-muted">{lede}</div>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </header>
      {children}
    </div>
  )
}

export function Section({
  title,
  action,
  children,
  className,
}: {
  title: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    // The heading has to outrank the rows beneath it. At text-sm it was 13px
    // against 15px list items — smaller than its own content, so no section
    // read as a section and the page scanned as one undifferentiated block.
    <section className={cn('flex flex-col gap-4', className)}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-md font-semibold text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}
