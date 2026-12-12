'use client'

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, Search, X } from 'lucide-react'

export interface SearchableOption {
  value: string
  label: string
  subtitle?: string
  keywords?: string
  disabled?: boolean
}

export interface SearchableSelectProps {
  value: string
  onChange: (value: string) => void
  options: SearchableOption[]
  placeholder?: string
  searchPlaceholder?: string
  emptyMessage?: string
  disabled?: boolean
  required?: boolean
  id?: string
  ariaLabel?: string
  className?: string
}

interface MenuCoords {
  left: number
  width: number
  top?: number
  bottom?: number
  listMaxHeight: number
}

/**
 * Searchable dropdown selector with an inline keyword search box positioned directly
 * below the trigger. Portaled to document.body so modal overflow containers and mobile
 * viewports never clip options.
 */
export function SearchableSelect({
  value,
  onChange,
  options,
  placeholder = 'Select an option...',
  searchPlaceholder = 'Search by keyword...',
  emptyMessage = 'No matching options found.',
  disabled = false,
  required = false,
  id,
  ariaLabel,
  className = 'h-11 rounded-lg border border-[#4C4075] bg-[#0B0816] px-3 text-sm text-[#F4F1FA]',
}: SearchableSelectProps) {
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [coords, setCoords] = useState<MenuCoords | null>(null)

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value]
  )

  const filteredOptions = useMemo(() => {
    const terms = query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
    if (terms.length === 0) return options
    return options.filter((opt) => {
      const haystack = `${opt.label} ${opt.subtitle ?? ''} ${opt.keywords ?? ''}`.toLowerCase()
      return terms.every((term) => haystack.includes(term))
    })
  }, [options, query])

  const updatePosition = useCallback(() => {
    const el = triggerRef.current
    if (!el || typeof window === 'undefined') return
    const rect = el.getBoundingClientRect()
    const vv = window.visualViewport
    const vpWidth = vv?.width ?? window.innerWidth
    const vpHeight = vv?.height ?? window.innerHeight
    const offsetTop = vv?.offsetTop ?? 0
    const offsetLeft = vv?.offsetLeft ?? 0

    const menuWidth = Math.min(Math.max(rect.width, 260), vpWidth - 16)
    const left = Math.min(
      Math.max(rect.left + offsetLeft, 8),
      vpWidth - menuWidth - 8
    )

    const spaceBelow = vpHeight - (rect.bottom - offsetTop) - 12
    const spaceAbove = rect.top - offsetTop - 12
    const openBelow = spaceBelow >= 190 || spaceBelow >= spaceAbove
    const available = openBelow ? spaceBelow : spaceAbove
    const listMaxHeight = Math.max(120, Math.min(240, available - 56))

    if (openBelow) {
      setCoords({
        left,
        width: menuWidth,
        top: rect.bottom + 6,
        listMaxHeight,
      })
    } else {
      setCoords({
        left,
        width: menuWidth,
        bottom: window.innerHeight - rect.top + 6,
        listMaxHeight,
      })
    }
  }, [])

  useEffect(() => {
    if (!open) return
    updatePosition()
    const rafFocus = window.requestAnimationFrame(() => {
      searchInputRef.current?.focus({ preventScroll: true })
    })

    function handleOutsidePointer(e: MouseEvent | TouchEvent) {
      const target = e.target as Node | null
      if (!target) return
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return
      }
      setOpen(false)
    }

    function handleViewportChange(e?: Event) {
      if (e && e.target instanceof Node && menuRef.current?.contains(e.target)) {
        return
      }
      updatePosition()
    }

    function handleWindowKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('mousedown', handleOutsidePointer)
    document.addEventListener('touchstart', handleOutsidePointer, {
      passive: true,
    })
    window.addEventListener('resize', handleViewportChange)
    window.addEventListener('scroll', handleViewportChange, true)
    window.addEventListener('keydown', handleWindowKeyDown, true)
    window.visualViewport?.addEventListener('resize', handleViewportChange)

    return () => {
      window.cancelAnimationFrame(rafFocus)
      document.removeEventListener('mousedown', handleOutsidePointer)
      document.removeEventListener('touchstart', handleOutsidePointer)
      window.removeEventListener('resize', handleViewportChange)
      window.removeEventListener('scroll', handleViewportChange, true)
      window.removeEventListener('keydown', handleWindowKeyDown, true)
      window.visualViewport?.removeEventListener('resize', handleViewportChange)
    }
  }, [open, updatePosition])

  function commitSelection(opt: SearchableOption) {
    if (opt.disabled) return
    onChange(opt.value)
    setOpen(false)
    setQuery('')
  }

  function handleToggle() {
    if (disabled) return
    setOpen((prev) => {
      const next = !prev
      if (next) {
        setQuery('')
        const selectedIdx = options.findIndex((o) => o.value === value)
        setActiveIndex(selectedIdx >= 0 ? selectedIdx : 0)
      }
      return next
    })
  }

  function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (filteredOptions.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((idx) => (idx + 1) % filteredOptions.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex(
        (idx) => (idx - 1 + filteredOptions.length) % filteredOptions.length
      )
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const chosen = filteredOptions[activeIndex] ?? filteredOptions[0]
      if (chosen) commitSelection(chosen)
    }
  }

  return (
    <div className="relative w-full">
      {required && (
        <input
          tabIndex={-1}
          required
          value={value}
          onChange={() => {}}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-0 w-0 opacity-0"
        />
      )}

      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={handleToggle}
        className={`flex w-full items-center justify-between gap-2 text-left transition hover:border-[#6B2CD9] focus:border-[#6B2CD9] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      >
        <span className="min-w-0 flex-1 truncate">
          {selectedOption ? (
            <>
              <span className="font-medium">{selectedOption.label}</span>
              {selectedOption.subtitle && (
                <span className="ml-1.5 text-[11px] text-[#A79EC2]">
                  · {selectedOption.subtitle}
                </span>
              )}
            </>
          ) : (
            <span className="text-[#8B82A8]">{placeholder}</span>
          )}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#A79EC2] transition-transform ${
            open ? 'rotate-180 text-[#C4B5FD]' : ''
          }`}
        />
      </button>

      {open &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              left: coords.left,
              width: coords.width,
              ...(coords.top !== undefined
                ? { top: coords.top }
                : { bottom: coords.bottom }),
            }}
            className="z-[80] overflow-hidden rounded-xl border border-[#6B2CD9]/80 bg-[#0D0A18] shadow-2xl"
          >
            <div className="flex items-center gap-2 border-b border-[#2D244B] bg-[#140F26] px-3 py-2">
              <Search className="h-3.5 w-3.5 shrink-0 text-[#A79EC2]" />
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setActiveIndex(0)
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder={searchPlaceholder}
                className="min-w-0 flex-1 bg-transparent text-base text-[#F4F1FA] placeholder-[#7E749E] focus:outline-none sm:text-xs"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    setActiveIndex(0)
                    searchInputRef.current?.focus()
                  }}
                  aria-label="Clear search"
                  className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[#A79EC2] hover:bg-[#231B3B] hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <div
              role="listbox"
              style={{ maxHeight: coords.listMaxHeight }}
              className="overflow-y-auto overscroll-contain p-1"
            >
              {filteredOptions.length === 0 ? (
                <p className="px-3 py-4 text-center text-xs text-[#8B82A8]">
                  {emptyMessage}
                </p>
              ) : (
                filteredOptions.map((opt, idx) => {
                  const isSelected = opt.value === value
                  const isActive = idx === activeIndex
                  return (
                    <button
                      key={`${opt.value}__${idx}`}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      disabled={opt.disabled}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => commitSelection(opt)}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition disabled:cursor-not-allowed disabled:opacity-45 ${
                        isSelected
                          ? 'bg-[#6B2CD9] text-white'
                          : isActive
                            ? 'bg-[#1D1635] text-[#F4F1FA]'
                            : 'text-[#E2DCF2] hover:bg-[#1D1635]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{opt.label}</p>
                        {opt.subtitle && (
                          <p
                            className={`truncate text-[11px] ${
                              isSelected ? 'text-[#E9D5FF]' : 'text-[#9B91BA]'
                            }`}
                          >
                            {opt.subtitle}
                          </p>
                        )}
                      </div>
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-white" />
                      )}
                    </button>
                  )
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}
