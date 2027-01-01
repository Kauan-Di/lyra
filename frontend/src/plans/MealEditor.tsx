import { useState } from 'react'
import { Copy, CopyPlus, NotebookPen, Trash2 } from 'lucide-react'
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
import { Reveal } from '@/components/Reveal'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { formatKcal } from '../foods/formatNutrients.ts'
import { MealHeader } from './MealHeader.tsx'
import { MealOptions } from './MealOptions.tsx'
import { OptionItems } from './OptionItems.tsx'
import { MAX_MEAL_OPTIONS, newOptionFrom, type ItemDraft, type MealDraft, type OptionDraft } from './planDraft.ts'
import { mealTotals } from './planTotals.ts'
import { TimeSelect } from './TimeSelect.tsx'
import { cn } from '@/lib/utils'
import { useIsWide } from '../useIsDesktop.ts'

type Props = {
  meal: MealDraft
  position: number
  count: number
  onChange: (update: (meal: MealDraft) => MealDraft) => void
  onRemove: () => void
  onDuplicate: () => void
  onMove: (step: -1 | 1) => void
  sharedFoodsOnly: boolean
}

const ENTER = 'lg:animate-in lg:fade-in lg:slide-in-from-top-2 lg:duration-200 motion-reduce:animate-none'

export function MealEditor({ meal, position, count, onChange, onRemove, onDuplicate, onMove, sharedFoodsOnly }: Props) {
  const hasFood = meal.options.some((option) => option.items.length > 0)
  const [isOpen, setIsOpen] = useState(() => count === 1 || !hasFood)
  const [openedKey, setOpenedKey] = useState(meal.options[0].key)
  const opened = meal.options.find((option) => option.key === openedKey) ?? meal.options[0]
  const hasOptions = meal.options.length > 1
  const [isConfirmingRemoval, setIsConfirmingRemoval] = useState(false)
  const isWide = useIsWide()
  const [isRenaming, setIsRenaming] = useState(() => meal.name.trim() === '')
  const [isNoting, setIsNoting] = useState(false)
  const showsName = !isWide || isRenaming
  const showsNotes = !isWide || isNoting || meal.notes !== ''
  const label = meal.name.trim() || `Refeição ${position}`
  const totals = mealTotals(meal)
  const foodCount = meal.options[0].items.length
  const size = hasOptions ? `${meal.options.length} opções` : foodCount === 1 ? '1 alimento' : `${foodCount} alimentos`
  const summary = [meal.time, size, totals && formatKcal(totals.kcal)]

  function updateOptions(update: (options: OptionDraft[]) => OptionDraft[]) {
    onChange((current) => ({ ...current, options: update(current.options) }))
  }

  function updateItems(update: (items: ItemDraft[]) => ItemDraft[]) {
    updateOptions((options) => options.map((option) => (option.key === opened.key ? { ...option, items: update(option.items) } : option)))
  }

  function addOption() {
    const added = newOptionFrom(opened)
    updateOptions((options) => [...options, added])
    setOpenedKey(added.key)
  }

  return (
    <Card className="gap-0 px-4">
      <MealHeader
        label={label}
        summary={summary.filter(Boolean).join(' · ')}
        position={position}
        count={count}
        isOpen={isOpen}
        onToggle={() => setIsOpen(!isOpen)}
        onMove={onMove}
        onRename={showsName ? undefined : () => setIsRenaming(true)}
      />
      <Reveal open={isOpen}>
        <div className="flex flex-col gap-3 px-0.5 pt-3 pb-0.5">
          {showsName && <div className={cn('grid grid-cols-[1fr_auto] items-end gap-3', ENTER)}>
            <Field>
              <FieldLabel htmlFor={`meal-name-${meal.key}`}>Refeição {position}</FieldLabel>
              <Input
                id={`meal-name-${meal.key}`}
                placeholder="Ex.: Café da manhã"
                value={meal.name}
                onChange={(event) => {
                  const name = event.target.value
                  onChange((current) => ({ ...current, name }))
                }}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`meal-time-${meal.key}`}>Horário</FieldLabel>
              <TimeSelect id={`meal-time-${meal.key}`} value={meal.time} onChange={(time) => onChange((current) => ({ ...current, time }))} />
            </Field>
          </div>}
          {hasOptions && <MealOptions mealLabel={label} options={meal.options} opened={opened} onOpen={setOpenedKey} onChange={updateOptions} />}
          <OptionItems
            key={opened.key}
            items={opened.items}
            onChange={updateItems}
            sharedFoodsOnly={sharedFoodsOnly}
            actions={
              <>
                {!showsNotes && (
                  <Button type="button" variant="ghost" onClick={() => setIsNoting(true)}>
                    <NotebookPen aria-hidden />
                    Observação
                  </Button>
                )}
                {meal.options.length < MAX_MEAL_OPTIONS && (
                  <Button type="button" variant="ghost" onClick={addOption}>
                    <CopyPlus aria-hidden />
                    Adicionar opção
                  </Button>
                )}
                <Button type="button" variant="ghost" onClick={onDuplicate}>
                  <Copy aria-hidden />
                  Duplicar
                </Button>
                {count > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="ml-auto text-destructive"
                    onClick={() => (hasFood ? setIsConfirmingRemoval(true) : onRemove())}
                  >
                    <Trash2 aria-hidden />
                    Remover refeição
                  </Button>
                )}
              </>
            }
          >
            {showsNotes && <Field className={ENTER}>
              <FieldLabel htmlFor={`meal-notes-${meal.key}`}>Observações</FieldLabel>
              <Textarea
                id={`meal-notes-${meal.key}`}
                placeholder="Ex.: comer devagar, temperar com limão"
                maxLength={500}
                value={meal.notes}
                onChange={(event) => {
                  const notes = event.target.value
                  onChange((current) => ({ ...current, notes }))
                }}
              />
            </Field>}
          </OptionItems>
        </div>
      </Reveal>
      <AlertDialog open={isConfirmingRemoval} onOpenChange={setIsConfirmingRemoval}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover {label}?</AlertDialogTitle>
            <AlertDialogDescription>Os alimentos e as substituições desta refeição saem do plano.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={onRemove}>
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
