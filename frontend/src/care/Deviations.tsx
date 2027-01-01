import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import type { DiaryEntry } from '../diary/diaryApi.ts'
import { DaysRow } from './DaysRow.tsx'
import { groupDeviations } from './followUp.ts'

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
            <DaysRow key={deviation.key} group={deviation} />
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
