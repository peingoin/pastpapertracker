import { cn } from '@/lib/cn'

/** Skeletons, not spinners, for anything that occupies layout. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        'rounded-md bg-surface-2',
        'motion-safe:animate-[shimmer_1.6s_linear_infinite]',
        'motion-safe:bg-[linear-gradient(100deg,transparent_35%,var(--surface-hover)_50%,transparent_65%)]',
        'motion-safe:bg-[length:180%_100%]',
        className,
      )}
    />
  )
}

export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={cn('h-3.5', i === lines - 1 ? 'w-2/3' : 'w-full')} />
      ))}
    </div>
  )
}
