import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { ResourceGate } from '@/components/ResourceGate'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { formatFullDate, todayIso } from '../diary/dates.ts'
import type { DiaryEntry } from '../diary/diaryApi.ts'
import { formatKcal, formatQuantity } from '../foods/formatNutrients.ts'
import { datesOf, periodLabel, shiftPeriod, type Period } from '../summary/periods.ts'
import { useAsyncResource } from '../useAsyncResource.ts'
import type { Weight } from '../weight/weightApi.ts'
import { formatChange, formatDate, formatKilograms } from '../weight/weightRules.ts'
import { fetchClientWeights, fetchFollowUp, type FollowUp } from './careApi.ts'

const SHOWN_CHANGES = 5
const SHOWN_WEIGHTS = 6

type Props = {
  clientId: string
  week: Period
  onWeekChange: (week: Period) => void
}

export function ClientWeek({ clientId, week, onWeekChange }: Props) {
  const followUp = useAsyncResource(`follow-up:${clientId}:${week.from}`, (signal) =>
    fetchFollowUp(clientId, week.from, week.to, signal),
  )
  const isCurrent = week.to >= todayIso()
  const isFirst = followUp.resource.status === 'success' && week.from <= followUp.resource.data.since

  return (
    <section aria-label="Acompanhamento" className="flex flex-col gap-3">
      <div className="flex items-center gap-1">
        <h2 className="flex-1 text-base font-semibold">Semana de {periodLabel(week)}</h2>
        <Button variant="ghost" size="icon" aria-label="Semana anterior" disabled={isFirst} onClick={() => onWeekChange(shiftPeriod(week, -1))}>
          <ChevronLeft aria-hidden />
        </Button>
        <Button variant="ghost" size="icon" aria-label="Próxima semana" disabled={isCurrent} onClick={() => onWeekChange(shiftPeriod(week, 1))}>
          <ChevronRight aria-hidden />
        </Button>
      </div>
      <ResourceGate
        resource={followUp.resource}
        reload={followUp.reload}
        loadingLabel="Carregando a semana do paciente"
        errorTitle="Não foi possível carregar a semana"
      >
        {(data) => <Week key={week.from} week={week} followUp={data} />}
      </ResourceGate>
    </section>
  )
}

function possibleDays(week: Period, since: string): number {
  const today = todayIso()
  return datesOf(week).filter((date) => date >= since && date <= today).length
}

function Week({ week, followUp: { since, summary, plannedItems, followedItems, changes } }: { week: Period; followUp: FollowUp }) {
  const figures = [
    {
      label: 'Adesão',
      value: plannedItems === 0 ? 'Sem dados' : `${Math.round((followedItems / plannedItems) * 100)}%`,
      note: plannedItems > 0 && `${followedItems} de ${plannedItems} itens do plano`,
    },
    { label: 'Dias marcados', value: `${summary.loggedDays} de ${possibleDays(week, since)}`, note: `Acompanhando desde ${formatFullDate(since)}` },
    {
      label: 'Média por dia',
      value: summary.loggedDays === 0 ? 'Sem dados' : formatKcal(summary.eatenAverage.kcal),
      note: summary.plannedDays > 0 && `Plano: ${formatKcal(summary.plannedAverage.kcal)}`,
    },
  ]

  return (
    <div className="flex flex-col gap-3">
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {figures.map(({ label, value, note }) => (
          <Card key={label} className="gap-1 px-4">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-2xl font-semibold tracking-tight tabular-nums">{value}</dd>
            {note && <dd className="text-xs text-muted-foreground">{note}</dd>}
          </Card>
        ))}
      </dl>
      <Changes changes={changes} />
    </div>
  )
}

function Changes({ changes }: { changes: DiaryEntry[] }) {
  const [showsAll, setShowsAll] = useState(false)
  const newestFirst = [...changes].reverse()
  const shown = showsAll ? newestFirst : newestFirst.slice(0, SHOWN_CHANGES)

  return (
    <Card className="gap-2 px-4">
      <h3 className="font-semibold">Trocas e itens pulados</h3>
      {changes.length === 0 ? (
        <p className="text-muted-foreground">Nada fora do plano nesta semana.</p>
      ) : (
        <ul aria-label="Trocas e itens pulados" className="flex flex-col divide-y">
          {shown.map((entry) => (
            <li key={entry.id} className="flex flex-col py-2">
              <span className="font-medium">{describe(entry)}</span>
              <span className="text-xs text-muted-foreground first-letter:uppercase">
                {formatDate(entry.date)} · {entry.mealName}
              </span>
            </li>
          ))}
        </ul>
      )}
      {changes.length > SHOWN_CHANGES && (
        <Button variant="ghost" size="sm" aria-expanded={showsAll} onClick={() => setShowsAll(!showsAll)}>
          {showsAll ? 'Ver menos' : `Ver todas (${changes.length})`}
        </Button>
      )}
    </Card>
  )
}

function describe({ origin, foodName, quantity, measure, planned }: DiaryEntry): string {
  const amount = formatQuantity(quantity, measure)
  if (origin === 'SKIPPED') return `Pulou ${planned?.foodName ?? foodName}`
  if (origin === 'SWAPPED') return `Trocou ${planned?.foodName} por ${foodName} (${amount})`
  if (origin === 'EXTRA') return `Comeu fora do plano: ${foodName} (${amount})`
  return `Mudou a quantidade de ${foodName}: ${amount}`
}

export function ClientWeights({ clientId }: { clientId: string }) {
  const weights = useAsyncResource(`client-weights:${clientId}`, (signal) => fetchClientWeights(clientId, signal))

  return (
    <Card className="gap-2 px-4">
      <h2 className="font-semibold">Peso</h2>
      <ResourceGate
        resource={weights.resource}
        reload={weights.reload}
        loadingLabel="Carregando o peso do paciente"
        errorTitle="Não foi possível carregar o peso"
      >
        {(data) => <Weights weights={data} />}
      </ResourceGate>
    </Card>
  )
}

function Weights({ weights }: { weights: Weight[] }) {
  if (weights.length === 0) return <p className="text-muted-foreground">Nenhum peso desde o começo do acompanhamento.</p>
  const latest = weights[weights.length - 1]

  return (
    <>
      <p className="flex items-baseline gap-2">
        <span className="text-2xl font-semibold tracking-tight tabular-nums">{formatKilograms(latest.kilograms)}</span>
        {weights.length > 1 && (
          <span className="text-muted-foreground tabular-nums">
            {formatChange(latest.kilograms - weights[0].kilograms)} kg desde o começo
          </span>
        )}
      </p>
      <ul aria-label="Últimos pesos" className="flex flex-col divide-y">
        {weights
          .slice(-SHOWN_WEIGHTS)
          .reverse()
          .map((weight) => (
            <li key={weight.date} className="flex justify-between gap-3 py-1.5">
              <span className="text-muted-foreground first-letter:uppercase">{formatDate(weight.date)}</span>
              <span className="font-medium tabular-nums">{formatKilograms(weight.kilograms)}</span>
            </li>
          ))}
      </ul>
    </>
  )
}
