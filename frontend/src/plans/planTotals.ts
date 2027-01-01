import type { MacroValues } from '../foods/formatNutrients.ts'
import { scaleMacros } from '../foods/scaleMacros.ts'
import type { PlanItem, PlanMeal } from './planApi.ts'
import type { ItemDraft, MealDraft } from './planDraft.ts'

const ZERO: MacroValues = { kcal: 0, protein: 0, carbohydrate: 0, fat: 0 }

export function mealTotals(meal: MealDraft): MacroValues | null {
  return draftTotals(meal.options[0].items)
}

export function draftTotals(items: ItemDraft[]): MacroValues | null {
  return sumOf(items.map(itemTotals))
}

export function dayTotals(meals: MealDraft[]): MacroValues | null {
  return sumOf(meals.map(mealTotals))
}

export function planItemsTotals(items: PlanItem[]): MacroValues | null {
  return sumOf(items.map(({ quantity, referenceAmount, nutrients }) => itemTotals({ amount: quantity.amount, referenceAmount: referenceAmount ?? null, nutrients: nutrients ?? null })))
}

export function planDayTotals(meals: PlanMeal[]): MacroValues | null {
  return sumOf(meals.map((meal) => planItemsTotals(meal.items)))
}

export function itemTotals({ amount, referenceAmount, nutrients }: Pick<ItemDraft, 'amount' | 'referenceAmount' | 'nutrients'>): MacroValues | null {
  if (!referenceAmount || !nutrients) return null
  return scaleMacros(nutrients, referenceAmount.amount, amount ?? 0)
}

function sumOf(values: (MacroValues | null)[]): MacroValues | null {
  return values.reduce<MacroValues | null>(
    (total, value) =>
      total && value
        ? {
            kcal: total.kcal + value.kcal,
            protein: total.protein + value.protein,
            carbohydrate: total.carbohydrate + value.carbohydrate,
            fat: total.fat + value.fat,
          }
        : null,
    ZERO,
  )
}
