import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { ResourceGate } from '@/components/ResourceGate'
import { Card } from '@/components/ui/card'
import { formatFullDate } from '../diary/dates.ts'
import { formatGrams, formatKcal, formatQuantity } from '../foods/formatNutrients.ts'
import { useAsyncResource } from '../useAsyncResource.ts'
import { fetchPlan, type Plan, type PlanItem, type PlanMeal, type PlanSummary } from './planApi.ts'
import { planDayTotals, planItemsTotals } from './planTotals.ts'

type Props = {
  plan: PlanSummary
  path: string
  backHref: string
  backLabel: string
  children: ReactNode
}

export function PlanDetails({ plan: { id, name, active, managed }, path, backHref, backLabel, children }: Props) {
  const { resource: plan, reload } = useAsyncResource(`plan:${id}`, (signal) => fetchPlan(id, signal, path))
  const note = [active && 'Plano ativo', managed && 'escrito pelo nutricionista'].filter(Boolean).join(', ')

  return (
    <>
      <a href={backHref} className="flex items-center gap-1.5 self-start rounded-md text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden />
        {backLabel}
      </a>
      <PageHeader title={name} subtitle={note || undefined}>
        {children}
      </PageHeader>
      <ResourceGate
        resource={plan}
        reload={reload}
        loadingLabel="Carregando o plano"
        errorTitle="Não foi possível abrir o plano"
      >
        {(loaded) => (
          <div className="flex animate-in flex-col gap-5 duration-300 fade-in motion-reduce:animate-none">
            <DayTargets plan={loaded} />
            <div className="columns-1 gap-4 xl:columns-2">
              {loaded.meals.map((meal, index) => (
                <MealView key={index} meal={meal} />
              ))}
            </div>
          </div>
        )}
      </ResourceGate>
    </>
  )
}

function DayTargets({ plan }: { plan: Plan }) {
  const { kcal, protein, carbohydrate, fat } = plan.targets
  const totals = planDayTotals(plan.meals)
  const targets = [
    { label: 'Calorias', value: formatKcal(kcal), note: totals && `As refeições somam ${formatKcal(totals.kcal)}` },
    { label: 'Proteína', value: formatGrams(protein) },
    { label: 'Carboidrato', value: formatGrams(carbohydrate) },
    { label: 'Gordura', value: formatGrams(fat) },
  ]

  return (
    <div className="flex flex-col gap-2">
      <dl aria-label="Metas do dia" className="grid grid-cols-2 gap-3 md:grid-cols-4">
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

function MealView({ meal }: { meal: PlanMeal }) {
  const totals = planItemsTotals(meal.items)
  const otherOptions = meal.otherOptions ?? []

  return (
    <Card className="mb-4 break-inside-avoid gap-2 px-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="truncate text-base font-semibold">{meal.name}</h2>
        <span className="shrink-0 text-muted-foreground tabular-nums">
          {[meal.time?.slice(0, 5), totals && formatKcal(totals.kcal)].filter(Boolean).join(' · ')}
        </span>
      </div>
      {meal.notes && <p className="whitespace-pre-line text-muted-foreground">{meal.notes}</p>}
      {otherOptions.length === 0 ? (
        <ItemList items={meal.items} />
      ) : (
        [{ name: `${meal.optionName} (padrão)`, items: meal.items }, ...otherOptions].map((option) => (
          <section key={option.name} aria-label={option.name} className="flex flex-col border-t pt-3">
            <OptionHeading {...option} />
            <ItemList items={option.items} />
          </section>
        ))
      )}
    </Card>
  )
}

function OptionHeading({ name, items }: { name: string; items: PlanItem[] }) {
  const totals = planItemsTotals(items)

  return (
    <div className="flex items-baseline justify-between gap-3">
      <h3 className="min-w-0 font-semibold">{name}</h3>
      {totals && <span className="shrink-0 text-muted-foreground tabular-nums">{formatKcal(totals.kcal)}</span>}
    </div>
  )
}

function ItemList({ items }: { items: PlanItem[] }) {
  return (
    <ul className="flex flex-col divide-y">
      {items.map((item, index) => (
        <li key={index} className="flex flex-col gap-1 py-2">
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-medium">{item.foodName}</span>
            <span className="shrink-0 font-medium tabular-nums">{formatQuantity(item.quantity, item.measure)}</span>
          </div>
          {item.alternatives.map((alternative, position) => (
            <div key={position} className="flex items-baseline justify-between gap-3 text-xs text-muted-foreground">
              <span>ou {alternative.foodName}</span>
              <span className="shrink-0 tabular-nums">{formatQuantity(alternative.quantity, alternative.measure)}</span>
            </div>
          ))}
        </li>
      ))}
    </ul>
  )
}
