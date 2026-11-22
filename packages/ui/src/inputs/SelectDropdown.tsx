import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, Search, X } from 'lucide-react'

export interface SelectOption {
  value: string
  label: string
  hint?: string
  dotColor?: string
  disabled?: boolean
}

export interface SelectOptionGroup {
  label: string
  options: SelectOption[]
}

export interface SelectDropdownProps {
  id?: string
  ariaLabel?: string
  value: string
  onChange: (value: string) => void
  /** Ungrouped top-level options (rendered before any `groups`). */
  options?: SelectOption[]
  /** Optional grouped sections rendered below `options`. */
  groups?: SelectOptionGroup[]
  placeholder?: string
  disabled?: boolean
  /** Enables a compact search field inside the menu (auto-enabled when > 9 options unless explicitly false). */
  searchable?: boolean
  searchPlaceholder?: string
  size?: 'sm' | 'md' | 'lg'
  pill?: boolean
  className?: string
  menuMinWidth?: number
}

interface MenuGeometry {
  top?: number
  bottom?: number
  left: number
  width: number
  listMaxHeight: number
  direction: 'down' | 'up' | 'right' | 'left'
}

const SIZE_CLASSES: Record<NonNullable<SelectDropdownProps['size']>, string> = {
  sm: 'h-9 px-3 text-[12.5px]',
  md: 'h-10 px-3.5 text-[13.5px]',
  lg: 'h-11 px-3.5 text-[14px]',
}

