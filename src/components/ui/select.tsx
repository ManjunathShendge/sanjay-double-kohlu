'use client'

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Check, ChevronDown } from 'lucide-react'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'

import { cn } from '@/lib/utils/format'

export interface SelectOption<T extends string = string> {
  value: T
  label: string
  /** Optional second line shown under the label in the list. */
  hint?: string
  disabled?: boolean
}

interface SelectProps<T extends string> {
  options: readonly SelectOption<T>[]
  /** Controlled value. Omit it and use defaultValue for an uncontrolled field. */
  value?: T
  defaultValue?: T
  onChange?: (value: T) => void
  /** Submits the value with a surrounding form, like a native select. */
  name?: string
  /** Visible label. Pass `labelHidden` to keep it for screen readers only. */
  label: string
  labelHidden?: boolean
  /** Replaces the default label text style (text-xs text-muted). */
  labelClassName?: string
  placeholder?: string
  disabled?: boolean
  invalid?: boolean
  describedBy?: string
  size?: 'md' | 'lg'
  /** Panel alignment under the trigger. */
  align?: 'start' | 'end'
  className?: string
  triggerClassName?: string
}

const sizes = { md: 'h-11 text-sm', lg: 'h-12 text-base sm:text-sm' }

/**
 * Brand dropdown following the WAI-ARIA "select-only combobox" pattern: arrow
 * keys, Home/End, Enter/Space, Escape and type-ahead all work like a native select.
 */
