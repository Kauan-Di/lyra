import { ChevronDown, Plus } from 'lucide-react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Spinner } from '@/components/ui/spinner'
import type { PlanSummary } from '../plans/planApi.ts'
import type { PlanTarget } from '../plans/planDraft.ts'
import type { Resource } from '../useAsyncResource.ts'
import { useIsWide } from '../useIsDesktop.ts'

type Props = {
  resource: Resource<PlanSummary[]>
  reload: () => void
  hrefOf: (planId: string) => string
  onEdit: (target: PlanTarget) => void
}

export function ClientPlanMenu({ resource, reload, hrefOf, onEdit }: Props) {
  const isWide = useIsWide()
  if (resource.status === 'error') {
    return (
      <div className="flex flex-col gap-2">
        <ErrorAlert title="Não foi possível carregar os planos">{resource.message}</ErrorAlert>
        <Button variant="outline" onClick={reload}>
          Tentar de novo
        </Button>
      </div>
    )
  }
  if (resource.status !== 'success') return <Spinner className="size-5 text-muted-foreground" aria-label="Carregando os planos do paciente" />

  const plans = resource.data
  const active = plans.find((plan) => plan.active)
  const activeFirst = [...plans].sort((a, b) => Number(b.active) - Number(a.active))

  if (plans.length === 0 && !isWide) {
    return <p className="text-sm text-muted-foreground">Nenhum plano seu ainda. Para criar ou editar o plano, use o computador.</p>
  }

  if (plans.length === 0) {
    return (
      <div className="flex items-center gap-3">
        <p className="text-sm text-muted-foreground">Nenhum plano seu ainda</p>
        <Button onClick={() => onEdit({ kind: 'new' })}>
          <Plus aria-hidden />
          Criar plano
        </Button>
      </div>
    )
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" aria-label={active ? `Planos, ativo: ${active.name}` : 'Planos, nenhum ativo'} className="min-w-0">
            <span className="max-w-48 truncate">{active?.name ?? 'Nenhum plano ativo'}</span>
            <ChevronDown aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Abrir um plano</DropdownMenuLabel>
          {activeFirst.map((plan) => (
            <DropdownMenuItem key={plan.id} asChild>
              <a href={hrefOf(plan.id)}>
                <span className="min-w-0 flex-1 truncate">{plan.name}</span>
                {plan.active && <Badge>Ativo</Badge>}
              </a>
            </DropdownMenuItem>
          ))}
          {isWide && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => onEdit({ kind: 'new' })}>
                <Plus aria-hidden />
                Novo plano
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {isWide && active && <Button onClick={() => onEdit({ kind: 'existing', planId: active.id })}>Editar plano</Button>}
    </>
  )
}
