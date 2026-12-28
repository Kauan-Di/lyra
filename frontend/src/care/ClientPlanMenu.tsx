import { ChevronDown, Plus } from 'lucide-react'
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
import type { PlanSummary } from '../plans/planApi.ts'
import type { PlanTarget } from '../plans/planDraft.ts'

type Props = {
  plans: PlanSummary[]
  hrefOf: (planId: string) => string
  onEdit: (target: PlanTarget) => void
}

export function ClientPlanMenu({ plans, hrefOf, onEdit }: Props) {
  const active = plans.find((plan) => plan.active)
  const activeFirst = [...plans].sort((a, b) => Number(b.active) - Number(a.active))

  if (plans.length === 0) {
    return (
      <Button onClick={() => onEdit({ kind: 'new' })}>
        <Plus aria-hidden />
        Criar plano
      </Button>
    )
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" aria-label={active ? `Planos, ativo: ${active.name}` : 'Planos'} className="min-w-0">
            <span className="max-w-48 truncate">{active?.name ?? 'Planos'}</span>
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
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => onEdit({ kind: 'new' })}>
            <Plus aria-hidden />
            Novo plano
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {active && <Button onClick={() => onEdit({ kind: 'existing', planId: active.id })}>Editar plano</Button>}
    </>
  )
}
