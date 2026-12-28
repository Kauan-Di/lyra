import { ArrowDown, ArrowUp, ChevronDown, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type Props = {
  label: string
  summary: string
  position: number
  count: number
  isOpen: boolean
  onToggle: () => void
  onRename?: () => void
  onMove: (step: -1 | 1) => void
}

export function MealHeader({ label, summary, position, count, isOpen, onToggle, onRename, onMove }: Props) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={onToggle}
        className="flex min-w-0 flex-1 items-center gap-2 rounded-md text-left focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <ChevronDown aria-hidden className={cn('size-4 shrink-0 text-muted-foreground transition-transform', isOpen && 'rotate-180')} />
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-medium">{label}</span>
          <span className="text-xs text-muted-foreground tabular-nums">{summary}</span>
        </span>
      </button>
      {isOpen && onRename && (
        <Button type="button" variant="ghost" size="icon" aria-label={`Editar nome e horário de ${label}`} onClick={onRename}>
          <Pencil aria-hidden />
        </Button>
      )}
      {count > 1 && (
        <>
          <Button type="button" variant="ghost" size="icon" aria-label={`Subir ${label}`} disabled={position === 1} onClick={() => onMove(-1)}>
            <ArrowUp aria-hidden />
          </Button>
          <Button type="button" variant="ghost" size="icon" aria-label={`Descer ${label}`} disabled={position === count} onClick={() => onMove(1)}>
            <ArrowDown aria-hidden />
          </Button>
        </>
      )}
    </div>
  )
}
