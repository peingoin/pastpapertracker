import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

type Tone = 'neutral' | 'primary' | 'success' | 'accent' | 'danger'

const tones: Record<Tone, string> = {
  neutral: 'bg-surface-2 text-muted border-border',
  primary: 'bg-primary-quiet text-primary border-primary/30',
  success: 'bg-success-quiet text-success border-success/30',
  accent: 'bg-accent-quiet text-accent border-accent/35',
  danger: 'bg-danger-quiet text-danger border-danger/30',
}

/**
 * Status is never carried by colour alone — every badge takes an icon and a
 * text label together.
 */
export function Badge({
  tone = 'neutral',
  icon,
  children,
  className,
}: {
  tone?: Tone
  icon?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 text-xs font-medium',
        tones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  )
}
