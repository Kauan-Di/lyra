import { ErrorAlert } from '@/components/ErrorAlert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'
import { formatFullDate } from '../diary/dates.ts'
import { formatGrams, formatKcal, formatQuantity } from '../foods/formatNutrients.ts'
import { useAsyncResource } from '../useAsyncResource.ts'
import { fetchPlan, type Plan, type PlanSummary } from './planApi.ts'
import { PlanActions, type PlanActionsProps } from './PlanActions.tsx'
import { formFromPlan, type AlternativeDraft, type MealDraft } from './planDraft.ts'
import { dayTotals, mealTotals } from './planTotals.ts'

type Props = {
  plans: PlanSummary[]
  onSelect: (planId: string) => void
  actions: PlanActionsProps
}

export function PlanDetails({ plans, onSelect, actions }: Props) {
  const { id, name, active } = actions.plan
  const { resource: plan, reload } = useAsyncResource(`plan:${id}`, (signal) => fetchPlan(id, signal))
  const meals = plan.status === 'success' ? formFromPlan(plan.data).meals : []

  return (
    <div className="grid grid-cols-[18rem_minmax(0,1fr)] items-start gap-6">
      <div className="sticky top-6 flex flex-col gap-4">
        <Card className="px-2 py-2">
          <ul aria-label="Planos" className="flex flex-col gap-1">
            {plans.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  aria-pressed={item.id === id}
                  onClick={() => onSelect(item.id)}
                  className={cn(
                    'flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring',
                    item.id === id && 'bg-muted font-semibold',
                  )}
                >
                  <span className="truncate">{item.name}</span>
                  {item.active && <Badge>Ativo</Badge>}
                </button>
              </li>
            ))}
          </ul>
        </Card>
        {plan.status === 'success' && <DayTargets plan={plan.data} meals={meals} />}
      </div>
      <section aria-label={name} className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-col gap-3">
          <h2 className="truncate text-xl font-semibold tracking-tight">{name}</h2>
          <PlanActions key={`${id}:${active}`} {...actions} />
        </div>
        {plan.status === 'loading' && <Spinner className="mx-auto my-10 size-6 text-muted-foreground" aria-label="Carregando o plano" />}
        {plan.status === 'error' && (
          <div className="flex flex-col gap-3">
            <ErrorAlert title="Não foi possível abrir o plano">{plan.message}</ErrorAlert>
            <Button variant="outline" onClick={reload}>
              Tentar de novo
            </Button>
          </div>
        )}
        <div className="columns-1 gap-4 xl:columns-2">
          {meals.map((meal) => (
            <MealView key={meal.key} meal={meal} />
          ))}
        </div>
      </section>
    </div>
  )
}

function DayTargets({ plan, meals }: { plan: Plan; meals: MealDraft[] }) {
  const totals = dayTotals(meals)
  const rows = [
    { label: 'Calorias', value: formatKcal(plan.targets.kcal) },
    { label: 'Proteína', value: formatGrams(plan.targets.protein) },
    { label: 'Carboidrato', value: formatGrams(plan.targets.carbohydrate) },
    { label: 'Gordura', value: formatGrams(plan.targets.fat) },
  ]

  return (
    <Card className="gap-3 px-4">
      <h3 className="font-medium">Metas do dia</h3>
      <dl className="flex flex-col gap-2">
        {rows.map(({ label, value }) => (
          <div key={label} className="flex justify-between gap-3">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {totals && <p className="border-t pt-3 text-muted-foreground">As refeições somam {formatKcal(totals.kcal)}</p>}
      {plan.startsOn && (
        <p className="text-muted-foreground">
          Começa em {formatFullDate(plan.startsOn)}
          {plan.endsOn && ` e termina em ${formatFullDate(plan.endsOn)}`}
        </p>
      )}
    </Card>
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
        <h3 className="truncate text-base font-semibold">{meal.name}</h3>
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
              <span className="shrink-0 tabular-nums">{quantityOf(item)}</span>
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
