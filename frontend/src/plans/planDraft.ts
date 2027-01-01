export type ISOTimeString = `${number}:${number}`
import type { Measure, MeasurementUnit, Nutrients, Quantity } from '../foods/foodApi.ts'
import type { Plan, PlanAlternative, PlanItem, PlanRequest, RequestItem, Targets } from './planApi.ts'

export type AlternativeDraft = {
  key: number
  foodId: string
  foodName: string
  unit: MeasurementUnit
  amount: number | null
  measure: Measure | null
  referenceAmount: Quantity | null
  nutrients: Nutrients | null
}

export type ItemDraft = AlternativeDraft & {
  alternatives: AlternativeDraft[]
}

export type OptionDraft = {
  key: number
  name: string
  items: ItemDraft[]
}

export type MealDraft = {
  key: number
  name: string
  time: ISOTimeString | null
  options: OptionDraft[]
  notes: string
}

export type PlanTarget = { kind: 'new' } | { kind: 'existing' | 'copy'; planId: string }

export const TARGET_FIELDS: { key: keyof Targets; name: string; unit: string }[] = [
  { key: 'kcal', name: 'Calorias', unit: 'kcal' },
  { key: 'protein', name: 'Proteína', unit: 'g' },
  { key: 'carbohydrate', name: 'Carboidrato', unit: 'g' },
  { key: 'fat', name: 'Gordura', unit: 'g' },
]

const MAX_PLAN_NAME_LENGTH = 100
const MAX_MEAL_NAME_LENGTH = 50
export const MAX_OPTION_NAME_LENGTH = 50
export const MAX_MEAL_OPTIONS = 5

export type PlanFormState = {
  name: string
  startsOn: string
  endsOn: string
  kcal: number | null
  protein: number | null
  carbohydrate: number | null
  fat: number | null
  meals: MealDraft[]
}

let lastKey = 0

export function newKey(): number {
  lastKey += 1
  return lastKey
}

export function emptyMeal(): MealDraft {
  return { key: newKey(), name: '', time: null, options: [{ key: newKey(), name: '', items: [] }], notes: '' }
}

export function emptyForm(): PlanFormState {
  return { name: '', startsOn: '', endsOn: '', kcal: null, protein: null, carbohydrate: null, fat: null, meals: [emptyMeal()] }
}

export function formFromPlan(plan: Plan): PlanFormState {
  return {
    name: plan.name,
    startsOn: plan.startsOn ?? '',
    endsOn: plan.endsOn ?? '',
    ...plan.targets,
    meals: plan.meals.map((meal) => ({
      key: newKey(),
      name: meal.name,
      time: (meal.time?.slice(0, 5) ?? null) as ISOTimeString | null,
      notes: meal.notes ?? '',
      options: [{ name: meal.optionName ?? '', items: meal.items }, ...(meal.otherOptions ?? [])].map(({ name, items }) => ({
        key: newKey(),
        name,
        items: items.map(itemFromPlan),
      })),
    })),
  }
}

function itemFromPlan(item: PlanItem): ItemDraft {
  return { ...alternativeFromPlan(item), alternatives: item.alternatives.map(alternativeFromPlan) }
}

function alternativeFromPlan(item: PlanAlternative): AlternativeDraft {
  return {
    key: newKey(),
    foodId: item.foodId,
    foodName: item.foodName,
    unit: item.quantity.unit,
    amount: item.quantity.amount,
    measure: item.measure ?? null,
    referenceAmount: item.referenceAmount ?? null,
    nutrients: item.nutrients ?? null,
  }
}

export function copyOfPlan(plan: Plan): PlanFormState {
  return formFromPlan({ ...plan, name: copyName(plan.name, MAX_PLAN_NAME_LENGTH) })
}

function copyName(name: string, maxLength: number, taken: string[] = []): string {
  const used = new Set(taken.map((other) => other.trim().toLowerCase()))
  const base = name.replace(/ \(cópia( \d+)?\)$/, '')
  for (let copy = 1; ; copy++) {
    const suffix = copy === 1 ? ' (cópia)' : ` (cópia ${copy})`
    const candidate = `${base.slice(0, maxLength - suffix.length).trimEnd()}${suffix}`
    if (!used.has(candidate.toLowerCase())) return candidate
  }
}

export function duplicateMeal(meals: MealDraft[], key: number): MealDraft[] {
  return meals.flatMap((meal) => {
    if (meal.key !== key) return [meal]
    const name = meal.name.trim()
    const taken = meals.map((other) => other.name)
    return [meal, { ...meal, key: newKey(), name: name && copyName(name, MAX_MEAL_NAME_LENGTH, taken), options: meal.options.map(copyOfOption) }]
  })
}

