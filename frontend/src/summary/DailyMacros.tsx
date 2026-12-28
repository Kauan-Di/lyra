import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { formatDayOfMonth, formatFullDate, formatWeekday } from '../diary/dates.ts'
import type { DiarySummary, Macros, SummaryDay } from '../diary/diaryApi.ts'
import { MacroCard } from '../diary/MacroCard.tsx'
import { formatKcal } from '../foods/formatNutrients.ts'
import { datesOf, includes, type Period } from './periods.ts'

const NO_MACROS: Macros = { kcal: 0, protein: 0, carbohydrate: 0, fat: 0 }

type Props = {
  summary: DiarySummary
  period: Period
  chartClassName?: string
}

export function DailyMacros({ summary, period, chartClassName }: Props) {
  const [picked, setPicked] = useState<string | null>(null)
  const selected = picked && includes(period, picked) ? picked : null
  const selectedDay = summary.days.find((day) => day.date === selected)

  const card = selected
    ? {
        title: formatFullDate(selected),
        eaten: selectedDay?.eaten ?? NO_MACROS,
        target: selectedDay && selectedDay.planned.kcal > 0 ? selectedDay.planned : null,
      }
    : { title: 'Média por dia', eaten: summary.eatenAverage, target: summary.plannedDays > 0 ? summary.plannedAverage : null }

  return (
    <>
      <div key={`${period.from}:${selected}`} className="grid animate-in duration-200 fade-in motion-reduce:animate-none">
        <MacroCard title={card.title} eaten={card.eaten} target={card.target} targetWord="plano" barSuffix={`do plano: ${card.title}`}>
          {selected && !selectedDay?.eaten.kcal && <p className="text-sm text-muted-foreground">Sem registro neste dia.</p>}
        </MacroCard>
      </div>
      <KcalByDay period={period} days={summary.days} selected={selected} onSelect={setPicked} chartClassName={chartClassName} />
    </>
  )
}

type KcalByDayProps = {
  period: Period
  days: SummaryDay[]
  selected: string | null
  onSelect: (date: string | null) => void
  chartClassName?: string
}

function KcalByDay({ period, days, selected, onSelect, chartClassName }: KcalByDayProps) {
  const byDate = new Map(days.map((day) => [day.date, day]))
  const highest = Math.max(1, ...days.flatMap((day) => [day.eaten.kcal, day.planned.kcal]))
  const isWeek = period.kind === 'week'

  function kcalOf(date: string) {
    const day = byDate.get(date)
    return { eaten: day?.eaten.kcal ?? 0, planned: day?.planned.kcal ?? 0 }
  }

  function describe(date: string): string {
    const { eaten, planned } = kcalOf(date)
    return [formatFullDate(date), eaten > 0 ? formatKcal(eaten) : 'sem registro', planned > 0 ? `plano ${formatKcal(planned)}` : null]
      .filter(Boolean)
      .join(', ')
  }

  return (
    <Card className={cn('gap-4 px-5', chartClassName)}>
      <h2 className="text-sm text-muted-foreground">Calorias por dia</h2>
      <ol aria-label="Calorias por dia" className="flex h-(--chart-height,9rem) items-end gap-0.5">
        {datesOf(period).map((date, index) => {
          const { eaten, planned } = kcalOf(date)
          return (
            <li key={index} className="relative flex h-full min-w-0 flex-1">
              <button
                type="button"
                aria-pressed={selected === date}
                onClick={() => onSelect(selected === date ? null : date)}
                className="flex h-full min-w-0 flex-1 flex-col items-center gap-1 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="sr-only">{describe(date)}</span>
                <div
                  aria-hidden
                  className={`relative w-full flex-1 transition-opacity duration-200 motion-reduce:transition-none ${selected && selected !== date ? 'opacity-40' : ''}`}
                >
                  {planned > 0 && (
                    <div
                      className="absolute inset-x-0 border-t border-dashed border-muted-foreground"
                      style={{ bottom: `${(planned / highest) * 100}%` }}
                    />
                  )}
                  <div
                    className="absolute inset-x-0 bottom-0 mx-auto w-full max-w-8 lg:max-w-14 rounded-t-sm origin-bottom bg-primary transition-[height,scale] duration-500 ease-out motion-reduce:transition-none starting:scale-y-0 data-[over=true]:bg-over-target"
                    data-over={planned > 0 && eaten > planned}
                    style={{ height: `${(eaten / highest) * 100}%` }}
                  />
                </div>
                <span aria-hidden className="h-4 text-[0.65rem] text-muted-foreground uppercase">
                  {isWeek ? formatWeekday(date) : index % 7 === 0 ? formatDayOfMonth(date) : ''}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      <p className="text-xs text-muted-foreground">A linha tracejada é o plano de cada dia. Toque em um dia para vê-lo no card de cima e toque de novo para voltar à média.</p>
    </Card>
  )
}
