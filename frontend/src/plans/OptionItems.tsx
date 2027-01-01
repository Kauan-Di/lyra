import { useState, type ReactNode } from 'react'
import { Plus } from 'lucide-react'
import { AnimatePresence } from 'motion/react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { Food } from '../foods/foodApi.ts'
import { FoodPicker } from '../foods/FoodPicker.tsx'
import { defaultQuantity } from '../foods/measures.ts'
import { useIsWide } from '../useIsDesktop.ts'
import { AmountRow } from './AmountRow.tsx'
import { Collapse } from './Collapse.tsx'
import { newKey, type AlternativeDraft, type ItemDraft } from './planDraft.ts'

type Props = {
  items: ItemDraft[]
  onChange: (update: (items: ItemDraft[]) => ItemDraft[]) => void
  sharedFoodsOnly: boolean
  actions: ReactNode
  children: ReactNode
}

const ENTER = 'lg:animate-in lg:fade-in lg:slide-in-from-top-2 lg:duration-200 motion-reduce:animate-none'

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

export function OptionItems({ items, onChange, sharedFoodsOnly, actions, children }: Props) {
  const isWide = useIsWide()
  const [pickingFor, setPickingFor] = useState<'item' | ItemDraft | null>(null)

  function addFood(food: Food) {
    if (pickingFor === 'item') {
      const item: ItemDraft = { ...draftOf(food), alternatives: [] }
      onChange((current) => [...current, item])
    } else if (pickingFor) {
      const itemKey = pickingFor.key
      updateItem(itemKey, (item) => ({ ...item, alternatives: [...item.alternatives, draftOf(food)] }))
    }
    setPickingFor(null)
  }

  function updateItem(key: number, update: (item: ItemDraft) => ItemDraft) {
    onChange((current) => current.map((item) => (item.key === key ? update(item) : item)))
  }

  function removeItem(key: number) {
    onChange((current) => current.filter((item) => item.key !== key))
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
    <div className={cn('flex flex-col gap-2', ENTER, isInline && 'py-1.5 pr-2')}>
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
    <>
      <ul className="flex flex-col divide-y rounded-lg border empty:hidden">
        <AnimatePresence initial={false}>
          {items.map((item) => (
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
      {children}
      {pickingFor && !isInline ? (
        picker
      ) : (
        <div className={cn('flex flex-wrap gap-2', ENTER)}>
          <Button type="button" variant="outline" onClick={() => setPickingFor('item')}>
            <Plus aria-hidden />
            Adicionar alimento
          </Button>
          {actions}
        </div>
      )}
    </>
  )
}
