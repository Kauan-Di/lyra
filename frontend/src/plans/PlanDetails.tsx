import { useState } from 'react'
import { ArrowLeft, Copy, Download, Ellipsis, Trash2 } from 'lucide-react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Spinner } from '@/components/ui/spinner'
import { formatFullDate } from '../diary/dates.ts'
import { formatGrams, formatKcal, formatQuantity } from '../foods/formatNutrients.ts'
import { useAsyncResource } from '../useAsyncResource.ts'
import { DeletePlanDialog, type PlanActionsProps } from './PlanActions.tsx'
import { fetchPlan, type Plan } from './planApi.ts'
import { formFromPlan, type AlternativeDraft, type MealDraft } from './planDraft.ts'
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
        <div className="flex animate-in flex-col gap-5 duration-300 fade-in motion-reduce:animate-none">
          <DayTargets plan={plan.data} meals={meals} />
          <div className="columns-1 gap-4 xl:columns-2">
            {meals.map((meal) => (
              <MealView key={meal.key} meal={meal} />
            ))}
          </div>
        </div>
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
  const targets = [
    { label: 'Calorias', value: formatKcal(kcal), note: totals && `As refeições somam ${formatKcal(totals.kcal)}` },
    { label: 'Proteína', value: formatGrams(protein) },
    { label: 'Carboidrato', value: formatGrams(carbohydrate) },
    { label: 'Gordura', value: formatGrams(fat) },
  ]

  return (
    <div className="flex flex-col gap-2">
      <dl aria-label="Metas do dia" className="grid grid-cols-4 gap-3">
        {targets.map(({ label, value, note }) => (
          <Card key={label} className="gap-1 px-4">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-2xl font-semibold tracking-tight tabular-nums">{value}</dd>
            {note && <dd className="text-xs text-muted-foreground tabular-nums">{note}</dd>}
          </Card>
        ))}
      </dl>
      {plan.startsOn && (
        <p className="text-sm text-muted-foreground">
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

function MealView({ meal }: { meal: MealDraft }) {
  const totals = mealTotals(meal)

  return (
    <Card className="mb-4 break-inside-avoid gap-2 px-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="truncate text-base font-semibold">{meal.name}</h2>
        <span className="shrink-0 text-muted-foreground tabular-nums">
          {[meal.time, totals && formatKcal(totals.kcal)].filter(Boolean).join(' · ')}
        </span>
      </div>
      {meal.notes && <p className="whitespace-pre-line text-muted-foreground">{meal.notes}</p>}
      <ul className="flex flex-col divide-y">
        {meal.items.map((item) => (
          <li key={item.key} className="flex flex-col gap-1 py-2">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-medium">{item.foodName}</span>
              <span className="shrink-0 font-medium tabular-nums">{quantityOf(item)}</span>
            </div>
            {item.alternatives.map((alternative) => (
              <div key={alternative.key} className="flex items-baseline justify-between gap-3 text-xs text-muted-foreground">
                <span>ou {alternative.foodName}</span>
                <span className="shrink-0 tabular-nums">{quantityOf(alternative)}</span>
              </div>
            ))}
          </li>
        ))}
      </ul>
    </Card>
  )
}
