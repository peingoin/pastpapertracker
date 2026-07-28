import { Loader2 } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  iconLeft?: ReactNode
  iconRight?: ReactNode
}

const variants: Record<Variant, string> = {
  primary:
    'bg-primary text-on-primary hover:bg-primary-hover active:brightness-95 disabled:bg-primary/45',
  secondary:
    'bg-surface-2 text-ink border border-border hover:bg-surface-hover hover:border-border-strong active:brightness-95',
  ghost: 'text-muted hover:text-ink hover:bg-surface-2 active:bg-surface-hover',
  danger: 'bg-danger text-on-danger hover:brightness-110 active:brightness-95',
}

const sizes: Record<Size, string> = {
  // 44px min touch target on the two sizes used for real actions
  sm: 'h-8 px-2.5 text-xs gap-1.5 rounded-md',
  md: 'h-11 px-4 text-sm gap-2 rounded-md',
  lg: 'h-12 px-5 text-base gap-2 rounded-lg',
}

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  iconLeft,
  iconRight,
  disabled,
  className,
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading
  return (
    <button
      {...rest}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        'relative inline-flex cursor-pointer items-center justify-center font-medium whitespace-nowrap',
        'transition-[background-color,border-color,color,opacity,filter] duration-[--dur] ease-[--ease-out-quart]',
        'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-45',
        variants[variant],
        sizes[size],
        className,
      )}
    >
      {loading ? (
        <Loader2 aria-hidden className="size-4 shrink-0 animate-spin" />
      ) : (
        iconLeft
      )}
      {children}
      {!loading && iconRight}
    </button>
  )
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  variant?: Variant
  size?: Size
  children: ReactNode
}

/** Icon-only control. `label` is required — it becomes the accessible name. */
export function IconButton({
  label,
  variant = 'ghost',
  size = 'md',
  className,
  children,
  ...rest
}: IconButtonProps) {
  return (
    <button
      {...rest}
      aria-label={label}
      title={label}
      className={cn(
        'inline-grid cursor-pointer place-items-center rounded-md',
        'transition-[background-color,color] duration-[--dur] ease-[--ease-out-quart]',
        'disabled:pointer-events-none disabled:opacity-45',
        variants[variant],
        size === 'sm' ? 'size-8' : size === 'lg' ? 'size-12' : 'size-11',
        className,
      )}
    >
      {children}
    </button>
  )
}
