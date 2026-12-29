import { expect, test } from 'vitest'
import { BEFORE_QUESTIONS, BETWEEN_SCREENS, OPEN, RIGHT_EDGE } from './stringPlaces.ts'

test.each([
  ['open', OPEN],
  ['between the screens', BETWEEN_SCREENS],
  ['on the right edge', RIGHT_EDGE],
  ['before the questions', BEFORE_QUESTIONS],
])('the strings %s stay in order and inside the page', (_, places) => {
  const inOrder = places.every((place, index) => index === 0 || place > places[index - 1])
  expect(inOrder).toBe(true)
  expect(places[0]).toBeGreaterThan(0)
  expect(places[4]).toBeLessThan(100)
})
