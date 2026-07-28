import { CheckCircle2, Info, TriangleAlert, X } from 'lucide-react'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/cn'

type ToastTone = 'success' | 'info' | 'warning'

interface Toast {
  id: string
  tone: ToastTone
  title: string
  detail?: string
}

interface ToastApi {
  push: (toast: Omit<Toast, 'id'>) => void
}

const ToastContext = createContext<ToastApi | null>(null)

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>')
  return ctx
}

const icons: Record<ToastTone, typeof Info> = {
  success: CheckCircle2,
  info: Info,
  warning: TriangleAlert,
}

const tones: Record<ToastTone, string> = {
  success: 'text-success',
  info: 'text-primary',
  warning: 'text-accent',
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>())

  const dismiss = useCallback((id: string) => {
    setToasts((list) => list.filter((t) => t.id !== id))
    const timer = timers.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.current.delete(id)
    }
  }, [])

  const push = useCallback(
    (toast: Omit<Toast, 'id'>) => {
      const id = crypto.randomUUID()
      setToasts((list) => [...list.slice(-2), { ...toast, id }])
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), 4000),
      )
    },
    [dismiss],
  )

  useEffect(() => {
    const map = timers.current
    return () => {
      for (const t of map.values()) clearTimeout(t)
      map.clear()
    }
  }, [])

  const api = useMemo(() => ({ push }), [push])

  return (
    <ToastContext.Provider value={api}>
      {children}
      {createPortal(
        <div
          aria-live="polite"
          aria-atomic="false"
          className="pointer-events-none fixed inset-x-0 bottom-0 flex flex-col items-center gap-2 p-4 sm:items-end"
          style={{ zIndex: 'var(--z-toast)' }}
        >
          {toasts.map((t) => {
            const Icon = icons[t.tone]
            return (
              <div
                key={t.id}
                className={cn(
                  'pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-lg border border-border',
                  'bg-surface-2 px-3.5 py-3 shadow-lg',
                  'motion-safe:animate-[slide-in-bottom_240ms_var(--ease-out-expo)]',
                )}
              >
                <Icon aria-hidden className={cn('mt-0.5 size-4 shrink-0', tones[t.tone])} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ink">{t.title}</p>
                  {t.detail && <p className="mt-0.5 text-xs text-muted">{t.detail}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  aria-label="Dismiss notification"
                  className="-mr-1 cursor-pointer rounded p-1 text-faint transition-colors hover:text-ink"
                >
                  <X aria-hidden className="size-3.5" />
                </button>
              </div>
            )
          })}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  )
}
