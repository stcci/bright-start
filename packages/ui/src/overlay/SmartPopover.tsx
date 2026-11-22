import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'

export type PopoverDirection = 'down' | 'up' | 'right' | 'left'

export interface SmartPopoverProps {
  open: boolean
  anchorRef: RefObject<HTMLElement | null>
  /** Preferred width in px on desktop (automatically clamped to viewport width). */
  width?: number
  /** Horizontal alignment relative to anchor when opening above/below. */
  align?: 'start' | 'end'
  /** Preferred direction if space allows. */
  preferredSide?: 'bottom' | 'top' | 'right' | 'left'
  /** Gap from anchor in px. */
  offset?: number
  /** z-index utility class (defaults to z-50). */
  zIndexClass?: string
  ariaLabel?: string
  role?: 'dialog' | 'menu' | 'listbox'
  className?: string
  /** Optional dismiss handler triggered on Escape or outside pointer click. */
  onDismiss?: () => void
  children: ReactNode
}

interface PopoverPlacement {
  top?: number
  bottom?: number
  left: number
  width: number
  maxHeight: number
  direction: PopoverDirection
}

export function SmartPopover({
  open,
  anchorRef,
  width = 368,
  align = 'end',
  preferredSide = 'bottom',
  offset = 10,
  zIndexClass = 'z-50',
  ariaLabel,
  role = 'dialog',
  className = '',
  onDismiss,
  children,
}: SmartPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null)
  const [placement, setPlacement] = useState<PopoverPlacement | null>(null)

  const computePlacement = useCallback(() => {
    const anchor = anchorRef.current
    if (!anchor) return

    const rect = anchor.getBoundingClientRect()
    const vw = document.documentElement.clientWidth || window.innerWidth
    const vh = document.documentElement.clientHeight || window.innerHeight
    const edgePad = 12

    const effectiveWidth = Math.min(width, vw - edgePad * 2)
    const measuredHeight = popoverRef.current?.scrollHeight || 360

    const spaceBelow = vh - rect.bottom - offset - edgePad
    const spaceAbove = rect.top - offset - edgePad
    const spaceRight = vw - rect.right - offset - edgePad
    const spaceLeft = rect.left - offset - edgePad
    const fullVertSpace = vh - edgePad * 2

    const alignHorizontal = () => {
      if (vw < 520) {
        return Math.max(edgePad, Math.round((vw - effectiveWidth) / 2))
      }
      const rawLeft = align === 'end' ? rect.right - effectiveWidth : rect.left
      return Math.max(edgePad, Math.min(rawLeft, vw - effectiveWidth - edgePad))
    }

    const alignVerticalForSide = () => {
      const clampedHeight = Math.min(measuredHeight, fullVertSpace)
      const idealTop = rect.top - 8
      return Math.max(edgePad, Math.min(idealTop, vh - clampedHeight - edgePad))
    }

    let chosen: PopoverDirection = 'down'

    if (preferredSide === 'right' && spaceRight >= effectiveWidth) {
      chosen = 'right'
    } else if (preferredSide === 'left' && spaceLeft >= effectiveWidth) {
      chosen = 'left'
    } else if (preferredSide === 'top' && spaceAbove >= Math.min(measuredHeight, 260)) {
      chosen = 'up'
    } else if (spaceBelow >= measuredHeight) {
      chosen = 'down'
    } else if (spaceAbove >= measuredHeight) {
      chosen = 'up'
    } else {
      // Neither below nor above fits the full popover cleanly:
      // Prefer placing to the left or right of the trigger if there's enough horizontal space and meaningfully more vertical room.
      const bestVert = Math.max(spaceBelow, spaceAbove)
      const canOpenLeft = spaceLeft >= effectiveWidth
      const canOpenRight = spaceRight >= effectiveWidth

      if ((canOpenLeft || canOpenRight) && fullVertSpace > bestVert + 60) {
        if (preferredSide === 'left' || (align === 'end' && canOpenLeft)) {
          chosen = canOpenLeft ? 'left' : 'right'
        } else {
          chosen = canOpenRight ? 'right' : 'left'
        }
      } else if (spaceBelow >= Math.min(measuredHeight, 240) || spaceBelow >= spaceAbove) {
        chosen = 'down'
      } else {
        chosen = 'up'
      }
    }

    if (chosen === 'right') {
      setPlacement({
        top: alignVerticalForSide(),
        left: Math.min(rect.right + offset, vw - effectiveWidth - edgePad),
        width: effectiveWidth,
        maxHeight: fullVertSpace,
        direction: 'right',
      })
    } else if (chosen === 'left') {
      setPlacement({
        top: alignVerticalForSide(),
        left: Math.max(edgePad, rect.left - effectiveWidth - offset),
        width: effectiveWidth,
        maxHeight: fullVertSpace,
        direction: 'left',
      })
    } else if (chosen === 'up') {
      setPlacement({
        bottom: vh - rect.top + offset,
        left: alignHorizontal(),
        width: effectiveWidth,
        maxHeight: Math.max(180, spaceAbove),
        direction: 'up',
      })
    } else {
      setPlacement({
        top: rect.bottom + offset,
        left: alignHorizontal(),
        width: effectiveWidth,
        maxHeight: Math.max(180, spaceBelow),
        direction: 'down',
      })
    }
  }, [anchorRef, width, align, preferredSide, offset])

  useLayoutEffect(() => {
    if (!open) return
    computePlacement()
    const rafId = window.requestAnimationFrame(computePlacement)
    return () => window.cancelAnimationFrame(rafId)
  }, [open, computePlacement])

  useEffect(() => {
    if (!open) return

    const onUpdate = (e: Event) => {
      if (e.type === 'scroll' && popoverRef.current?.contains(e.target as Node)) {
        return
      }
      computePlacement()
    }

    const onPointerDown = (e: MouseEvent) => {
      if (!onDismiss) return
      const target = e.target as Node
      if (anchorRef.current?.contains(target) || popoverRef.current?.contains(target)) {
        return
      }
      onDismiss()
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onDismiss) {
        onDismiss()
      }
    }

    window.addEventListener('resize', onUpdate, { passive: true })
    window.addEventListener('scroll', onUpdate, { capture: true, passive: true })
    if (onDismiss) {
      document.addEventListener('mousedown', onPointerDown)
      window.addEventListener('keydown', onKeyDown)
    }

    return () => {
      window.removeEventListener('resize', onUpdate)
      window.removeEventListener('scroll', onUpdate, { capture: true })
      if (onDismiss) {
        document.removeEventListener('mousedown', onPointerDown)
        window.removeEventListener('keydown', onKeyDown)
      }
    }
  }, [open, anchorRef, onDismiss, computePlacement])

  if (!open) return null

  const animClass =
    placement?.direction === 'up'
      ? 'bs-popover-up'
      : placement?.direction === 'right'
        ? 'bs-popover-right'
        : placement?.direction === 'left'
          ? 'bs-popover-left'
          : 'bs-popover-down'

  return createPortal(
    <div
      ref={popoverRef}
      role={role}
      aria-modal={role === 'dialog' ? true : undefined}
      aria-label={ariaLabel}
      style={
        placement
          ? {
              position: 'fixed',
              top: placement.top !== undefined ? `${placement.top}px` : undefined,
              bottom: placement.bottom !== undefined ? `${placement.bottom}px` : undefined,
              left: `${placement.left}px`,
              width: `${placement.width}px`,
              maxHeight: `${placement.maxHeight}px`,
            }
          : {
              position: 'fixed',
              top: '-9999px',
              left: '-9999px',
              width: `${width}px`,
              visibility: 'hidden',
            }
      }
      className={`${zIndexClass} ${animClass} bs-sidebar-scroll overflow-y-auto ${className}`}
    >
      {children}
    </div>,
    document.body,
  )
}
