import { shiftDay, toDate } from '../diary/dates.ts'
import type { Weight } from '../weight/weightApi.ts'

const AVERAGED_DAYS = 7
const LEAST_SHOWN_KILOGRAMS = 3

export type TrendPoint = Weight & { average: number }

export type PlacedPoint = TrendPoint & { left: number; weightTop: number; averageTop: number }

export function trendOf(weights: Weight[]): TrendPoint[] {
  return weights.map((weight) => {
    const from = shiftDay(weight.date, 1 - AVERAGED_DAYS)
    const recent = weights.filter(({ date }) => date >= from && date <= weight.date)
    const total = recent.reduce((sum, { kilograms }) => sum + kilograms, 0)
    return { ...weight, average: total / recent.length }
  })
}

export function changeSinceFirstWeek(trend: TrendPoint[]): number | null {
  const afterFirstWeek = shiftDay(trend[0].date, AVERAGED_DAYS)
  const latest = trend[trend.length - 1]
  if (latest.date < afterFirstWeek) return null
  const firstWeek = trend.filter(({ date }) => date < afterFirstWeek)
  return latest.average - firstWeek[firstWeek.length - 1].average
}

export function placeOnChart(points: TrendPoint[]): PlacedPoint[] {
  const kilograms = points.map((point) => point.kilograms)
  const lowest = Math.min(...kilograms)
  const highest = Math.max(...kilograms)
  const middle = (lowest + highest) / 2
  const shown = Math.max(LEAST_SHOWN_KILOGRAMS, highest - lowest)
  const start = toDate(points[0].date).getTime()
  const duration = toDate(points[points.length - 1].date).getTime() - start
  const topOf = (value: number) => 50 - ((value - middle) / shown) * 100

  return points.map((point) => ({
    ...point,
    left: ((toDate(point.date).getTime() - start) / duration) * 100,
    weightTop: topOf(point.kilograms),
    averageTop: topOf(point.average),
  }))
}

export function closestTo(left: number, points: PlacedPoint[]): PlacedPoint {
  return points.reduce((closest, point) => (Math.abs(point.left - left) < Math.abs(closest.left - left) ? point : closest))
}
