import { useState } from 'react'
import { errorMessage } from '../http.ts'
import { useAsyncResource, type Resource } from '../useAsyncResource.ts'
import type { PendingWrite } from '../offline/pendingWrites.ts'
import { todayIso } from './dates.ts'
import { fetchDay, fillDay, type DiaryDay } from './diaryApi.ts'
import { withMarks, withPendingMarks } from './pendingMarks.ts'

export type LoadedDay = {
  day: DiaryDay
  hasNoPlan: boolean
  fillFailure: string | null
}

export function revealKeyOf({ day }: LoadedDay): string {
  return `${day.date}:${day.meals.length > 0}`
}

async function loadDay(date: string, isFillAsked: boolean, signal: AbortSignal): Promise<LoadedDay> {
  const day = withPendingMarks(await fetchDay(date, signal))
  const today = todayIso()
  const isPast = date < today
  const shouldFill = day.meals.length === 0 && (isFillAsked || date <= today)
  if (!shouldFill) return { day, hasNoPlan: false, fillFailure: null }
  try {
    const filled = await fillDay(date, isFillAsked ? { eaten: isPast } : { inPeriodOnly: isPast })
    return { day: filled ?? day, hasNoPlan: filled === null, fillFailure: null }
  } catch (cause) {
    if (signal.aborted) throw cause
    return { day, hasNoPlan: false, fillFailure: errorMessage(cause) }
  }
}

export function useDiaryDay(date: string): {
  day: Resource<LoadedDay>
  reload: () => void
  fill: () => void
  showMark: (write: PendingWrite) => void
  showDay: (day: DiaryDay) => void
} {
  const [askedDate, setAskedDate] = useState<string | null>(null)
  const isFillAsked = askedDate === date
  const { resource, reload, update } = useAsyncResource(`${date}:${isFillAsked}`, (signal) => loadDay(date, isFillAsked, signal))

  function fill() {
    setAskedDate(date)
    reload()
  }

  function showMark(write: PendingWrite) {
    update((loaded) => ({ ...loaded, day: withMarks(loaded.day, [write]) }))
  }

  function showDay(shown: DiaryDay) {
    update((loaded) => (loaded.day.date === shown.date ? { ...loaded, day: withPendingMarks(shown) } : loaded))
  }

  return { day: resource, reload, fill, showMark, showDay }
}
