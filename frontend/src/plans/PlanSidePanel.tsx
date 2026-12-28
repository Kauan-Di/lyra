import type { ReactNode } from 'react'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { RollingNumber } from '@/components/RollingNumber'
import { formatDecimal, type MacroValues } from '../foods/formatNutrients.ts'
import { parseNumber } from '../numbers.ts'

type Targets = Record<keyof MacroValues, number | null>

const ROWS: { key: keyof MacroValues; name: string; field: string; unit: string }[] = [
  { key: 'kcal', name: 'Calorias', field: 'Calorias (kcal)', unit: 'kcal' },
  { key: 'protein', name: 'Proteína', field: 'Proteína (g)', unit: 'g' },
  { key: 'carbohydrate', name: 'Carboidrato', field: 'Carboidrato (g)', unit: 'g' },
  { key: 'fat', name: 'Gordura', field: 'Gordura (g)', unit: 'g' },
]

type Props = {
  totals: MacroValues | null
  targets: Targets
  problems: string[]
  onTargetChange: (key: keyof MacroValues, value: number | null) => void
  children: ReactNode
}

export function PlanSidePanel({ totals, targets, problems, onTargetChange, children }: Props) {
  return (
    <Card className="sticky top-4 max-h-[calc(100dvh-2rem)] gap-4 overflow-y-auto px-4">
      <h3 className="font-semibold">Resumo do dia</h3>
      {ROWS.map(({ key, name, field, unit }) => (
        <TargetRow
          key={key}
          id={`target-${key}`}
          name={name}
          field={field}
          unit={unit}
          total={totals && totals[key]}
          target={targets[key]}
          isMissing={problems.length > 0 && targets[key] === null}
          onChange={(value) => onTargetChange(key, value)}
        />
      ))}
      <div aria-live="polite">
        {problems.length > 0 && (
          <ul aria-label="O que falta" className="flex animate-in fade-in slide-in-from-top-2 duration-200 motion-reduce:animate-none flex-col gap-1 text-sm text-destructive">
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        )}
      </div>
      {children}
    </Card>
  )
}

type TargetRowProps = {
  id: string
  name: string
  field: string
  unit: string
  total: number | null
  target: number | null
  isMissing: boolean
  onChange: (value: number | null) => void
}

function TargetRow({ id, name, field, unit, total, target, isMissing, onChange }: TargetRowProps) {
  const isOver = total !== null && target !== null && total > target
  const percent = total !== null && target ? Math.min(100, (total / target) * 100) : 0
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm tabular-nums">
          {name}
          {total !== null && (
            <span className={isOver ? 'block text-over-target' : 'block text-muted-foreground'}>
              <RollingNumber value={total} text={`${formatDecimal(total)} ${unit}`} />
            </span>
          )}
        </p>
        <label htmlFor={id} className="flex items-center gap-1.5 text-xs text-muted-foreground">
          meta
          <Input
            id={id}
            aria-label={field}
            aria-invalid={isMissing}
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            className="w-24 text-right"
            value={target ?? ''}
            onChange={(event) => onChange(parseNumber(event.target.value))}
          />
        </label>
      </div>
      <Progress
        aria-label={`${name} em relação à meta`}
        value={percent}
        indicatorClassName={isOver ? 'bg-over-target motion-reduce:transition-none' : 'motion-reduce:transition-none'}
      />
    </div>
  )
}
