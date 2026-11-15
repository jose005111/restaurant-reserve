import { Check, ChevronsUpDown, Search } from 'lucide-react'
import { useId, useMemo, useState } from 'react'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { cn } from '@/lib/utils'

export interface SearchableOption {
  value: string
  label: string
}

interface SearchableSelectProps {
  id?: string
  value: string
  onValueChange: (value: string) => void
  options: SearchableOption[]
  placeholder: string
  searchPlaceholder?: string
  disabled?: boolean
  invalid?: boolean
  className?: string
  onBlur?: () => void
}

function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt')
}

export function SearchableSelect({
  id,
  value,
  onValueChange,
  options,
  placeholder,
  searchPlaceholder = 'Pesquisar...',
  disabled,
  invalid,
  className,
  onBlur,
}: SearchableSelectProps) {
  const generatedId = useId()
  const listId = `${id ?? generatedId}-options`
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const selected = options.find((option) => option.value === value)
  const filtered = useMemo(() => {
    const term = normalize(search.trim())
    return term ? options.filter((option) => normalize(option.label).includes(term)) : options
  }, [options, search])

  function choose(nextValue: string) {
    onValueChange(nextValue)
    setOpen(false)
    setSearch('')
    setActiveIndex(0)
    onBlur?.()
  }

  return (
    <Popover
      modal
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        setSearch('')
        setActiveIndex(0)
        if (!nextOpen) onBlur?.()
      }}
    >
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-invalid={invalid || undefined}
          disabled={disabled}
          className={cn(
            'flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-input bg-background px-3 text-left text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50',
            invalid && 'border-destructive',
            className,
          )}
        >
          <span className={cn('truncate', !selected && 'text-muted-foreground')}>
            {selected?.label ?? placeholder}
          </span>
          <ChevronsUpDown className="size-4 shrink-0 opacity-50" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) p-1">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            id={id ? `${id}-search` : undefined}
            autoFocus
            aria-label={searchPlaceholder}
            placeholder={searchPlaceholder}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setActiveIndex(0)
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                setActiveIndex((index) => Math.max(0, Math.min(index + 1, filtered.length - 1)))
              } else if (event.key === 'ArrowUp') {
                event.preventDefault()
                setActiveIndex((index) => Math.max(index - 1, 0))
              } else if (event.key === 'Enter' && filtered[activeIndex]) {
                event.preventDefault()
                choose(filtered[activeIndex].value)
              }
            }}
            className="pl-9"
          />
        </div>
        <div id={listId} role="listbox" className="max-h-60 overflow-y-auto py-1">
          {filtered.length ? filtered.map((option, index) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={option.value === value}
              className={cn(
                'flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm outline-none hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground',
                index === activeIndex && 'bg-accent text-accent-foreground',
              )}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => choose(option.value)}
            >
              <Check className={cn('size-4 shrink-0', option.value !== value && 'opacity-0')} aria-hidden="true" />
              <span className="truncate">{option.label}</span>
            </button>
          )) : (
            <p className="py-6 text-center text-sm text-muted-foreground">Nenhuma opção encontrada.</p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
