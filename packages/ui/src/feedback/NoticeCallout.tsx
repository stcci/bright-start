import { useState, type ReactNode } from 'react'
import styles from './NoticeCallout.module.css'

export type NoticeCalloutArrowPosition =
  | 'top-center'
  | 'top-left'
  | 'top-right'
  | 'bottom-center'
  | 'left-top'
  | 'left-center'
  | 'none'

export type NoticeCalloutTone = 'blue' | 'sky' | 'amber' | 'green' | 'navy' | 'red'
export type NoticeCalloutVariant = 'default' | 'compact'

export interface NoticeCalloutProps {
  /** Optional title header displayed at the top of the callout. Omit for a single-row coachmark pill. */
  title?: string
  /** Explanatory message content. */
  children?: ReactNode
  /** Positioning of the directional pointer arrow. */
  arrowPosition?: NoticeCalloutArrowPosition
  /** Brand color tone for the callout surface. */
  tone?: NoticeCalloutTone
  /** Visual density preset: `default` card or `compact` coachmark tooltip. */
  variant?: NoticeCalloutVariant
  /** Callback fired when the dismiss "×" button is clicked. */
  onDismiss?: () => void
  /** Whether the user can dismiss the callout. */
  dismissible?: boolean
  /** Optional custom CSS class name. */
  className?: string
}

const TONE_CLASS: Record<NoticeCalloutTone, string> = {
  blue: styles.toneBlue,
  sky: styles.toneSky,
  amber: styles.toneAmber,
  green: styles.toneGreen,
  navy: styles.toneNavy,
  red: styles.toneRed,
}

export function NoticeCallout({
  title,
  children,
  arrowPosition = 'top-center',
  tone = 'blue',
  variant = 'default',
  onDismiss,
  dismissible = true,
  className,
}: NoticeCalloutProps) {
  const [visible, setVisible] = useState(true)

  if (!visible) return null

  function handleDismiss() {
    setVisible(false)
    onDismiss?.()
  }

  const arrowClass =
    arrowPosition === 'top-center'
      ? styles.arrowTopCenter
      : arrowPosition === 'top-left'
        ? styles.arrowTopLeft
        : arrowPosition === 'top-right'
          ? styles.arrowTopRight
          : arrowPosition === 'bottom-center'
            ? styles.arrowBottomCenter
            : arrowPosition === 'left-top'
              ? styles.arrowLeftTop
              : arrowPosition === 'left-center'
                ? styles.arrowLeftCenter
                : ''

  const hasTitle = Boolean(title && title.trim().length > 0)

  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        styles.calloutWrapper,
        TONE_CLASS[tone],
        variant === 'compact' ? styles.variantCompact : '',
        className ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className={styles.callout}>
        {arrowPosition !== 'none' && (
          <div className={`${styles.arrow} ${arrowClass}`} aria-hidden="true" />
        )}

        {hasTitle ? (
          <>
            <div className={[styles.header, !children ? styles.headerOnly : ''].filter(Boolean).join(' ')}>
              <h3 className={styles.title}>{title}</h3>
              {dismissible && (
                <button
                  type="button"
                  className={styles.closeButton}
                  onClick={handleDismiss}
                  aria-label="Dismiss notice"
                >
                  &times;
                </button>
              )}
            </div>
            {children && <div className={styles.body}>{children}</div>}
          </>
        ) : (
          <div className={styles.inlineRow}>
            {children && <div className={styles.body}>{children}</div>}
            {dismissible && (
              <button
                type="button"
                className={styles.closeButton}
                onClick={handleDismiss}
                aria-label="Dismiss notice"
              >
                &times;
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