export function SelectDropdown({
  id,
  ariaLabel,
  value,
  onChange,
  options = [],
  groups = [],
  placeholder = 'Select…',
  disabled = false,
  searchable,
  searchPlaceholder = 'Search…',
  size = 'md',
  pill = false,
  className = '',
  menuMinWidth,
}: SelectDropdownProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(-1)
  const [geometry, setGeometry] = useState<MenuGeometry | null>(null)

  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const allFlatOptions = useMemo(() => {
    const list: SelectOption[] = [...options]
    for (const g of groups) {
      list.push(...g.options)
    }
    return list
  }, [options, groups])

  const selectedOption = useMemo(
    () => allFlatOptions.find((opt) => opt.value === value) ?? null,
    [allFlatOptions, value],
  )

  const showSearch = searchable ?? allFlatOptions.length > 9

  const normalizedQuery = query.trim().toLowerCase()

  const filteredSections = useMemo(() => {
    const matches = (opt: SelectOption) => {
      if (!normalizedQuery) return true
      return (
        opt.label.toLowerCase().includes(normalizedQuery) ||
        (opt.hint?.toLowerCase().includes(normalizedQuery) ?? false)
      )
    }

    const topOptionsRaw = options.filter(matches)
    const nextGroupsRaw = groups
      .map((g) => ({
        label: g.label,
        options: g.options.filter(matches),
      }))
      .filter((g) => g.options.length > 0)

    const flatVisible: SelectOption[] = []
    const topOptions = topOptionsRaw.map((opt) => {
      const flatIdx = flatVisible.length
      flatVisible.push(opt)
      return { opt, flatIdx }
    })

    const nextGroups = nextGroupsRaw.map((g) => ({
      label: g.label,
      options: g.options.map((opt) => {
        const flatIdx = flatVisible.length
        flatVisible.push(opt)
        return { opt, flatIdx }
      }),
    }))

    return { topOptions, nextGroups, flatVisible }
  }, [options, groups, normalizedQuery])

  const updateGeometry = useCallback(() => {
    const el = triggerRef.current
    if (!el) return

    const rect = el.getBoundingClientRect()
    const vw = document.documentElement.clientWidth || window.innerWidth
    const vh = document.documentElement.clientHeight || window.innerHeight
    const edgePad = 12
    const gap = 8

    const searchHeaderHeight = showSearch ? 53 : 0
    const chromePadding = 16 // top/bottom container padding + borders
    const idealTotalHeight = Math.min(
      360,
      allFlatOptions.length * 38 + groups.length * 28 + searchHeaderHeight + chromePadding,
    )

    const spaceBelow = vh - rect.bottom - edgePad - gap
    const spaceAbove = rect.top - edgePad - gap
    const spaceRight = vw - rect.right - edgePad - gap
    const spaceLeft = rect.left - edgePad - gap
    const fullVertSpace = vh - edgePad * 2

    const desiredWidth = Math.max(rect.width, menuMinWidth ?? 0, showSearch ? 290 : 200)
    const width = Math.min(desiredWidth, vw - edgePad * 2)

    let direction: MenuGeometry['direction'] = 'down'

    if (spaceBelow >= idealTotalHeight || (spaceBelow >= 280 && spaceBelow >= spaceAbove)) {
      direction = 'down'
    } else if (spaceAbove >= idealTotalHeight || (spaceAbove >= 280 && spaceAbove > spaceBelow)) {
      direction = 'up'
    } else {
      // Neither below nor above fits the whole menu comfortably:
      // Prefer placing on the side (right or left) if there's room and meaningfully more vertical height!
      const bestVert = Math.max(spaceBelow, spaceAbove)
      const canOpenRight = spaceRight >= Math.min(width, 260)
      const canOpenLeft = spaceLeft >= Math.min(width, 260)

      if ((canOpenRight || canOpenLeft) && fullVertSpace > bestVert + 60) {
        direction =
          canOpenRight && (!canOpenLeft || spaceRight >= spaceLeft) ? 'right' : 'left'
      } else {
        direction = spaceBelow >= spaceAbove ? 'down' : 'up'
      }
    }

    if (direction === 'right' || direction === 'left') {
      const sideAvailableW = direction === 'right' ? spaceRight : spaceLeft
      const sideWidth = Math.min(width, Math.max(220, sideAvailableW))
      const totalAllowedH = Math.min(idealTotalHeight, fullVertSpace)
      const listMaxHeight = Math.max(120, totalAllowedH - searchHeaderHeight - chromePadding)
      const left =
        direction === 'right'
          ? Math.min(rect.right + gap, vw - sideWidth - edgePad)
          : Math.max(edgePad, rect.left - sideWidth - gap)
      const top = Math.max(edgePad, Math.min(rect.top - 6, vh - totalAllowedH - edgePad))

      setGeometry({
        top,
        left,
        width: sideWidth,
        listMaxHeight,
        direction,
      })
      return
    }

    const clampedLeft = Math.max(edgePad, Math.min(rect.left, vw - width - edgePad))

    if (direction === 'up') {
      const totalAllowedH = Math.max(160, Math.min(idealTotalHeight, spaceAbove))
      const listMaxHeight = Math.max(100, totalAllowedH - searchHeaderHeight - chromePadding)
      setGeometry({
        bottom: vh - rect.top + gap,
        left: clampedLeft,
        width,
        listMaxHeight,
        direction: 'up',
      })
    } else {
      const totalAllowedH = Math.max(160, Math.min(idealTotalHeight, spaceBelow))
      const listMaxHeight = Math.max(100, totalAllowedH - searchHeaderHeight - chromePadding)
      setGeometry({
        top: rect.bottom + gap,
        left: clampedLeft,
        width,
        listMaxHeight,
        direction: 'down',
      })
    }
  }, [allFlatOptions.length, groups.length, menuMinWidth, showSearch])

  useLayoutEffect(() => {
    if (!open) return
    updateGeometry()
  }, [open, updateGeometry])

  useEffect(() => {
    if (!open) return

    // Start list at the top (or bring the active selection cleanly into view without jumping mid-list)
    if (listRef.current) {
      listRef.current.scrollTop = 0
      const selectedEl = listRef.current.querySelector<HTMLElement>('[aria-selected="true"]')
      if (selectedEl && value) {
        selectedEl.scrollIntoView({ block: 'nearest' })
      }
    }

    if (showSearch) {
      const t = window.setTimeout(() => {
        searchRef.current?.focus({ preventScroll: true })
      }, 20)
      return () => window.clearTimeout(t)
    }
  }, [open, showSearch, value])

  useEffect(() => {
    if (!open) return

    function handleMouseDown(e: MouseEvent) {
      const target = e.target as Node
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return
      }
      setOpen(false)
    }

    function handleKeyDown(e: globalThis.KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    function handleScrollOrResize(e: Event) {
      if (e.type === 'scroll' && menuRef.current?.contains(e.target as Node)) {
        return
      }
      updateGeometry()
    }

    document.addEventListener('mousedown', handleMouseDown)
    window.addEventListener('keydown', handleKeyDown, true)
    window.addEventListener('resize', handleScrollOrResize, { passive: true })
    window.addEventListener('scroll', handleScrollOrResize, { capture: true, passive: true })

    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      window.removeEventListener('keydown', handleKeyDown, true)
      window.removeEventListener('resize', handleScrollOrResize)
      window.removeEventListener('scroll', handleScrollOrResize, { capture: true })
    }
  }, [open, updateGeometry])

  function toggleMenu() {
    if (disabled) return
    if (open) {
      setOpen(false)
    } else {
      setQuery('')
      const idx = allFlatOptions.findIndex((opt) => opt.value === value && !opt.disabled)
      setActiveIndex(idx >= 0 ? idx : 0)
      setOpen(true)
    }
  }

  function handleSelect(opt: SelectOption) {
    if (opt.disabled) return
    onChange(opt.value)
    setOpen(false)
    triggerRef.current?.focus()
  }

  function handleKeyNavigation(e: KeyboardEvent<HTMLElement>) {
    const list = filteredSections.flatVisible
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        toggleMenu()
      }
      return
    }

    if (list.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((prev) => (prev + 1) % list.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((prev) => (prev - 1 + list.length) % list.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const candidate = list[activeIndex] ?? list[0]
      if (candidate) handleSelect(candidate)
    }
  }

  function renderOptionButton(opt: SelectOption, flatIdx: number) {
    const isSelected = opt.value === value
    const isHighlighted = flatIdx === activeIndex
    return (
      <button
        key={`${opt.value}-${flatIdx}`}
        type="button"
        role="option"
        aria-selected={isSelected}
        disabled={opt.disabled}
        onMouseEnter={() => setActiveIndex(flatIdx)}
        onClick={() => handleSelect(opt)}
        className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left text-[13.5px] transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
          isSelected
            ? 'bg-[#eff4fb] font-semibold text-[#28458b]'
            : isHighlighted
              ? 'bg-[#f4f7fb] font-medium text-[#17243a]'
              : 'font-medium text-[#334155] hover:bg-[#f4f7fb] hover:text-[#17243a]'
        }`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {opt.dotColor && (
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: opt.dotColor }}
            />
          )}
          <span className="truncate">{opt.label}</span>
        </span>

        <span className="flex shrink-0 items-center gap-2">
          {opt.hint && (
            <span
              className={`text-[11.5px] font-semibold ${
                isSelected ? 'text-[#28458b]/80' : 'text-[#94a3b8]'
              }`}
            >
              {opt.hint}
            </span>
          )}
          {isSelected && <Check className="h-4 w-4 shrink-0 text-[#28458b]" />}
        </span>
      </button>
    )
  }

  const popoverAnimClass =
    geometry?.direction === 'up'
      ? 'bs-popover-up'
      : geometry?.direction === 'right'
        ? 'bs-popover-right'
        : geometry?.direction === 'left'
          ? 'bs-popover-left'
          : 'bs-popover-down'

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={toggleMenu}
        onKeyDown={handleKeyNavigation}
        className={`bs-tactile flex w-full items-center justify-between gap-2 border font-semibold transition-all outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
          pill ? 'rounded-full' : 'rounded-xl'
        } ${SIZE_CLASSES[size]} ${
          open
            ? 'border-[#28458b] bg-white text-[#17243a] ring-3 ring-[#28458b]/12'
            : 'border-[#dce3ee] bg-[#fafbfd] text-[#17243a] hover:border-[#b9c6d8] hover:bg-white'
        } ${className}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {selectedOption?.dotColor && (
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: selectedOption.dotColor }}
            />
          )}
          <span className={`truncate ${selectedOption ? 'text-[#17243a]' : 'text-[#64748b]'}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>

        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#64748b] transition-transform duration-200 ${
            open ? 'rotate-180 text-[#28458b]' : ''
          }`}
        />
      </button>

      {open &&
        geometry &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            aria-label={ariaLabel}
            onKeyDown={handleKeyNavigation}
            style={{
              position: 'fixed',
              top: geometry.top !== undefined ? `${geometry.top}px` : undefined,
              bottom: geometry.bottom !== undefined ? `${geometry.bottom}px` : undefined,
              left: `${geometry.left}px`,
              width: `${geometry.width}px`,
            }}
            className={`z-[120] overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_24px_60px_-14px_rgba(23,36,58,0.24),0_8px_20px_-6px_rgba(23,36,58,0.1)] ring-1 ring-[#17243a]/[0.04] ${popoverAnimClass}`}
          >
            {showSearch && (
              <div className="border-b border-[#eff1f5] bg-[#fafbfd] p-2">
                <div className="relative flex items-center">
                  <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#94a3b8]" />
                  <input
                    ref={searchRef}
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value)
                      setActiveIndex(0)
                    }}
                    placeholder={searchPlaceholder}
                    className="h-8.5 w-full rounded-xl border border-[#e2e8f0] bg-white pr-7 pl-8 text-[12.5px] font-medium text-[#17243a] outline-none placeholder:text-[#94a3b8] focus:border-[#28458b]"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('')
                        searchRef.current?.focus({ preventScroll: true })
                      }}
                      aria-label="Clear search"
                      className="absolute right-2 inline-flex h-5 w-5 items-center justify-center rounded-full text-[#94a3b8] hover:bg-[#f1f5f9] hover:text-[#17243a]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            )}

            <div
              ref={listRef}
              style={{ maxHeight: `${geometry.listMaxHeight}px` }}
              className="bs-sidebar-scroll overflow-y-auto p-1.5"
            >
              {filteredSections.flatVisible.length === 0 ? (
                <p className="px-3 py-5 text-center text-[12.5px] font-medium text-[#94a3b8]">
                  No matching options
                </p>
              ) : (
                <div className="space-y-0.5">
                  {filteredSections.topOptions.map(({ opt, flatIdx }) =>
                    renderOptionButton(opt, flatIdx),
                  )}

                  {filteredSections.nextGroups.map((group, gIdx) => (
                    <div
                      key={group.label}
                      className={
                        gIdx > 0 || filteredSections.topOptions.length > 0
                          ? 'mt-1.5 border-t border-[#f1f4f9] pt-1.5'
                          : ''
                      }
                    >
                      <p className="px-3 pt-1 pb-1 font-heading text-[10.5px] font-extrabold tracking-[0.09em] text-[#94a3b8] uppercase">
                        {group.label}
                      </p>
                      <div className="space-y-0.5">
                        {group.options.map(({ opt, flatIdx }) =>
                          renderOptionButton(opt, flatIdx),
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
