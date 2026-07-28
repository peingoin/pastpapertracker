import { AlertCircle } from 'lucide-react'
import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { cn } from '@/lib/cn'

interface FieldShellProps {
  label: string
  hint?: string
  error?: string | null
  required?: boolean
  children: (ids: { id: string; describedBy: string | undefined }) => ReactNode
}

/**
 * Visible label, persistent helper text, error below the field it belongs to.
 * Errors announce via role="alert" rather than only appearing visually.
 */
export function Field({ label, hint, error, required, children }: FieldShellProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ')

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
        {required && (
          <span className="ml-1 text-danger" aria-hidden>
            *
          </span>
        )}
        {required && <span className="sr-only"> (required)</span>}
      </label>

      {children({ id, describedBy: describedBy || undefined })}

      {hint && !error && (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="flex items-center gap-1.5 text-xs text-danger">
          <AlertCircle aria-hidden className="size-3.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  )
}

const controlBase =
  'w-full rounded-md border bg-surface px-3 text-ink placeholder:text-faint ' +
  'transition-[border-color,box-shadow,background-color] duration-[--dur] ease-[--ease-out-quart] ' +
  'hover:border-border-strong ' +
  'disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-surface-2 ' +
  'read-only:bg-surface-2 read-only:text-muted'

export function TextInput({
  invalid,
  className,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return (
    <input
      {...rest}
      aria-invalid={invalid || undefined}
      className={cn(
        controlBase,
        'h-11 text-base',
        invalid ? 'border-danger' : 'border-border',
        className,
      )}
    />
  )
}

export function TextArea({
  invalid,
  className,
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return (
    <textarea
      {...rest}
      aria-invalid={invalid || undefined}
      className={cn(
        controlBase,
        'min-h-24 resize-y py-2.5 text-base leading-relaxed',
        invalid ? 'border-danger' : 'border-border',
        className,
      )}
    />
  )
}

export function Select({
  invalid,
  className,
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <select
      {...rest}
      aria-invalid={invalid || undefined}
      className={cn(
        controlBase,
        'h-11 cursor-pointer appearance-none pr-9 text-base',
        "bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22currentColor%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22><polyline points=%226 9 12 15 18 9%22/></svg>')] bg-[length:16px] bg-[position:right_0.65rem_center] bg-no-repeat",
        invalid ? 'border-danger' : 'border-border',
        className,
      )}
    >
      {children}
    </select>
  )
}
