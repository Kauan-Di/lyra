import { LUNCH } from '../samplePlan.ts'
import { LYRE, OPENING, RICE, smooth } from './story.ts'

export type StringPose = { x: number; y: number; z: number; tiltX: number; tiltZ: number; thickness: number }
export type CameraPose = { distance: number; back: number }

const MIDDLE_STRING = 2

function poseOf(moment: number, index: number): StringPose {
  const middle = index - MIDDLE_STRING
  const straight = { y: 0, z: 0, tiltX: 0, tiltZ: 0 }
  if (moment === OPENING) return { x: middle * 1.75 + 3.5, y: 0, z: middle * 0.75, tiltX: -0.12, tiltZ: middle * 0.028 - 0.3, thickness: 1 }
  if (moment === RICE) return { ...straight, x: (index - LUNCH) * 2.5 + 2.3, thickness: 1.1 }
  return { ...straight, x: middle * 1.5, z: 0.75, thickness: 1 }
}

function cameraOf(moment: number): CameraPose {
  return moment < LYRE ? { distance: 13, back: 0 } : { distance: 64, back: 1 }
}

function between<Pose extends Record<string, number>>(from: Pose, to: Pose, part: number): Pose {
  const entries = Object.keys(from).map((key) => [key, from[key] + (to[key] - from[key]) * part])
  return Object.fromEntries(entries) as Pose
}

export function stringPose(moment: number, index: number): StringPose {
  const from = Math.floor(moment)
  const to = Math.min(from + 1, LYRE)
  return between(poseOf(from, index), poseOf(to, index), smooth(moment - from))
}

export function cameraPose(moment: number): CameraPose {
  const from = Math.floor(moment)
  const to = Math.min(from + 1, LYRE)
  return between(cameraOf(from), cameraOf(to), smooth(moment - from))
}
