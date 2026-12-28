import { daysBetween } from '../diary/dates.ts'
import type { Client, ClientFollowUp } from './careApi.ts'
import { adherencePercent } from './followUp.ts'
import { sinceDay } from './formatSince.ts'

const IDLE_DAYS = 3
const LOW_ADHERENCE = 70

export type ClientStatus = {
  client: Client
  percent: number | null
  lastLogged: string
  idleDays: number
  isIdle: boolean
  isLow: boolean
}

export function statusOf(client: Client, followUp: ClientFollowUp | undefined, today: string): ClientStatus {
  const percent = followUp ? adherencePercent(followUp) : null
  const lastLoggedDate = followUp?.lastLoggedDate ?? null
  const idleDays = daysBetween(lastLoggedDate ?? sinceDay(client.since), today)
  const isIdle = idleDays >= IDLE_DAYS
  return {
    client,
    percent,
    lastLogged: lastLoggedDate ? lastLoggedLabel(idleDays, isIdle) : 'Nenhum registro ainda',
    idleDays,
    isIdle,
    isLow: percent !== null && percent < LOW_ADHERENCE,
  }
}

function lastLoggedLabel(days: number, isIdle: boolean): string {
  if (isIdle) return `Sem registro há ${days} dias`
  if (days <= 0) return 'Último registro hoje'
  return days === 1 ? 'Último registro ontem' : `Último registro há ${days} dias`
}

export function groupByAttention(statuses: ClientStatus[]): { attention: ClientStatus[]; onTrack: ClientStatus[] } {
  const needsAttention = ({ isIdle, isLow }: ClientStatus) => isIdle || isLow
  return {
    attention: statuses.filter(needsAttention).sort((a, b) => b.idleDays - a.idleDays),
    onTrack: statuses.filter((status) => !needsAttention(status)),
  }
}
