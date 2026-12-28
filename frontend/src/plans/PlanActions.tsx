import { useState } from 'react'
import { Copy, Download } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import type { PlanSummary } from './planApi.ts'

export type PlanActionsProps = {
  plan: PlanSummary
  isBusy: boolean
  onEdit: () => void
  onDuplicate: () => void
  isDownloading: boolean
  onExport: () => void
  onActivate: () => void
  onDelete: () => void
}

export function PlanActions({ plan, isBusy, onEdit, onDuplicate, isDownloading, onExport, onActivate, onDelete }: PlanActionsProps) {
  const [isConfirmingRemoval, setIsConfirmingRemoval] = useState(false)

  return (
    <div className="flex flex-wrap gap-2">
      {plan.managed ? (
        <Button asChild variant="outline">
          <a href={`#plano/${plan.id}`}>Ver</a>
        </Button>
      ) : (
        <Button variant="outline" onClick={onEdit}>
          Editar
        </Button>
      )}
      <Button variant="outline" aria-label={`Duplicar ${plan.name}`} onClick={onDuplicate}>
        <Copy aria-hidden />
        Duplicar
      </Button>
      <Button variant="outline" aria-label={`Exportar ${plan.name}`} disabled={isDownloading} onClick={onExport}>
        <Download aria-hidden />
        Exportar
      </Button>
      {!plan.active && (
        <Button disabled={isBusy} onClick={onActivate}>
          Ativar
        </Button>
      )}
      {!plan.managed && (
        <Button variant="ghost" className="ml-auto text-destructive" disabled={isBusy} onClick={() => setIsConfirmingRemoval(true)}>
          Excluir
        </Button>
      )}
      <DeletePlanDialog plan={plan} isOpen={isConfirmingRemoval} onOpenChange={setIsConfirmingRemoval} onDelete={onDelete} />
    </div>
  )
}

type DeletePlanDialogProps = {
  plan: PlanSummary
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  onDelete: () => void
}

export function DeletePlanDialog({ plan, isOpen, onOpenChange, onDelete }: DeletePlanDialogProps) {
  return (
    <AlertDialog open={isOpen} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir {plan.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            {plan.active
              ? 'Este é o plano ativo. Sem ele, os próximos dias não serão preenchidos e as metas somem de todos os dias até você ativar outro plano. Os dias já registrados não mudam.'
              : 'O plano sai da lista. Os dias já registrados não mudam.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onDelete}>
            Excluir
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
