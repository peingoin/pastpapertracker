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
    <div className={cn('mx-auto px-4 py-6 sm:px-6 lg:py-8', wide ? 'max-w-[100rem]' : 'max-w-5xl')}>
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold text-ink">{title}</h1>
          {lede && <div className="mt-1.5 max-w-prose text-sm text-muted">{lede}</div>}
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
    <section className={cn('flex flex-col gap-3', className)}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}
