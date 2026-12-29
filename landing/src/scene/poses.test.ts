import { expect, test } from 'vitest'
import { cameraPose, stringPose } from './poses.ts'
import { LYRE, OPENING, RICE } from './story.ts'

test.each([true, false])('no string jumps when the story moves a little (portrait: %s)', (portrait) => {
  for (let moment = 0; moment < LYRE - 0.01; moment += 0.01) {
    for (let index = 0; index < 5; index++) {
      const before = stringPose(moment, index, portrait)
      const after = stringPose(moment + 0.01, index, portrait)
      expect(Math.abs(after.x - before.x)).toBeLessThan(0.15)
    }
  }
})

test('the strings are straight from the rice scene on', () => {
  expect([RICE, LYRE].map((moment) => stringPose(moment, 0, false).tiltZ)).toEqual([0, 0])
})

test('the camera is back only at the end', () => {
  expect([OPENING, RICE, LYRE].map((moment) => cameraPose(moment, false, 1.6).back)).toEqual([0, 0, 1])
})
