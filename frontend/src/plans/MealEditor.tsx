import { useState } from 'react'
import { Copy, NotebookPen, Plus, Trash2 } from 'lucide-react'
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
import type { Food } from '../foods/foodApi.ts'
import { FoodPicker } from '../foods/FoodPicker.tsx'
import { defaultQuantity } from '../foods/measures.ts'
import { formatKcal } from '../foods/formatNutrients.ts'
import { AmountRow } from './AmountRow.tsx'
import { MealHeader } from './MealHeader.tsx'
import { newKey, type AlternativeDraft, type ItemDraft, type MealDraft } from './planDraft.ts'
import { mealTotals } from './planTotals.ts'
import { TimeSelect } from './TimeSelect.tsx'
import { AnimatePresence } from 'motion/react'
import { cn } from '@/lib/utils'
import { Collapse } from './Collapse.tsx'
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

function draftOf(food: Food): AlternativeDraft {
  return {
    key: newKey(),
    foodId: food.id,
    foodName: food.name,
    unit: food.referenceAmount.unit,
    referenceAmount: food.referenceAmount,
    nutrients: food.nutrients,
    ...defaultQuantity(food),
  }
}

export function MealEditor({ meal, position, count, onChange, onRemove, onDuplicate, onMove, sharedFoodsOnly }: Props) {
  const [isOpen, setIsOpen] = useState(() => count === 1 || meal.items.length === 0)
  const [isConfirmingRemoval, setIsConfirmingRemoval] = useState(false)
  const isWide = useIsWide()
  const [isRenaming, setIsRenaming] = useState(() => meal.name.trim() === '')
  const [isNoting, setIsNoting] = useState(false)
  const showsName = !isWide || isRenaming
  const showsNotes = !isWide || isNoting || meal.notes !== ''
  const enter = isWide ? 'animate-in fade-in slide-in-from-top-2 duration-200 motion-reduce:animate-none' : ''
  const label = meal.name.trim() || `Refeição ${position}`
  const totals = mealTotals(meal)
  const summary = [meal.time, meal.items.length === 1 ? '1 alimento' : `${meal.items.length} alimentos`, totals && formatKcal(totals.kcal)]
  const [pickingFor, setPickingFor] = useState<'item' | ItemDraft | null>(null)

  function addFood(food: Food) {
    if (pickingFor === 'item') {
      const item: ItemDraft = { ...draftOf(food), alternatives: [] }
      onChange((current) => ({ ...current, items: [...current.items, item] }))
    } else if (pickingFor) {
      const itemKey = pickingFor.key
      updateItem(itemKey, (item) => ({ ...item, alternatives: [...item.alternatives, draftOf(food)] }))
    }
    setPickingFor(null)
  }

  function updateItem(key: number, update: (item: ItemDraft) => ItemDraft) {
    onChange((current) => ({ ...current, items: current.items.map((item) => (item.key === key ? update(item) : item)) }))
  }

  function removeItem(key: number) {
    onChange((current) => ({ ...current, items: current.items.filter((item) => item.key !== key) }))
  }

  function updateAlternative(itemKey: number, key: number, change: Partial<AlternativeDraft>) {
    updateItem(itemKey, (item) => ({
      ...item,
      alternatives: item.alternatives.map((alternative) => (alternative.key === key ? { ...alternative, ...change } : alternative)),
    }))
  }

  function removeAlternative(itemKey: number, key: number) {
    updateItem(itemKey, (item) => ({ ...item, alternatives: item.alternatives.filter((alternative) => alternative.key !== key) }))
  }

  const isInline = isWide && pickingFor !== null && pickingFor !== 'item'

  const picker = pickingFor && (
    <div className={cn('flex flex-col gap-2', enter, isInline && 'py-1.5 pr-2')}>
      {pickingFor !== 'item' && <p className="text-sm text-muted-foreground">Substituição de {pickingFor.foodName}</p>}
      <FoodPicker
        onSelect={addFood}
        whenEmpty={<p className="text-sm text-muted-foreground">Nenhum alimento encontrado.</p>}
        backLabel="Cancelar"
        sharedOnly={sharedFoodsOnly}
        onBack={() => setPickingFor(null)}
      />
    </div>
  )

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
          {showsName && <div className={cn('grid grid-cols-[1fr_auto] items-end gap-3', enter)}>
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
          <ul className="flex flex-col divide-y rounded-lg border empty:hidden">
            <AnimatePresence initial={false}>
              {meal.items.map((item) => (
                <Collapse as="li" key={item.key} className="flex flex-col py-1.5 pr-1 pl-3">
                  <AmountRow
                    draft={item}
                    onChange={(change) => updateItem(item.key, (current) => ({ ...current, ...change }))}
                    onRemove={() => removeItem(item.key)}
                  />
                  <ul aria-label={`Substituições de ${item.foodName}`} className="flex flex-col border-l pl-3 empty:hidden">
                    <AnimatePresence initial={false}>
                      {item.alternatives.map((alternative) => (
                        <Collapse as="li" key={alternative.key}>
                          <AmountRow
                            draft={alternative}
                            prefix="ou"
                            onChange={(change) => updateAlternative(item.key, alternative.key, change)}
                            onRemove={() => removeAlternative(item.key, alternative.key)}
                          />
                        </Collapse>
                      ))}
                    </AnimatePresence>
                  </ul>
                  {isInline && pickingFor.key === item.key ? (
                    picker
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      className="self-start text-muted-foreground"
                      aria-label={`Adicionar substituição de ${item.foodName}`}
                      onClick={() => setPickingFor(item)}
                    >
                      <Plus aria-hidden />
                      Substituição
                    </Button>
                  )}
                </Collapse>
              ))}
            </AnimatePresence>
          </ul>
          {showsNotes && <Field className={enter}>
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
          {pickingFor && !isInline ? (
            picker
          ) : (
            <div className={cn('flex flex-wrap gap-2', enter)}>
              <Button type="button" variant="outline" onClick={() => setPickingFor('item')}>
                <Plus aria-hidden />
                Adicionar alimento
              </Button>
              {!showsNotes && (
                <Button type="button" variant="ghost" onClick={() => setIsNoting(true)}>
                  <NotebookPen aria-hidden />
                  Observação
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
                  onClick={() => (meal.items.length > 0 ? setIsConfirmingRemoval(true) : onRemove())}
                >
                  <Trash2 aria-hidden />
                  Remover refeição
                </Button>
              )}
            </div>
          )}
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
