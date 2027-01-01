import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Reveal } from '@/components/Reveal'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { formatWeekday } from '../diary/dates.ts'
import type { DiaryEntry } from '../diary/diaryApi.ts'
import { formatShortDate } from '../weight/weightRules.ts'
import { groupDeviations, type Deviation, type DeviationDay } from './followUp.ts'

const SHOWN_DEVIATIONS = 5

export function Deviations({ changes }: { changes: DiaryEntry[] }) {
  const [showsAll, setShowsAll] = useState(false)
  const deviations = groupDeviations(changes)
  const shown = showsAll ? deviations : deviations.slice(0, SHOWN_DEVIATIONS)

  return (
    <Card className="gap-1 px-5">
      <h3 className="text-muted-foreground">O que mais saiu do plano</h3>
      {deviations.length === 0 ? (
        <p>Nada fora do plano nesta semana.</p>
      ) : (
        <ul aria-label="O que mais saiu do plano" className="flex flex-col divide-y">
          {shown.map((deviation) => (
            <DeviationRow key={deviation.key} deviation={deviation} />
          ))}
        </ul>
      )}
      {deviations.length > SHOWN_DEVIATIONS && (
        <Button variant="ghost" size="sm" aria-expanded={showsAll} onClick={() => setShowsAll(!showsAll)}>
          {showsAll ? 'Ver menos' : `Ver todos (${deviations.length})`}
        </Button>
      )}
    </Card>
  )
}

export function DeviationRow({ deviation: { title, detail, days } }: { deviation: Deviation }) {
  const [open, setOpen] = useState(false)

  return (
    <li className="py-1">
      <Collapsible open={open} onOpenChange={setOpen}>
        <CollapsibleTrigger className="group -mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="font-medium">{title}</span>
            <span className="text-xs text-muted-foreground tabular-nums">{detail}</span>
          </span>
          <span className="font-semibold tabular-nums">{days.length}x</span>
          <ChevronDown
            aria-hidden
            className="size-4 shrink-0 text-muted-foreground transition-transform duration-300 group-data-[state=open]:rotate-180"
          />
        </CollapsibleTrigger>
        <CollapsibleContent forceMount>
          <Reveal open={open}>
            <DeviationDays title={title} days={days} />
          </Reveal>
        </CollapsibleContent>
      </Collapsible>
    </li>
  )
}

function DeviationDays({ title, days }: { title: string; days: DeviationDay[] }) {
  return (
    <ul aria-label={`Dias de ${title}`} className="mt-1 mb-2 flex flex-col gap-2 rounded-lg bg-muted/50 px-3 py-2.5 text-xs tabular-nums">
      {days.map(({ id, date, amount, difference }) => (
        <li key={id} className="flex items-baseline gap-3">
          <span className="flex-1 text-muted-foreground">
            <span className="inline-block first-letter:uppercase">{formatWeekday(date)}</span>, {formatShortDate(date)}
          </span>
          {difference && <span className="text-muted-foreground">{difference}</span>}
          <span className="min-w-12 text-right font-medium">{amount}</span>
        </li>
      ))}
    </ul>
  )
}
