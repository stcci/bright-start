import { useEffect } from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import styles from './FloatingToast.module.css'

export type FloatingToastKind = 'error' | 'info' | 'success'

export interface FloatingToastData {
  kind: FloatingToastKind
  title: string
  message: string
}

export interface FloatingToastProps {
  toast: FloatingToastData | null
  onDismiss: () => void
  durationMs?: number
}

const TONE_STYLES: Record<
  FloatingToastKind,
  { border: string; iconWrap: string; progress: string }
> = {
  error: {
    border: 'border-[#f4d4d4]',
    iconWrap: 'bg-[#fef2f2] text-[#cc2222] ring-1 ring-[#fecaca]/80',
    progress: 'bg-[#cc2222]',
  },
  info: {
    border: 'border-[#d6e0f5]',
    iconWrap: 'bg-[#eff4fb] text-[#28458b] ring-1 ring-[#c7d6f5]/80',
    progress: 'bg-[#28458b]',
  },
  success: {
    border: 'border-[#cbead8]',
    iconWrap: 'bg-[#ecfdf3] text-[#0e6b40] ring-1 ring-[#cbead8]/80',
    progress: 'bg-[#0e6b40]',
  },
}

/**
 * Dismissible floating toast notification anchored bottom-left on desktop and bottom full-width on mobile.
 */
export function FloatingToast({ toast, onDismiss, durationMs = 6000 }: FloatingToastProps) {
  useEffect(() => {
    if (!toast || durationMs <= 0) return
    const timer = window.setTimeout(onDismiss, durationMs)
    return () => window.clearTimeout(timer)
  }, [toast, durationMs, onDismiss])

  if (!toast) return null

  const tone = TONE_STYLES[toast.kind]

  return (
    <div
      key={`${toast.kind}:${toast.title}:${toast.message}`}
      role={toast.kind === 'error' ? 'alert' : 'status'}
      className={`bs-popover-up fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-50 overflow-hidden rounded-[20px] border bg-white/95 shadow-[0_24px_56px_-14px_rgba(8,15,28,0.48)] backdrop-blur-md sm:right-auto sm:bottom-5 sm:left-5 sm:w-full sm:max-w-[24.5rem] ${tone.border}`}
    >
      <div className="flex items-start gap-3.5 px-4 py-3.5 pr-3">
        <span
          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tone.iconWrap}`}
          aria-hidden="true"
        >
          {toast.kind === 'error' ? (
            <AlertCircle className="h-4.5 w-4.5" />
          ) : toast.kind === 'success' ? (
            <CheckCircle2 className="h-4.5 w-4.5" />
          ) : (
            <Info className="h-4.5 w-4.5" />
          )}
        </span>

        <div className="min-w-0 flex-1 pt-0.5">
          <strong className="block font-heading text-[13.5px] leading-tight font-bold tracking-[-0.01em] text-[#17243a]">
            {toast.title}
          </strong>
          <span className="mt-0.5 block text-[13px] leading-[1.45] text-[#475569]">
            {toast.message}
          </span>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="bs-tactile inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#94a3b8] hover:bg-[#f1f5f9] hover:text-[#17243a]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {durationMs > 0 && (
        <div className="h-[2.5px] w-full bg-[#f1f5f9]" aria-hidden="true">
          <div
            className={`h-full w-full ${tone.progress} ${styles.progressBar}`}
            style={{ animationDuration: `${durationMs}ms` }}
          />
        </div>
      )}
    </div>
  )
}
