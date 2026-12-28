import { describe, expect, it } from 'vitest'
import { changeSinceFirstWeek, closestTo, placeOnChart, trendOf } from './weightTrend.ts'

describe('trendOf', () => {
  it('averages the weights of the last seven days, not the last seven weights', () => {
    const trend = trendOf([
      { date: '2026-12-01', kilograms: 90 },
      { date: '2026-12-07', kilograms: 80 },
      { date: '2026-12-08', kilograms: 82 },
    ])

    expect(trend.map((point) => point.average)).toEqual([90, 85, 81])
  })
})

describe('changeSinceFirstWeek', () => {
  it('compares averages, so a high first weight does not count as a loss', () => {
    const weights = [85, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80].map((kilograms, index) => ({
      date: `2026-12-${String(index + 1).padStart(2, '0')}`,
      kilograms,
    }))

    expect(changeSinceFirstWeek(trendOf(weights))).toBeCloseTo(80 - 565 / 7)
  })

  it('says nothing during the first week', () => {
    const weights = [
      { date: '2026-12-01', kilograms: 85 },
      { date: '2026-12-07', kilograms: 80 },
    ]

    expect(changeSinceFirstWeek(trendOf(weights))).toBeNull()
  })
})

describe('placeOnChart', () => {
  it('spaces the points by date', () => {
    const points = placeOnChart(
      trendOf([
        { date: '2026-12-01', kilograms: 80 },
        { date: '2026-12-02', kilograms: 80 },
        { date: '2026-12-05', kilograms: 80 },
      ]),
    )

    expect(points.map((point) => point.left)).toEqual([0, 25, 100])
    expect(points.map((point) => point.weightTop)).toEqual([50, 50, 50])
  })

  it('does not stretch a small change over the whole height', () => {
    const [first, last] = placeOnChart(
      trendOf([
        { date: '2026-12-01', kilograms: 81 },
        { date: '2026-12-20', kilograms: 80 },
      ]),
    )

    expect(last.weightTop - first.weightTop).toBeCloseTo(100 / 3)
  })

  it('fits a large change in the height', () => {
    const points = placeOnChart(
      trendOf([
        { date: '2026-12-01', kilograms: 90 },
        { date: '2026-12-20', kilograms: 80 },
      ]),
    )

    expect(points.map((point) => point.weightTop)).toEqual([0, 100])
    expect(closestTo(70, points).date).toBe('2026-12-20')
  })
})
