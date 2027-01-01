import { Card } from '@/components/ui/card'
import type { ChosenOption } from './careApi.ts'
import { DeviationRow } from './Deviations.tsx'
import { groupOptions } from './followUp.ts'

export function ChosenOptions({ chosen }: { chosen: ChosenOption[] }) {
  return (
    <Card className="gap-1 px-5">
      <h3 className="text-muted-foreground">Opções escolhidas</h3>
      <ul aria-label="Opções escolhidas" className="flex flex-col divide-y">
        {groupOptions(chosen).map((option) => (
          <DeviationRow key={option.key} deviation={option} />
        ))}
      </ul>
    </Card>
  )
}
