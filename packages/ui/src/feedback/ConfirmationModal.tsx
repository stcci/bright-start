import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Loader2, X, type LucideIcon } from 'lucide-react'
import styles from './ConfirmationModal.module.css'

export type ConfirmationModalVariant = 'save' | 'discard' | 'danger' | 'custom'
export type ConfirmationModalActionVariant = 'primary' | 'secondary' | 'danger'
export type ConfirmationModalActionLayout = 'confirm-right' | 'confirm-left'

export interface ConfirmationModalButtonConfig {
  label: string
  onClick?: () => void | Promise<void>
  variant?: ConfirmationModalActionVariant
  isLoading?: boolean
  disabled?: boolean
}

export interface ConfirmationModalProps {
  /** Controls visibility of the confirmation dialog. */
  open: boolean
  /** When true, renders inline without a portal or backdrop (for previews). */
  isStatic?: boolean
  /** Modal heading title. */
  title?: string
  /** Explanatory description below the title. */
  description?: ReactNode
  /** Optional concrete Lucide icon shown beside the title. */
  icon?: LucideIcon
  /** Preset configuring default copy, button colors, and button order. */
  variant?: ConfirmationModalVariant
  /** Show the top-right '×' dismiss button. */
  showCloseButton?: boolean
  /** Fired when dismissed via '×', Escape key, or backdrop click. */
  onClose?: () => void

  /** Optionally display a "Do not show anymore" checkbox row. */
  showCheckbox?: boolean
  checkboxLabel?: string
  checkboxChecked?: boolean
  defaultChecked?: boolean
  onCheckboxChange?: (checked: boolean) => void

  /** Explicit confirm action button overrides. */
  primaryButton?: ConfirmationModalButtonConfig
  /** Explicit cancel action button overrides. */
  secondaryButton?: ConfirmationModalButtonConfig

  /** Shorthand label for the confirming action button. */
  confirmLabel?: string
  /** Shorthand label for the cancel/dismiss button. */
  cancelLabel?: string
  /** Shorthand callback when the user confirms the action. */
  onConfirm?: () => void | Promise<void>
  /** Shorthand callback when the user cancels (defaults to `onClose`). */
  onCancel?: () => void
  /** Shows a loading spinner on the confirm button and locks dismissal. */
  isConfirming?: boolean
  /** Button ordering: `confirm-right` (Cancel Left, Confirm Right) or `confirm-left`. */
  actionLayout?: ConfirmationModalActionLayout
  /** Disables both action buttons. */
  disabled?: boolean

  /** Optional content rendered above the action buttons (e.g. error alerts). */
  children?: ReactNode
}

function getButtonVariantClass(btnVariant: ConfirmationModalActionVariant): string {
  if (btnVariant === 'danger') return styles.buttonDanger
  if (btnVariant === 'secondary') return styles.buttonSecondary
  return styles.buttonPrimary
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
    ),
  )
}

