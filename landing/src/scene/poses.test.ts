import { expect, test } from 'vitest'
import { cameraPose, stringPose } from './poses.ts'

test.each([true, false])('no string jumps when the story moves a little (portrait: %s)', (portrait) => {
  for (let moment = 0; moment < 1.99; moment += 0.01) {
    for (let index = 0; index < 5; index++) {
      const before = stringPose(moment, index, portrait)
      const after = stringPose(moment + 0.01, index, portrait)
      expect(Math.abs(after.x - before.x)).toBeLessThan(0.15)
    }
  }
})

test('the strings are straight from the second moment on', () => {
  expect([1, 2].map((moment) => stringPose(moment, 0, false).tiltZ)).toEqual([0, 0])
})

test('the camera is back only at the end', () => {
  expect([0, 1, 2].map((moment) => cameraPose(moment, false, 1.6).back)).toEqual([0, 0, 1])
})
