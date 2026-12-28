import { useState } from 'react'
import { Copy, Download, Ellipsis, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { DeletePlanDialog, type PlanActionsProps } from './PlanActions.tsx'

export function OwnPlanButtons({ plan, isBusy, onEdit, onDuplicate, isDownloading, onExport, onActivate, onDelete }: PlanActionsProps) {
  const [isConfirmingRemoval, setIsConfirmingRemoval] = useState(false)

  return (
    <>
      {!plan.active && (
        <Button disabled={isBusy} onClick={onActivate}>
          Ativar
        </Button>
      )}
      {!plan.managed && (
        <Button variant="outline" onClick={onEdit}>
          Editar
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" aria-label="Mais ações">
            <Ellipsis aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onSelect={onDuplicate}>
            <Copy aria-hidden />
            Duplicar
          </DropdownMenuItem>
          <DropdownMenuItem disabled={isDownloading} onSelect={onExport}>
            <Download aria-hidden />
            Exportar
          </DropdownMenuItem>
          {!plan.managed && (
            <DropdownMenuItem variant="destructive" disabled={isBusy} onSelect={() => setIsConfirmingRemoval(true)}>
              <Trash2 aria-hidden />
              Excluir
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <DeletePlanDialog plan={plan} isOpen={isConfirmingRemoval} onOpenChange={setIsConfirmingRemoval} onDelete={onDelete} />
    </>
  )
}