export function Select<T extends string>({
  options, value, defaultValue, onChange, name, label, labelHidden, labelClassName, placeholder = 'Select an option',
  disabled, invalid, describedBy, size = 'md', align = 'start', className, triggerClassName,
}: SelectProps<T>) {
  const id = useId()
  const listId = `${id}-list`
  const labelId = `${id}-label`
  const reduceMotion = useReducedMotion()
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const typeahead = useRef({ text: '', timer: 0 })

  const [internal, setInternal] = useState<T | undefined>(defaultValue)
  const selected = value !== undefined ? value : internal
  const selectedIndex = options.findIndex((option) => option.value === selected)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(Math.max(0, selectedIndex))
  const [dropUp, setDropUp] = useState(false)

  const enabledIndex = useCallback((from: number, step: 1 | -1) => {
    for (let i = from; i >= 0 && i < options.length; i += step) if (!options[i].disabled) return i
    return -1
  }, [options])

  const openList = useCallback((index = selectedIndex) => {
    if (disabled) return
    const start = index >= 0 && !options[index]?.disabled ? index : enabledIndex(0, 1)
    setActive(Math.max(0, start))
    setOpen(true)
  }, [disabled, enabledIndex, options, selectedIndex])

  const commit = useCallback((index: number) => {
    const option = options[index]
    if (!option || option.disabled) return
    if (value === undefined) setInternal(option.value)
    if (option.value !== selected) onChange?.(option.value)
    setOpen(false)
    triggerRef.current?.focus()
  }, [onChange, options, selected, value])

  // Open upward when there is not enough room below the trigger.
  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return
    const rect = triggerRef.current.getBoundingClientRect()
    const needed = Math.min(320, options.length * 48 + 16)
    setDropUp(window.innerHeight - rect.bottom < needed && rect.top > needed)
  }, [open, options.length])

  useEffect(() => {
    if (!open) return
    const close = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  useEffect(() => {
    if (open) listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  function move(step: 1 | -1) {
    const next = enabledIndex(active + step, step)
    if (next !== -1) setActive(next)
  }

  function onTypeahead(character: string) {
    const state = typeahead.current
    window.clearTimeout(state.timer)
    state.text += character.toLowerCase()
    state.timer = window.setTimeout(() => { state.text = '' }, 500)
    const startAt = open ? active + 1 : selectedIndex + 1
    const ordered = [...options.slice(startAt), ...options.slice(0, startAt)]
    const match = ordered.find((option) => !option.disabled && option.label.toLowerCase().startsWith(state.text))
    if (!match) return
    const index = options.indexOf(match)
    if (open) setActive(index)
    else commit(index)
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        if (open) move(1)
        else openList()
        break
      case 'ArrowUp':
        event.preventDefault()
        if (open) move(-1)
        else openList()
        break
      case 'Home':
        if (!open) return
        event.preventDefault()
        setActive(enabledIndex(0, 1))
        break
      case 'End':
        if (!open) return
        event.preventDefault()
        setActive(enabledIndex(options.length - 1, -1))
        break
      case 'Enter':
      case ' ':
        if (event.key === ' ' && typeahead.current.text) { onTypeahead(' '); event.preventDefault(); break }
        event.preventDefault()
        if (open) commit(active)
        else openList()
        break
      case 'Escape':
        if (open) { event.preventDefault(); setOpen(false) }
        break
      case 'Tab':
        if (open) commit(active)
        break
      default:
        if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) onTypeahead(event.key)
    }
  }

  const current = options[selectedIndex]

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <span id={labelId} className={labelHidden ? 'sr-only' : cn('mb-2 block', labelClassName ?? 'text-xs text-muted')}>{label}</span>
      {name && <input type="hidden" name={name} value={selected ?? ''} />}
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-labelledby={`${labelId} ${id}-value`}
        aria-activedescendant={open ? `${id}-option-${active}` : undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className={cn(
          'group flex w-full min-w-44 cursor-pointer items-center justify-between gap-3 rounded-btn border bg-surface px-4 text-left text-navy transition-[border-color,box-shadow] duration-300',
          'hover:border-gold/70 focus-visible:border-gold focus-visible:shadow-[0_0_0_3px_rgb(201_162_74/0.22)] focus-visible:outline-none',
          'disabled:cursor-not-allowed disabled:opacity-60',
          open ? 'border-gold shadow-[0_0_0_3px_rgb(201_162_74/0.22)]' : invalid ? 'border-crimson' : 'border-line',
          sizes[size],
          triggerClassName,
        )}
      >
        <span id={`${id}-value`} className={cn('truncate', !current && 'text-muted')}>{current?.label ?? placeholder}</span>
        <ChevronDown
          aria-hidden
          strokeWidth={1.5}
          className={cn('size-4 shrink-0 text-gold-ink transition-transform duration-300', open && 'rotate-180')}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            ref={listRef}
            id={listId}
            role="listbox"
            aria-labelledby={labelId}
            tabIndex={-1}
            initial={reduceMotion ? false : { opacity: 0, y: dropUp ? 6 : -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: dropUp ? 4 : -4, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'absolute z-50 max-h-80 min-w-full overflow-auto overscroll-contain rounded-card border border-line bg-surface p-1.5 shadow-lift',
              dropUp ? 'bottom-full mb-2 origin-bottom' : 'top-full mt-2 origin-top',
              align === 'end' ? 'right-0' : 'left-0',
            )}
          >
            {options.map((option, index) => {
              const isSelected = option.value === selected
              return (
                <li
                  key={option.value}
                  id={`${id}-option-${index}`}
                  data-index={index}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={option.disabled || undefined}
                  onPointerMove={() => !option.disabled && setActive(index)}
                  onPointerDown={(event) => event.preventDefault()}
                  onClick={() => commit(index)}
                  className={cn(
                    'flex min-h-11 cursor-pointer select-none items-center gap-3 rounded-btn px-3 py-2 text-sm transition-colors duration-150',
                    index === active && !option.disabled ? 'bg-parchment/70 text-navy' : 'text-ink',
                    isSelected && 'font-medium text-navy',
                    option.disabled && 'cursor-not-allowed opacity-45',
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block whitespace-nowrap">{option.label}</span>
                    {option.hint && <span className="mt-0.5 block text-xs font-normal text-muted">{option.hint}</span>}
                  </span>
                  <Check aria-hidden strokeWidth={2} className={cn('size-4 shrink-0 text-gold-ink', !isSelected && 'invisible')} />
                </li>
              )
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
