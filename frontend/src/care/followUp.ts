import type { DiaryEntry } from '../diary/diaryApi.ts'
import { formatQuantity, formatReference } from '../foods/formatNutrients.ts'
import type { ChosenOption, FollowUp } from './careApi.ts'

export type DeviationDay = { id: string; date: string; amount: string; difference: string | null }

export type Deviation = {
  key: string
  title: string
  detail: string
  days: DeviationDay[]
}

export type Adherence = { percent: number; asPlanned: number; changed: number; missed: number }

export function adherencePercent({ plannedItems, followedItems }: Pick<FollowUp, 'plannedItems' | 'followedItems'>): number | null {
  return plannedItems === 0 ? null : Math.round((followedItems / plannedItems) * 100)
}

export function adherenceOf(followUp: FollowUp): Adherence | null {
  const { plannedItems, followedItems, changedItems } = followUp
  const percent = adherencePercent(followUp)
  if (percent === null) return null
  return {
    percent,
    asPlanned: followedItems - changedItems,
    changed: changedItems,
    missed: plannedItems - followedItems,
  }
}

export function groupDeviations(changes: DiaryEntry[]): Deviation[] {
  const groups = new Map<string, DiaryEntry[]>()
  for (const entry of changes) {
    const key = [entry.origin, entry.mealName, entry.planned?.foodName, entry.foodName].join(':')
    groups.set(key, [...(groups.get(key) ?? []), entry])
  }
  return [...groups].map(([key, entries]) => ({ key, ...describe(entries) })).sort((a, b) => b.days.length - a.days.length)
}

export function groupOptions(chosen: ChosenOption[]): Deviation[] {
  const groups = new Map<string, ChosenOption[]>()
  for (const option of chosen) {
    const key = `${option.mealName}:${option.optionName}`
    groups.set(key, [...(groups.get(key) ?? []), option])
  }
  return [...groups]
    .map(([key, options]) => ({
      key,
      title: options[0].optionName,
      detail: options[0].mealName,
      days: options.map(({ date }) => ({ id: date, date, amount: '', difference: null })),
    }))
    .sort((a, b) => a.detail.localeCompare(b.detail) || b.days.length - a.days.length)
}

function describe(entries: DiaryEntry[]): Omit<Deviation, 'key'> {
  const { origin, mealName, foodName, planned } = entries[0]
  const eaten = rangeOf(entries)
  const days = entries.map(dayOf)
  if (!planned) return { title: foodName, detail: `${mealName} · ${eaten} fora do plano`, days }

  const prescribed = rangeOf(entries.flatMap((entry) => entry.planned ?? []))
  switch (origin) {
    case 'SKIPPED':
      return { title: foodName, detail: `${mealName} · pulou`, days: days.map((day) => ({ ...day, amount: 'Pulou' })) }
    case 'SWAPPED':
      return { title: `${planned.foodName} → ${foodName}`, detail: `${mealName} · ${prescribed} → ${eaten}`, days }
    default:
      return { title: foodName, detail: `${mealName} · ${prescribed} → ${eaten}`, days: entries.map(comparedDayOf) }
  }
}

function dayOf({ id, date, quantity, measure }: DiaryEntry): DeviationDay {
  return { id, date, amount: formatQuantity(quantity, measure), difference: null }
}

function comparedDayOf(entry: DiaryEntry): DeviationDay {
  const { quantity, planned } = entry
  if (!planned) return dayOf(entry)
  const change = quantity.amount - planned.quantity.amount
  const difference = `${change > 0 ? '+' : '-'}${formatReference({ ...quantity, amount: Math.abs(change) })}`
  return { ...dayOf(entry), difference }
}

function rangeOf(amounts: Pick<DiaryEntry, 'quantity' | 'measure'>[]): string {
  const sorted = [...amounts].sort((a, b) => a.quantity.amount - b.quantity.amount)
  const labels = sorted.map(({ quantity, measure }) => formatQuantity(quantity, measure))
  const lowest = labels[0]
  const highest = labels[labels.length - 1]
  return lowest === highest ? lowest : `${lowest} a ${highest}`
}
