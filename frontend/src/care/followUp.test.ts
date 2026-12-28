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

    expect(groups.map(({ title, detail, days }) => [title, detail, days.length])).toEqual([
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

  it('keeps one line for a food whose amount changes every day, and tells each day', () => {
    const amounts = [220, 180, 100]
    const changes = amounts.map((amount, index) => entry('ADJUSTED', `2026-12-2${index + 1}`, { quantity: { amount, unit: 'GRAM' } }))

    const [group, ...others] = groupDeviations(changes)

    expect(others).toEqual([])
    expect(group.detail).toBe('Almoço · 150g → 100g a 220g')
    expect(group.days.map(({ date, amount, difference }) => [date, amount, difference])).toEqual([
      ['2026-12-21', '220g', '+70g'],
      ['2026-12-22', '180g', '+30g'],
      ['2026-12-23', '100g', '-50g'],
    ])
  })

  it('compares the amount with the plan only when the food is the same', () => {
    const dayOf = (origin: Origin) => groupDeviations([entry(origin, '2026-12-21')])[0].days[0]

    expect(dayOf('SWAPPED')).toMatchObject({ amount: '220g', difference: null })
    expect(dayOf('EXTRA')).toMatchObject({ amount: '220g', difference: null })
    expect(dayOf('SKIPPED')).toMatchObject({ amount: 'Pulou', difference: null })
  })
})
