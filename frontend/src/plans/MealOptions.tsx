import { useState } from 'react'
import { Star, Trash2 } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { formatMacroDifference, formatMacroValues } from '../foods/formatNutrients.ts'
import { makeDefaultOption, MAX_OPTION_NAME_LENGTH, optionLabel, removeOption, type OptionDraft } from './planDraft.ts'
import { draftTotals } from './planTotals.ts'

type Props = {
  mealLabel: string
  options: OptionDraft[]
  opened: OptionDraft
  onOpen: (key: number) => void
  onChange: (update: (options: OptionDraft[]) => OptionDraft[]) => void
}

export function MealOptions({ mealLabel, options, opened, onOpen, onChange }: Props) {
  const [isConfirmingRemoval, setIsConfirmingRemoval] = useState(false)
  const index = options.indexOf(opened)
  const label = optionLabel(opened, index)
  const isDefault = index === 0
  const totals = draftTotals(opened.items)
  const defaultTotals = draftTotals(options[0].items)

  return (
    <div className="flex flex-col gap-3">
      <ToggleGroup
        type="single"
        variant="outline"
        aria-label={`Opções de ${mealLabel}`}
        className="w-full flex-wrap"
        value={String(opened.key)}
        onValueChange={(key) => key && onOpen(Number(key))}
      >
        {options.map((option, position) => (
          <ToggleGroupItem
            key={option.key}
            value={String(option.key)}
            className="h-auto min-h-10 max-w-full shrink px-3 py-1.5 text-left whitespace-normal data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground md:min-h-8"
          >
            {optionLabel(option, position)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <Field>
        <FieldLabel htmlFor={`option-name-${opened.key}`}>Nome da opção {index + 1}</FieldLabel>
        <Input
          key={opened.key}
          id={`option-name-${opened.key}`}
          placeholder="Ex.: Com feijão"
          maxLength={MAX_OPTION_NAME_LENGTH}
          autoFocus={opened.name === ''}
          value={opened.name}
          onChange={(event) => {
            const name = event.target.value
            onChange((current) => current.map((option) => (option.key === opened.key ? { ...option, name } : option)))
          }}
        />
      </Field>
      {totals && (
        <div role="status" aria-label={`Soma de ${label}`} className="text-xs text-muted-foreground tabular-nums">
          <p>{formatMacroValues(totals)}</p>
          {!isDefault && defaultTotals && (
            <p>
              Diferença para {optionLabel(options[0], 0)}: {formatMacroDifference(totals, defaultTotals)}
            </p>
          )}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {isDefault ? (
          <p className="text-xs text-muted-foreground">Opção padrão: o dia abre com ela.</p>
        ) : (
          <Button type="button" variant="ghost" onClick={() => onChange((current) => makeDefaultOption(current, opened.key))}>
            <Star aria-hidden />
            Tornar padrão
          </Button>
        )}
        <Button type="button" variant="ghost" className="ml-auto text-destructive" onClick={() => setIsConfirmingRemoval(true)}>
          <Trash2 aria-hidden />
          Remover opção
        </Button>
      </div>
      <AlertDialog open={isConfirmingRemoval} onOpenChange={setIsConfirmingRemoval}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover {label}?</AlertDialogTitle>
            <AlertDialogDescription>Os alimentos e as substituições desta opção saem de {mealLabel}.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => onChange((current) => removeOption(current, opened.key))}>
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
