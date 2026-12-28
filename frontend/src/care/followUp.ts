import type { DiaryEntry } from '../diary/diaryApi.ts'
import { formatQuantity } from '../foods/formatNutrients.ts'
import type { FollowUp } from './careApi.ts'

export type Deviation = {
  key: string
  title: string
  detail: string
  count: number
}

export type Adherence = { percent: number; asPlanned: number; changed: number; missed: number }

export function adherenceOf({ plannedItems, followedItems, changes }: FollowUp, today: string): Adherence | null {
  if (plannedItems === 0) return null
  const changed = changes.filter(
    (entry) => entry.date < today && entry.eaten && (entry.origin === 'SWAPPED' || entry.origin === 'ADJUSTED'),
  ).length
  return {
    percent: Math.round((followedItems / plannedItems) * 100),
    asPlanned: followedItems - changed,
    changed,
    missed: plannedItems - followedItems,
  }
}

export function groupDeviations(changes: DiaryEntry[]): Deviation[] {
  const groups = new Map<string, DiaryEntry[]>()
  for (const entry of changes) {
    const key = [entry.origin, entry.mealName, entry.planned?.foodName, entry.foodName].join(':')
    groups.set(key, [...(groups.get(key) ?? []), entry])
  }
  return [...groups]
    .map(([key, entries]) => ({
      key,
      title: titleOf(entries[0]),
      detail: `${entries[0].mealName} · ${changeOf(entries)}`,
      count: entries.length,
    }))
    .sort((a, b) => b.count - a.count)
}

function titleOf({ origin, foodName, planned }: DiaryEntry): string {
  return origin === 'SWAPPED' && planned ? `${planned.foodName} → ${foodName}` : foodName
}

function changeOf(entries: DiaryEntry[]): string {
  if (entries[0].origin === 'SKIPPED') return 'pulou'
  const eaten = distinct(entries.map((entry) => formatQuantity(entry.quantity, entry.measure)))
  const prescribed = distinct(entries.flatMap(({ planned }) => (planned ? [formatQuantity(planned.quantity, planned.measure)] : [])))
  return prescribed ? `${prescribed} → ${eaten}` : `${eaten} fora do plano`
}

function distinct(amounts: string[]): string {
  return [...new Set(amounts)].join(' ou ')
}
