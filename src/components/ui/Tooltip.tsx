import {
  cloneElement,
  useCallback,
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'

interface TooltipProps {
  content: ReactNode
  children: ReactElement<{
    onMouseEnter?: () => void
    onMouseLeave?: () => void
    onFocus?: () => void
    onBlur?: () => void
    'aria-describedby'?: string
    ref?: React.Ref<HTMLElement>
  }>
}

/**
 * Portalled and fixed-positioned so it is never clipped by the matrix's scroll
 * container. Opens on focus as well as hover — tooltip content that only exists
 * on hover is unreachable by keyboard and touch.
 */
export function Tooltip({ content, children }: TooltipProps) {
  const id = useId()
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const ref = useRef<HTMLElement>(null)

  const show = useCallback(() => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    setPos({ x: rect.left + rect.width / 2, y: rect.top })
  }, [])

  const hide = useCallback(() => setPos(null), [])

  const trigger = cloneElement(children, {
    ref,
    onMouseEnter: show,
    onMouseLeave: hide,
    onFocus: show,
    onBlur: hide,
    'aria-describedby': pos ? id : undefined,
  })

  return (
    <>
      {trigger}
      {pos &&
        createPortal(
          <div
            role="tooltip"
            id={id}
            className="pointer-events-none fixed max-w-64 -translate-x-1/2 -translate-y-full rounded-md border border-border bg-surface-2 px-2.5 py-1.5 text-xs text-ink shadow-md"
            style={{ zIndex: 'var(--z-tooltip)', left: pos.x, top: pos.y - 8 }}
          >
            {content}
          </div>,
          document.body,
        )}
    </>
  )
}
