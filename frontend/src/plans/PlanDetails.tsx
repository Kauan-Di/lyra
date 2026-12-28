import { useState } from 'react'
import { ArrowLeft, ChevronDown, Copy, Download, Ellipsis, Replace, Trash2 } from 'lucide-react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { PageHeader } from '@/components/PageHeader'
import { Reveal } from '@/components/Reveal'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'
import { formatFullDate } from '../diary/dates.ts'
import { formatGrams, formatKcal, formatQuantity } from '../foods/formatNutrients.ts'
import { useAsyncResource } from '../useAsyncResource.ts'
import { DeletePlanDialog, type PlanActionsProps } from './PlanActions.tsx'
import { fetchPlan, type Plan } from './planApi.ts'
import { formFromPlan, type AlternativeDraft, type ItemDraft, type MealDraft } from './planDraft.ts'
import { dayTotals, mealTotals } from './planTotals.ts'

export function PlanDetails(actions: PlanActionsProps) {
  const { id, name, active } = actions.plan
  const { resource: plan, reload } = useAsyncResource(`plan:${id}`, (signal) => fetchPlan(id, signal))
  const meals = plan.status === 'success' ? formFromPlan(plan.data).meals : []

  return (
    <>
      <a href="#plano" className="flex items-center gap-1.5 self-start rounded-md text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden />
        Planos
      </a>
      <PageHeader title={name} subtitle={active ? 'Plano ativo' : undefined}>
        {!active && (
          <Button disabled={actions.isBusy} onClick={actions.onActivate}>
            Ativar
          </Button>
        )}
        <Button variant="outline" onClick={actions.onEdit}>
          Editar
        </Button>
        <PlanMenu {...actions} />
      </PageHeader>
      {plan.status === 'loading' && <Spinner className="mx-auto my-10 size-6 text-muted-foreground" aria-label="Carregando o plano" />}
      {plan.status === 'error' && (
        <div className="flex flex-col gap-3">
          <ErrorAlert title="Não foi possível abrir o plano">{plan.message}</ErrorAlert>
          <Button variant="outline" onClick={reload}>
            Tentar de novo
          </Button>
        </div>
      )}
      {plan.status === 'success' && (
        <>
          <DayTargets plan={plan.data} meals={meals} />
          {meals.length > 0 && (
            <Card className="gap-0 divide-y py-0">
              {meals.map((meal) => (
                <MealRow key={meal.key} meal={meal} />
              ))}
            </Card>
          )}
        </>
      )}
    </>
  )
}

function PlanMenu({ plan, isBusy, onDuplicate, isDownloading, onExport, onDelete }: PlanActionsProps) {
  const [isConfirmingRemoval, setIsConfirmingRemoval] = useState(false)

  return (
    <>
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
          <DropdownMenuItem variant="destructive" disabled={isBusy} onSelect={() => setIsConfirmingRemoval(true)}>
            <Trash2 aria-hidden />
            Excluir
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DeletePlanDialog plan={plan} isOpen={isConfirmingRemoval} onOpenChange={setIsConfirmingRemoval} onDelete={onDelete} />
    </>
  )
}

function DayTargets({ plan, meals }: { plan: Plan; meals: MealDraft[] }) {
  const { kcal, protein, carbohydrate, fat } = plan.targets
  const totals = dayTotals(meals)

  return (
    <div className="flex flex-col gap-1 text-sm text-muted-foreground tabular-nums">
      <p>
        Meta: {formatKcal(kcal)} · {formatGrams(protein)} proteína · {formatGrams(carbohydrate)} carboidrato · {formatGrams(fat)} gordura
      </p>
      {totals && <p>As refeições somam {formatKcal(totals.kcal)}</p>}
      {plan.startsOn && (
        <p>
          Começa em {formatFullDate(plan.startsOn)}
          {plan.endsOn && ` e termina em ${formatFullDate(plan.endsOn)}`}
        </p>
      )}
    </div>
  )
}

function quantityOf({ amount, unit, measure }: AlternativeDraft): string {
  return formatQuantity({ amount: amount ?? 0, unit }, measure)
}

function Chevron({ isOpen }: { isOpen: boolean }) {
  return <ChevronDown aria-hidden className={cn('size-4 shrink-0 text-muted-foreground transition-transform', isOpen && 'rotate-180')} />
}

function MealRow({ meal }: { meal: MealDraft }) {
  const [isOpen, setIsOpen] = useState(false)
  const totals = mealTotals(meal)

  return (
    <div>
      <h2>
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          className="flex w-full items-center gap-3 px-4 py-4 text-left outline-none hover:bg-muted focus-visible:bg-muted"
        >
          <Chevron isOpen={isOpen} />
          <span className="flex-1 truncate text-base font-semibold">{meal.name}</span>
          <span className="shrink-0 text-muted-foreground tabular-nums">
            {[meal.time, totals && formatKcal(totals.kcal)].filter(Boolean).join(' · ')}
          </span>
        </button>
      </h2>
      <Reveal open={isOpen}>
        <div className="flex flex-col gap-2 pr-4 pb-3 pl-11">
          {meal.notes && <p className="whitespace-pre-line text-muted-foreground">{meal.notes}</p>}
          <ul className="flex flex-col">
            {meal.items.map((item) => (
              <FoodRow key={item.key} item={item} />
            ))}
          </ul>
        </div>
      </Reveal>
    </div>
  )
}

function FoodRow({ item }: { item: ItemDraft }) {
  const [isOpen, setIsOpen] = useState(false)
  const count = item.alternatives.length

  return (
    <li className="flex flex-col py-1.5">
      <div className="flex items-center gap-3">
        <span className="min-w-0 truncate">{item.foodName}</span>
        {count > 0 && (
          <Badge asChild variant="secondary" className="cursor-pointer text-muted-foreground">
            <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
              <Replace aria-hidden />
              {count === 1 ? '1 troca' : `${count} trocas`}
            </button>
          </Badge>
        )}
        <span className="ml-auto shrink-0 font-medium tabular-nums">{quantityOf(item)}</span>
      </div>
      {count > 0 && (
        <Reveal open={isOpen}>
          <ul aria-label={`Substituições de ${item.foodName}`} className="flex flex-col gap-1 pt-1.5 text-muted-foreground">
            {item.alternatives.map((alternative) => (
              <li key={alternative.key} className="flex justify-between gap-3">
                <span>ou {alternative.foodName}</span>
                <span className="shrink-0 tabular-nums">{quantityOf(alternative)}</span>
              </li>
            ))}
          </ul>
        </Reveal>
      )}
    </li>
  )
}
