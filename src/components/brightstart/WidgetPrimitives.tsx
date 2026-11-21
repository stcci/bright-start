import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function WidgetCard({
  variant = 'default',
  className,
  children,
}: {
  variant?: 'default' | 'primary'
  className?: string
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-[24px] p-6 shadow-[0_2px_12px_rgba(0,0,0,0.07),0_1px_3px_rgba(0,0,0,0.05)]',
        variant === 'primary'
          ? 'bg-[#28458b] text-white'
          : 'bg-white text-[#1f2937]',
        className
      )}
    >
      {children}
    </div>
  )
}

const AVATAR_SIZES = {
  sm: 'h-9 w-9 text-[13px]',
  md: 'h-12 w-12 text-base',
  lg: 'h-14 w-14 text-lg',
  xl: 'h-[72px] w-[72px] text-[22px]',
}

const AVATAR_TONES = {
  blue: 'bg-[#e8edf8] text-[#28458b]',
  blueDark: 'bg-[#e8edf8] text-[#203a78]',
  amber: 'bg-[#fef3dc] text-[#e58d0b]',
  glass: 'bg-white/20 text-white',
  muted: 'bg-[#64748b] text-white',
}

export function AvatarCircle({
  initials,
  size = 'md',
  tone = 'blue',
  className,
}: {
  initials: string
  size?: keyof typeof AVATAR_SIZES
  tone?: keyof typeof AVATAR_TONES
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full font-[Montserrat] font-bold',
        AVATAR_SIZES[size],
        AVATAR_TONES[tone],
        className
      )}
    >
      {initials}
    </div>
  )
}

export function AvatarStack({
  items,
  extraCount,
  overlap = 'md',
}: {
  items: { initials: string; tone?: keyof typeof AVATAR_TONES }[]
  extraCount?: number
  overlap?: 'sm' | 'md'
}) {
  const margin = overlap === 'sm' ? '-mr-2' : '-mr-2.5'
  return (
    <div className="flex items-center">
      {items.map((item, idx) => (
        <AvatarCircle
          key={`${item.initials}-${idx}`}
          initials={item.initials}
          size="sm"
          tone={item.tone ?? 'blue'}
          className={cn('border-2 border-white', margin)}
        />
      ))}
      {extraCount !== undefined && (
        <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#e2e8f0] text-[11px] font-bold text-[#64748b]">
          +{extraCount}
        </div>
      )}
    </div>
  )
}

const PILL_VARIANTS = {
  primary: 'bg-[#28458b] text-white hover:bg-[#203a78]',
  amber: 'bg-[#f9a21a] text-[#17243a] hover:bg-[#e58d0b]',
  outline: 'border-[1.5px] border-[#e2e8f0] bg-transparent text-[#1f2937] hover:bg-[#f6f8fc]',
  dark: 'bg-[#1f2937] text-white hover:bg-[#17243a]',
  ghost: 'bg-[#f6f8fc] text-[#64748b] hover:bg-[#e2e8f0]',
}

export function Pill({
  variant = 'primary',
  className,
  children,
  onClick,
  type = 'button',
}: {
  variant?: keyof typeof PILL_VARIANTS
  className?: string
  children: ReactNode
  onClick?: () => void
  type?: 'button' | 'submit'
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
        PILL_VARIANTS[variant],
        className
      )}
    >
      {children}
    </button>
  )
}

const BADGE_TONES = {
  blue: 'bg-[#e8edf8] text-[#28458b]',
  amber: 'bg-[#fef3dc] text-[#e58d0b]',
  green: 'bg-[#dcfce7] text-[#16a34a]',
  gray: 'border border-[#e2e8f0] bg-[#f6f8fc] text-[#64748b]',
}

export function StatusBadge({
  tone = 'blue',
  className,
  children,
}: {
  tone?: keyof typeof BADGE_TONES
  className?: string
  children: ReactNode
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
        BADGE_TONES[tone],
        className
      )}
    >
      {children}
    </span>
  )
}

export function IconCircleButton({
  variant = 'outline',
  label,
  onClick,
  className,
  children,
}: {
  variant?: 'outline' | 'dark'
  label: string
  onClick?: () => void
  className?: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm transition-colors',
        variant === 'dark'
          ? 'bg-[#1f2937] text-white hover:bg-[#17243a]'
          : 'border-[1.5px] border-[#e2e8f0] text-[#64748b] hover:bg-[#f6f8fc]',
        className
      )}
    >
      {children}
    </button>
  )
}
