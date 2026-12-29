import { bendOf } from './portion.ts'
import { LUNCH } from './scene/poses.ts'
import { PHONE_MEALS } from './stringPlaces.ts'

const FULL_BEND = 16

export function lunchPath(grams: number): string {
  const place = PHONE_MEALS[LUNCH]
  const pulled = place + bendOf(grams) * FULL_BEND
  return `M${place} 0C${place} 25 ${pulled} 30 ${pulled} 50S${place} 75 ${place} 100`
}
