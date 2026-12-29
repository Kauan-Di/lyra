import { expect, test } from 'vitest'
import { lunchPath } from './lunchPath.ts'
import { MAX_GRAMS, MIN_GRAMS, PLANNED_GRAMS } from './portion.ts'
import { LUNCH } from './samplePlan.ts'
import { PHONE_MEALS } from './stringPlaces.ts'

const middleOf = (path: string) => Number(path.match(/([\d.]+) 50S/)?.[1])

test('the lunch string is straight on the planned portion', () => {
  expect(middleOf(lunchPath(PLANNED_GRAMS))).toBe(PHONE_MEALS[LUNCH])
})

test('the lunch string never reaches the strings beside it', () => {
  expect(middleOf(lunchPath(MIN_GRAMS))).toBeGreaterThan(PHONE_MEALS[LUNCH - 1])
  expect(middleOf(lunchPath(MAX_GRAMS))).toBeLessThan(PHONE_MEALS[LUNCH + 1])
})
