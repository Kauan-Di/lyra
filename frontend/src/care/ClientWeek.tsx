import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'
import { todayIso } from '../diary/dates.ts'
import { DailyMacros } from '../summary/DailyMacros.tsx'
import { datesOf, periodLabel, shiftPeriod, type Period } from '../summary/periods.ts'
import { useAsyncResource } from '../useAsyncResource.ts'
import { ENTER_CLASS } from '../useDirection.ts'
import { useShownResource } from '../useShownResource.ts'
import { fetchFollowUp, type FollowUp } from './careApi.ts'
import { ChosenOptions } from './ChosenOptions.tsx'
import { Deviations } from './Deviations.tsx'
import { adherenceOf } from './followUp.ts'

const PART_CLASS = 'transition-opacity group-aria-busy/week:opacity-60'

type Props = {
  clientId: string
  since: string
  week: Period
  onWeekChange: (week: Period) => void
  children: ReactNode
}

type LoadedWeek = { followUp: FollowUp; week: Period }

function positionOf({ week }: LoadedWeek): string {
  return week.from
}

export function ClientWeek({ clientId, since, week, onWeekChange, children }: Props) {
  const { resource, reload } = useAsyncResource(`follow-up:${clientId}:${week.from}`, async (signal) => ({
    followUp: await fetchFollowUp(clientId, week.from, week.to, signal),
    week,
  }))
  const visible = useShownResource(resource, positionOf)
  const isLoading = resource.status === 'loading'
  const isCurrent = week.to >= todayIso()
  const isFirst = week.from <= since
  const slideClass = cn(PART_CLASS, visible?.direction && ENTER_CLASS[visible.direction])
  const followUp = visible?.data.followUp
  const hasRecords = followUp !== undefined && (followUp.summary.loggedDays > 0 || followUp.changes.length > 0)

  return (
    <div aria-busy={isLoading} className="group/week flex flex-col gap-3">
      <div className="flex items-center gap-1">
        <h2 aria-live="polite" className="flex-1 text-base font-semibold">
          Semana de {periodLabel(week)}
        </h2>
        <Button variant="ghost" size="icon" aria-label="Semana anterior" disabled={isFirst} onClick={() => onWeekChange(shiftPeriod(week, -1))}>
          <ChevronLeft aria-hidden />
        </Button>
        <Button variant="ghost" size="icon" aria-label="Próxima semana" disabled={isCurrent} onClick={() => onWeekChange(shiftPeriod(week, 1))}>
          <ChevronRight aria-hidden />
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section aria-label="Acompanhamento" className="flex flex-col gap-4">
          {isLoading && visible === null && (
            <Spinner className="mx-auto my-10 size-6 text-muted-foreground" aria-label="Carregando a semana do paciente" />
          )}
          {resource.status === 'error' && (
            <>
              <ErrorAlert title="Não foi possível carregar a semana">{resource.message}</ErrorAlert>
              <Button variant="outline" onClick={reload}>
                Tentar de novo
              </Button>
            </>
          )}
          {visible && !hasRecords && (
            <Empty key={visible.key} className={cn('rounded-xl border bg-card', slideClass)}>
              <EmptyHeader>
                <EmptyTitle>Nenhum dia marcado</EmptyTitle>
                <EmptyDescription>O paciente não marcou o que comeu nesta semana.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
          {visible && hasRecords && (
            <div key={visible.key} className={slideClass}>
              <AdherenceCard {...visible.data} />
            </div>
          )}
          {visible && visible.data.followUp.summary.loggedDays > 0 && (
            <div className={cn('flex flex-col gap-4', PART_CLASS)}>
              <DailyMacros summary={visible.data.followUp.summary} period={visible.data.week} />
            </div>
          )}
        </section>
        <div className="flex flex-col gap-4">
          {visible && hasRecords && (
            <div key={visible.key} className={cn('flex flex-col gap-4', slideClass)}>
              <Deviations changes={visible.data.followUp.changes} />
              {visible.data.followUp.chosenOptions.length > 0 && <ChosenOptions chosen={visible.data.followUp.chosenOptions} />}
            </div>
          )}
          {children}
        </div>
      </div>
    </div>
  )
}

function possibleDays(week: Period, since: string): number {
  const today = todayIso()
  return datesOf(week).filter((date) => date >= since && date <= today).length
}

function AdherenceCard({ week, followUp }: LoadedWeek) {
  const adherence = adherenceOf(followUp)

  return (
    <Card className="gap-1 px-5">
      <div className="flex justify-between gap-3 text-muted-foreground">
        <h3>Adesão ao plano</h3>
        <p className="tabular-nums">
          Dias marcados: {followUp.summary.loggedDays} de {possibleDays(week, followUp.since)}
        </p>
      </div>
      <p className="text-3xl font-semibold tracking-tight tabular-nums">{adherence ? `${adherence.percent}%` : 'Sem dados'}</p>
      <p className="text-xs text-muted-foreground tabular-nums">
        {adherence
          ? `${adherence.asPlanned} como no plano · ${adherence.changed} trocados ou ajustados · ${adherence.missed} pulados ou não marcados`
          : 'A adesão conta só os dias já terminados.'}
      </p>
    </Card>
  )
}
