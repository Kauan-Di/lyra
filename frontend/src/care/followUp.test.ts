import { describe, expect, it } from 'vitest'
import type { DiaryEntry, Origin } from '../diary/diaryApi.ts'
import type { FollowUp } from './careApi.ts'
import { adherenceOf, groupDeviations } from './followUp.ts'

const macros = { kcal: 100, protein: 1, carbohydrate: 1, fat: 1 }

function entry(origin: Origin, date: string, change: Partial<DiaryEntry> = {}): DiaryEntry {
  return {
    id: `${origin}-${date}`,
    date,
    mealName: 'Almoço',
    foodId: 'rice',
    foodName: 'Arroz',
    quantity: { amount: 220, unit: 'GRAM' },
    macros,
    origin,
    planned: origin === 'EXTRA' ? null : { foodId: 'rice', foodName: 'Arroz', quantity: { amount: 150, unit: 'GRAM' }, macros },
    eaten: true,
    alternatives: [],
    ...change,
  }
}

function followUp(plannedItems: number, followedItems: number, changes: DiaryEntry[]): FollowUp {
  return { plannedItems, followedItems, changes } as FollowUp
}

describe('adherenceOf', () => {
  it('separates what was eaten as planned from what was changed', () => {
    const changes = [
      entry('ADJUSTED', '2026-12-21'),
      entry('SWAPPED', '2026-12-22'),
      entry('SKIPPED', '2026-12-22'),
      entry('EXTRA', '2026-12-22'),
    ]

    expect(adherenceOf(followUp(10, 9, changes), '2026-12-28')).toEqual({ percent: 90, asPlanned: 7, changed: 2, missed: 1 })
  })

  it('leaves out today and what was not eaten, as the server does', () => {
    const changes = [entry('ADJUSTED', '2026-12-28'), entry('SWAPPED', '2026-12-27', { eaten: false })]

    expect(adherenceOf(followUp(10, 8, changes), '2026-12-28')).toMatchObject({ asPlanned: 8, changed: 0 })
  })

  it('has nothing to say without planned items', () => {
    expect(adherenceOf(followUp(0, 0, []), '2026-12-28')).toBeNull()
  })
})

describe('groupDeviations', () => {
  it('joins the same deviation of the same meal, most frequent first', () => {
    const groups = groupDeviations([
      entry('SKIPPED', '2026-12-21'),
      entry('ADJUSTED', '2026-12-21'),
      entry('ADJUSTED', '2026-12-22'),
      entry('ADJUSTED', '2026-12-22', { mealName: 'Jantar' }),
    ])

    expect(groups.map(({ title, detail, count }) => [title, detail, count])).toEqual([
      ['Arroz', 'Almoço · 150g → 220g', 2],
      ['Arroz', 'Almoço · pulou', 1],
      ['Arroz', 'Jantar · 150g → 220g', 1],
    ])
  })

  it('names both foods of a swap and says when a food was not in the plan', () => {
    const [swap] = groupDeviations([entry('SWAPPED', '2026-12-21', { foodName: 'Batata' })])
    const [extra] = groupDeviations([entry('EXTRA', '2026-12-21')])

    expect([swap.title, swap.detail]).toEqual(['Arroz → Batata', 'Almoço · 150g → 220g'])
    expect([extra.title, extra.detail]).toEqual(['Arroz', 'Almoço · 220g fora do plano'])
  })

  it('lists each amount once when they vary', () => {
    const other = entry('ADJUSTED', '2026-12-23', { quantity: { amount: 300, unit: 'GRAM' } })
    const [group] = groupDeviations([entry('ADJUSTED', '2026-12-21'), entry('ADJUSTED', '2026-12-22'), other])

    expect(group.detail).toBe('Almoço · 150g → 220g ou 300g')
  })
})
