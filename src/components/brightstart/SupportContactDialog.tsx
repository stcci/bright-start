import { X } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'

interface SupportContactDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const STCCI_CONTACT_URL = 'https://stcci.org/contact/'

export function SupportContactDialog({ open, onOpenChange }: SupportContactDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="overflow-hidden rounded-[24px] border-black/5 bg-white p-0 shadow-2xl sm:max-w-[500px]"
      >
        {/* Minimal Tinted Top Banner */}
        <div className="relative flex h-40 items-start justify-between bg-[#e6ebe8] p-6">
          <span className="relative z-10 rounded-full bg-white/95 px-3.5 py-1.5 text-xs font-bold text-[#17243a]">
            STCCI Support
          </span>

          <img
            src="/stcci.png"
            alt="Sekondi-Takoradi Chamber of Commerce & Industry"
            className="pointer-events-none absolute top-1/2 left-1/2 h-14 w-auto -translate-x-1/2 -translate-y-1/2 object-contain opacity-90"
          />

          <button
            type="button"
            aria-label="Close support dialog"
            onClick={() => onOpenChange(false)}
            className="relative z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#17243a] transition-colors hover:bg-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Concise Body & Single Footer Row */}
        <div className="p-7">
          <div className="flex items-baseline justify-between gap-4">
            <DialogTitle className="font-heading text-2xl font-bold text-[#17243a]">
              Contact Support
            </DialogTitle>
            <span className="shrink-0 text-sm font-semibold text-[#64748b]">Western Region</span>
          </div>

          <DialogDescription className="mt-3 text-sm leading-relaxed text-[#475569]">
            Bright Start is coordinated by STCCI. Continue to the official STCCI contact page for
            project inquiries and portal support.
          </DialogDescription>

          <div className="mt-5 flex items-center justify-between gap-4 border-t border-[#e5e7eb]/70 pt-4">
            <div className="min-w-0">
              <span className="block text-xs text-[#64748b]">Implementing Partner</span>
              <span className="block truncate text-sm font-bold text-[#17243a]">
                STCCI · +233 24 469 4781
              </span>
            </div>

            <a
              href={STCCI_CONTACT_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onOpenChange(false)}
              className="shrink-0 rounded-full bg-[#17243a] px-5 py-3 font-heading text-xs font-semibold text-white transition-colors hover:bg-[#0e6b40]"
            >
              Go to STCCI Contact
            </a>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