export function ConfirmationModal({
  open,
  isStatic = false,
  title,
  description,
  icon: Icon,
  variant = 'danger',
  showCloseButton = true,
  onClose,
  showCheckbox = false,
  checkboxLabel = 'Do not show anymore',
  checkboxChecked,
  defaultChecked = false,
  onCheckboxChange,
  primaryButton,
  secondaryButton,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  isConfirming = false,
  actionLayout,
  disabled = false,
  children,
}: ConfirmationModalProps) {
  const [internalChecked, setInternalChecked] = useState(defaultChecked)
  const cardRef = useRef<HTMLDivElement>(null)
  const cancelBtnRef = useRef<HTMLButtonElement>(null)
  const confirmBtnRef = useRef<HTMLButtonElement>(null)

  const titleId = useId()
  const descId = useId()
  const checkboxId = useId()

  const isActionLoading = primaryButton?.isLoading ?? isConfirming
  const isChecked = checkboxChecked !== undefined ? checkboxChecked : internalChecked

  function handleCheckboxToggle() {
    const next = !isChecked
    setInternalChecked(next)
    onCheckboxChange?.(next)
  }

  // Keyboard Escape dismissal (capture phase so underlying overlays stay open) and Tab focus trap
  useEffect(() => {
    if (isStatic || !open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        if (!isActionLoading) {
          onClose?.()
        }
        return
      }

      if (e.key === 'Tab' && cardRef.current) {
        const focusables = getFocusableElements(cardRef.current)
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [open, isStatic, isActionLoading, onClose])

  // Move focus into the dialog on open (to the safe Cancel button for destructive/discard actions)
  // and restore focus to the triggering element on close.
  useEffect(() => {
    if (isStatic || !open || typeof document === 'undefined') return
    const previouslyFocused = document.activeElement as HTMLElement | null
    const targetRef = variant === 'save' ? confirmBtnRef : cancelBtnRef
    const frameId = window.requestAnimationFrame(() => {
      targetRef.current?.focus()
    })

    return () => {
      window.cancelAnimationFrame(frameId)
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus()
      }
    }
  }, [open, isStatic, variant])

  // Lock body scroll while visible, preserving any prior lock (e.g. SplitTabOverlay)
  useEffect(() => {
    if (isStatic || !open || typeof document === 'undefined') return
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = originalOverflow
    }
  }, [open, isStatic])

  if (!isStatic && !open) return null

  const resolvedTitle =
    title ??
    (variant === 'discard'
      ? 'Discard changes?'
      : variant === 'danger'
        ? 'Delete item?'
        : 'Save changes?')

  const resolvedDescription =
    description ??
    (variant === 'discard'
      ? 'Are you sure you want to discard your unsaved changes?'
      : variant === 'danger'
        ? 'Are you sure you want to permanently delete this item?'
        : 'Are you sure you want to save your changes?')

  const resolvedLayout: ConfirmationModalActionLayout = actionLayout ?? 'confirm-right'

  const resolvedConfirmLabel =
    primaryButton?.label ??
    confirmLabel ??
    (variant === 'discard' ? 'Discard' : variant === 'danger' ? 'Delete' : 'Confirm')

  const resolvedCancelLabel =
    secondaryButton?.label ?? cancelLabel ?? (variant === 'discard' ? 'Keep editing' : 'Cancel')

  const resolvedConfirmVariant: ConfirmationModalActionVariant =
    primaryButton?.variant ??
    (variant === 'danger' ? 'danger' : variant === 'discard' ? 'secondary' : 'primary')

  const resolvedCancelVariant: ConfirmationModalActionVariant =
    secondaryButton?.variant ?? (variant === 'discard' ? 'primary' : 'secondary')

  const isConfirmDisabled = primaryButton?.disabled ?? (disabled || isActionLoading)
  const isCancelDisabled = secondaryButton?.disabled ?? (disabled || isActionLoading)

  async function handleConfirmClick() {
    if (primaryButton?.onClick) {
      await primaryButton.onClick()
    } else if (onConfirm) {
      await onConfirm()
    }
  }

  function handleCancelClick() {
    if (secondaryButton?.onClick) {
      void secondaryButton.onClick()
    } else if (onCancel) {
      onCancel()
    } else {
      onClose?.()
    }
  }

  const iconToneClass =
    variant === 'danger'
      ? styles.iconBadgeDanger
      : variant === 'discard'
        ? styles.iconBadgeAmber
        : styles.iconBadgePrimary

  const confirmButtonEl = (
    <button
      key="confirm"
      ref={confirmBtnRef}
      type="button"
      className={`${styles.button} ${getButtonVariantClass(resolvedConfirmVariant)}`}
      onClick={() => void handleConfirmClick()}
      disabled={isConfirmDisabled}
      aria-busy={isActionLoading || undefined}
    >
      {isActionLoading && (
        <Loader2 size={15} strokeWidth={2.2} className={styles.spinner} aria-hidden="true" />
      )}
      <span>{resolvedConfirmLabel}</span>
    </button>
  )

  const cancelButtonEl = (
    <button
      key="cancel"
      ref={cancelBtnRef}
      type="button"
      className={`${styles.button} ${getButtonVariantClass(resolvedCancelVariant)}`}
      onClick={handleCancelClick}
      disabled={isCancelDisabled}
    >
      <span>{resolvedCancelLabel}</span>
    </button>
  )

  const actionButtons =
    resolvedLayout === 'confirm-left'
      ? [confirmButtonEl, cancelButtonEl]
      : [cancelButtonEl, confirmButtonEl]

  const cardContent = (
    <div
      ref={cardRef}
      className={`${styles.card} ${isStatic ? styles.cardStatic : ''}`}
      role="dialog"
      aria-modal={isStatic ? undefined : 'true'}
      aria-labelledby={titleId}
      aria-describedby={descId}
    >
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          {Icon && (
            <span className={`${styles.iconBadge} ${iconToneClass}`} aria-hidden="true">
              <Icon size={18} strokeWidth={2.1} />
            </span>
          )}
          <h2 id={titleId} className={styles.title}>
            {resolvedTitle}
          </h2>
        </div>

        {showCloseButton && (
          <button
            type="button"
            className={styles.closeButton}
            onClick={() => {
              if (!isActionLoading) onClose?.()
            }}
            aria-label="Close dialog"
            disabled={isActionLoading}
          >
            <X size={16} strokeWidth={2.2} aria-hidden="true" />
          </button>
        )}
      </div>

      <div id={descId} className={styles.description}>
        {resolvedDescription}
      </div>

      {showCheckbox && (
        <label className={styles.checkboxRow} htmlFor={checkboxId}>
          <input
            id={checkboxId}
            type="checkbox"
            className={styles.checkboxInput}
            checked={isChecked}
            onChange={handleCheckboxToggle}
            disabled={isActionLoading}
          />
          <span
            className={`${styles.customCheckbox} ${isChecked ? styles.checkboxChecked : ''}`}
            aria-hidden="true"
          >
            {isChecked && (
              <svg className={styles.checkIcon} viewBox="0 0 16 16">
                <polyline points="3.5 8.5 6.5 11.5 12.5 4.5" />
              </svg>
            )}
          </span>
          <span className={styles.checkboxLabel}>{checkboxLabel}</span>
        </label>
      )}

      {children && <div className={styles.bodySlot}>{children}</div>}

      <div className={styles.actions}>{actionButtons}</div>
    </div>
  )

  if (isStatic) {
    return cardContent
  }

  if (typeof document === 'undefined') {
    return null
  }

  return createPortal(
    <div
      className={styles.overlay}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isActionLoading) {
          onClose?.()
        }
      }}
    >
      {cardContent}
    </div>,
    document.body,
  )
}
