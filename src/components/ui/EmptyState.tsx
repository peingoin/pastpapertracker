import type { ReactNode } from 'react'

/**
 * Empty states teach the interface rather than announcing absence. Every one
 * of these carries a next action.
 */
export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: ReactNode
  title: string
  body: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border px-6 py-10 text-center">
      <div className="text-faint" aria-hidden>
        {icon}
      </div>
      <div className="max-w-sm">
        <p className="text-sm font-medium text-ink">{title}</p>
        <p className="mt-1 text-sm text-muted">{body}</p>
      </div>
      {action}
    </div>
  )
}
