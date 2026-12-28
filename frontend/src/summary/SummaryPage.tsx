import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Spinner } from '@/components/ui/spinner'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { todayIso } from '../diary/dates.ts'
import { fetchSummary, type DiarySummary } from '../diary/diaryApi.ts'
import { MacroCard } from '../diary/MacroCard.tsx'
import { useAsyncResource } from '../useAsyncResource.ts'
import { ENTER_CLASS } from '../useDirection.ts'
import { useShownResource } from '../useShownResource.ts'
import { DailyMacros } from './DailyMacros.tsx'
import { datesOf, includes, isPeriodKind, periodLabel, periodOf, shiftPeriod, type Period } from './periods.ts'

type LoadedSummary = { totals: DiarySummary; period: Period }

function positionOf({ period }: LoadedSummary): string {
  return `${period.kind === 'week' ? 0 : 1}:${period.from}`
}

export function SummaryPage() {
  const [period, setPeriod] = useState<Period>(() => periodOf('week', todayIso()))
  const { resource: summary, reload } = useAsyncResource(`summary:${period.from}:${period.to}`, async (signal) => ({
    totals: await fetchSummary(period.from, period.to, signal),
    period,
  }))
  const isCurrent = includes(period, todayIso())
  const visible = useShownResource(summary, positionOf)
  const isLoading = summary.status === 'loading'

  function changeKind(kind: string) {
    if (isPeriodKind(kind)) setPeriod(periodOf(kind, isCurrent ? todayIso() : period.from))
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 lg:max-w-6xl">
      <PageHeader title="Resumo" subtitle={<span className="hidden md:inline">O que você comeu comparado com o plano.</span>} />
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <Tabs value={period.kind} onValueChange={changeKind} className="lg:w-72">
          <TabsList aria-label="Período" className="w-full">
            <TabsTrigger value="week">Semana</TabsTrigger>
            <TabsTrigger value="month">Mês</TabsTrigger>
          </TabsList>
        </Tabs>
        <nav aria-label="Períodos" className="glass flex items-center gap-1 rounded-2xl p-1.5 lg:w-80">
          <Button variant="ghost" size="icon-lg" className="shrink-0 rounded-xl" onClick={() => setPeriod(shiftPeriod(period, -1))}>
            <ChevronLeft aria-hidden />
            <span className="sr-only">Período anterior</span>
          </Button>
          <p aria-live="polite" className="flex-1 text-center font-medium">
            {periodLabel(period)}
          </p>
          <Button
            variant="ghost"
            size="icon-lg"
            className="shrink-0 rounded-xl"
            disabled={isCurrent}
            onClick={() => setPeriod(shiftPeriod(period, 1))}
          >
            <ChevronRight aria-hidden />
            <span className="sr-only">Próximo período</span>
          </Button>
        </nav>
      </div>
      {isLoading && visible === null && <Spinner className="mx-auto my-8 size-6 text-muted-foreground" aria-label="Carregando o resumo" />}
      {summary.status === 'error' && (
        <div className="flex flex-col gap-2">
          <ErrorAlert title="Não foi possível carregar o resumo">{summary.message}</ErrorAlert>
          <Button variant="outline" onClick={reload}>
            Tentar de novo
          </Button>
        </div>
      )}
      {visible && (
        <div
          key={visible.key}
          aria-busy={isLoading}
          inert={isLoading}
          className={`grid grid-cols-1 gap-6 transition-opacity lg:grid-cols-2 aria-busy:opacity-60 ${visible.direction ? ENTER_CLASS[visible.direction] : ''}`}
        >
          <SummaryContent summary={visible.data.totals} period={visible.data.period} />
        </div>
      )}
    </div>
  )
}

function SummaryContent({ summary, period }: { summary: DiarySummary; period: Period }) {
  const dayCount = datesOf(period).length

  if (summary.loggedDays === 0) {
    return (
      <Empty className="rounded-xl border bg-card lg:col-span-2">
        <EmptyHeader>
          <EmptyTitle>Nenhum dia registrado</EmptyTitle>
          <EmptyDescription>Marque o que comeu na aba Hoje e o resumo deste período aparece aqui.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <>
      <p className="text-sm text-muted-foreground lg:col-span-2">
        {summary.loggedDays} de {dayCount} {dayCount === 1 ? 'dia registrado' : 'dias registrados'}
      </p>
      <DailyMacros summary={summary} period={period} chartClassName="lg:order-last lg:col-span-2 lg:[--chart-height:16rem]" />
      <MacroCard
        title="Total do período"
        eaten={summary.eatenTotal}
        target={summary.plannedDays === summary.loggedDays ? summary.plannedTotal : null}
        targetWord="plano"
        barSuffix="do plano: Total do período"
      >
        {summary.plannedDays > 0 && summary.plannedDays < summary.loggedDays && (
          <p className="text-sm text-muted-foreground">Sem comparação com o plano: há dias registrados sem plano.</p>
        )}
      </MacroCard>
    </>
  )
}
