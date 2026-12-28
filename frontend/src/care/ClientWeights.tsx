import { useState, type PointerEvent } from 'react'
import { ResourceGate } from '@/components/ResourceGate'
import { Card } from '@/components/ui/card'
import { useAsyncResource } from '../useAsyncResource.ts'
import type { Weight } from '../weight/weightApi.ts'
import { formatChange, formatKilograms, formatShortDate } from '../weight/weightRules.ts'
import { fetchClientWeights } from './careApi.ts'
import { changeSinceFirstWeek, closestTo, placeOnChart, trendOf, type PlacedPoint, type TrendPoint } from './weightTrend.ts'

export function ClientWeights({ clientId }: { clientId: string }) {
  const weights = useAsyncResource(`client-weights:${clientId}`, (signal) => fetchClientWeights(clientId, signal))

  return (
    <Card className="gap-3 px-5">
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

function roundToTenth(kilograms: number): number {
  return Math.round(kilograms * 10) / 10
}

function Weights({ weights }: { weights: Weight[] }) {
  if (weights.length === 0) {
    return (
      <>
        <h2 className="text-muted-foreground">Peso</h2>
        <p>Nenhum peso desde o começo do acompanhamento.</p>
      </>
    )
  }

  const trend = trendOf(weights)
  const first = trend[0]
  const latest = trend[trend.length - 1]
  const hasTrend = trend.length > 1
  const change = changeSinceFirstWeek(trend)

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-muted-foreground">{hasTrend ? 'Peso, média de 7 dias' : 'Peso'}</h2>
          <p className="text-3xl font-semibold tracking-tight tabular-nums">{formatKilograms(roundToTenth(latest.average))}</p>
        </div>
        <div className="text-right tabular-nums">
          {change !== null && <p className="text-base font-semibold">{formatChange(roundToTenth(change))} kg</p>}
          <p className="text-xs text-muted-foreground">
            {change !== null ? 'desde a primeira semana' : `desde ${formatShortDate(first.date)}`}
          </p>
        </div>
      </div>
      {hasTrend && <WeightTrend trend={trend} />}
    </>
  )
}

function WeightTrend({ trend }: { trend: TrendPoint[] }) {
  const [pointedDate, setPointedDate] = useState<string | null>(null)
  const points = placeOnChart(trend)
  const latest = points[points.length - 1]
  const pointed = points.find((point) => point.date === pointedDate)
  const marked = pointed ?? latest
  const line = points.map((point) => `${point.left},${point.averageTop}`).join(' ')

  function point(event: PointerEvent<HTMLDivElement>) {
    const { left, width } = event.currentTarget.getBoundingClientRect()
    setPointedDate(closestTo(((event.clientX - left) / width) * 100, points).date)
  }

  function leave(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse') setPointedDate(null)
  }

  return (
    <div className="flex flex-col gap-2">
      <ul aria-label="Pesos" className="sr-only">
        {points.map(({ date, kilograms }) => (
          <li key={date}>
            {formatShortDate(date)}: {formatKilograms(kilograms)}
          </li>
        ))}
      </ul>
      <div aria-hidden data-testid="weight-chart" className="touch-pan-y py-1.5" onPointerDown={point} onPointerMove={point} onPointerLeave={leave}>
        <div className="relative h-24">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
            <polygon points={`0,106 ${line} 100,106`} className="fill-primary/5" />
            <polyline
              points={line}
              fill="none"
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
              strokeLinecap="round"
              className="stroke-primary stroke-[2.5]"
            />
          </svg>
          {pointed && <span className="absolute -inset-y-1.5 w-px -translate-x-1/2 bg-border" style={{ left: `${pointed.left}%` }} />}
          {points.map(({ date, left, weightTop }) => (
            <span
              key={date}
              className="absolute size-1.5 -translate-1/2 rounded-full bg-primary/35 data-[pointed=true]:bg-primary"
              data-pointed={date === pointed?.date}
              style={{ left: `${left}%`, top: `${weightTop}%` }}
            />
          ))}
          <span
            className="absolute size-2.5 -translate-1/2 rounded-full bg-primary ring-4 ring-card"
            style={{ left: `${marked.left}%`, top: `${marked.averageTop}%` }}
          />
          {pointed && <DayValues point={pointed} />}
        </div>
      </div>
      <div aria-hidden className="flex justify-between gap-3 text-xs text-muted-foreground tabular-nums">
        <span>{formatShortDate(points[0].date)}</span>
        <span className="flex flex-wrap justify-center gap-x-4">
          <span className="flex items-center gap-1.5">
            <WeightMark />
            Peso do dia
          </span>
          <span className="flex items-center gap-1.5">
            <AverageMark />
            Média de 7 dias
          </span>
        </span>
        <span>{formatShortDate(latest.date)}</span>
      </div>
    </div>
  )
}

function WeightMark() {
  return <span className="size-1.5 rounded-full bg-primary/35" />
}

function AverageMark() {
  return <span className="h-0.5 w-3 rounded-full bg-primary" />
}

function DayValues({ point }: { point: PlacedPoint }) {
  const isOnTheRight = point.left > 50

  return (
    <div
      className="pointer-events-none absolute top-1/2 z-10 flex w-36 -translate-y-1/2 flex-col gap-1 rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md"
      style={isOnTheRight ? { right: `calc(${100 - point.left}% + 0.75rem)` } : { left: `calc(${point.left}% + 0.75rem)` }}
    >
      <p className="text-muted-foreground">{formatShortDate(point.date)}</p>
      <p className="flex items-center gap-2">
        <span className="flex w-3 justify-center">
          <WeightMark />
        </span>
        <span className="flex-1">Peso</span>
        <span className="font-semibold tabular-nums">{formatKilograms(point.kilograms)}</span>
      </p>
      <p className="flex items-center gap-2">
        <AverageMark />
        <span className="flex-1">Média</span>
        <span className="font-semibold tabular-nums">{formatKilograms(roundToTenth(point.average))}</span>
      </p>
    </div>
  )
}