function copyOfOption(option: OptionDraft): OptionDraft {
  return {
    ...option,
    key: newKey(),
    items: option.items.map((item) => ({
      ...item,
      key: newKey(),
      alternatives: item.alternatives.map((alternative) => ({ ...alternative, key: newKey() })),
    })),
  }
}

export function newOptionFrom(option: OptionDraft): OptionDraft {
  return { ...copyOfOption(option), name: '' }
}

export function removeOption(options: OptionDraft[], key: number): OptionDraft[] {
  const left = options.filter((option) => option.key !== key)
  return left.length === 1 ? [{ ...left[0], name: '' }] : left
}

export function makeDefaultOption(options: OptionDraft[], key: number): OptionDraft[] {
  return [...options.filter((option) => option.key === key), ...options.filter((option) => option.key !== key)]
}

export function optionLabel(option: OptionDraft, index: number): string {
  return option.name.trim() || `Opção ${index + 1}`
}

export function moveMeal(meals: MealDraft[], key: number, step: -1 | 1): MealDraft[] {
  const from = meals.findIndex((meal) => meal.key === key)
  const to = from + step
  if (from < 0 || to < 0 || to >= meals.length) return meals
  const moved = [...meals]
  ;[moved[from], moved[to]] = [moved[to], moved[from]]
  return moved
}

export function problemsOf(form: PlanFormState): string[] {
  const problems: string[] = []
  if (form.name.trim() === '') problems.push('Dê um nome ao plano')
  if (targetsOf(form) === null) problems.push('Preencha as quatro metas do dia')
  if (form.endsOn !== '' && (form.startsOn === '' || form.endsOn < form.startsOn)) {
    problems.push('O fim do período precisa de um início e não pode vir antes dele')
  }
  if (form.meals.length === 0) problems.push('Adicione uma refeição')
  const usedNames = new Set<string>()
  form.meals.forEach((meal, index) => {
    const name = meal.name.trim()
    const label = name || `Refeição ${index + 1}`
    if (name === '') problems.push(`${label} está sem nome`)
    else if (usedNames.has(name.toLowerCase())) problems.push(`Há duas refeições chamadas ${name}`)
    usedNames.add(name.toLowerCase())
    problems.push(...optionProblems(label, meal.options))
  })
  return problems
}

function optionProblems(mealLabel: string, options: OptionDraft[]): string[] {
  const hasOptions = options.length > 1
  const usedNames = new Set<string>()
  return options.flatMap((option, index) => {
    const problems: string[] = []
    const name = option.name.trim()
    const label = hasOptions ? `${mealLabel}, ${optionLabel(option, index)}` : mealLabel
    if (hasOptions && name === '') problems.push(`${mealLabel}: dê um nome à opção ${index + 1}`)
    if (name !== '' && usedNames.has(name.toLowerCase())) problems.push(`${mealLabel} tem duas opções chamadas ${name}`)
    usedNames.add(name.toLowerCase())
    if (option.items.length === 0) problems.push(`${label} está sem alimento`)
    return [...problems, ...option.items.flatMap((item) => itemProblems(label, item))]
  })
}

function itemProblems(mealLabel: string, item: ItemDraft): string[] {
  const usedFoods = new Set<string>()
  return [item, ...item.alternatives].flatMap((food) => {
    const repeated = usedFoods.has(food.foodId)
    usedFoods.add(food.foodId)
    if (repeated) return [`${mealLabel}: ${food.foodName} está repetido nas substituições`]
    return food.amount === null || food.amount <= 0 ? [`${mealLabel}: falta a quantidade de ${food.foodName}`] : []
  })
}

function targetsOf({ kcal, protein, carbohydrate, fat }: PlanFormState): Targets | null {
  if (kcal === null || protein === null || carbohydrate === null || fat === null) return null
  return { kcal, protein, carbohydrate, fat }
}

export function toRequest(form: PlanFormState): PlanRequest | null {
  const targets = targetsOf(form)
  if (targets === null || problemsOf(form).length > 0) return null
  return {
    name: form.name.trim(),
    startsOn: form.startsOn || null,
    endsOn: form.endsOn || null,
    targets,
    meals: form.meals.map(({ name, time, notes, options: [byDefault, ...others] }) => ({
      name: name.trim(),
      time,
      notes: notes.trim() || null,
      items: byDefault.items.map(requestItem),
      optionName: others.length > 0 ? byDefault.name.trim() : null,
      otherOptions: others.map((option) => ({ name: option.name.trim(), items: option.items.map(requestItem) })),
    })),
  }
}

function requestItem(item: ItemDraft): RequestItem {
  return { ...requestFood(item), alternatives: item.alternatives.map(requestFood) }
}

function requestFood({ foodId, amount, unit, measure }: AlternativeDraft) {
  return { foodId, quantity: { amount: amount!, unit }, measure }
}
