import { describe, expect, it } from 'vitest'
import type { ClientFollowUp } from './careApi.ts'
import { groupByAttention, statusOf } from './clientAttention.ts'

const TODAY = '2026-12-28'

function status(clientId: string, followUp: Partial<ClientFollowUp> | null, since = '2026-12-01T12:00:00Z') {
  const answer = followUp && { clientId, plannedItems: 10, followedItems: 9, lastLoggedDate: TODAY, ...followUp }
  return statusOf({ linkId: clientId, clientId, name: clientId, since }, answer ?? undefined, TODAY)
}

describe('statusOf', () => {
  it.each([
    [TODAY, 'Último registro hoje', false],
    ['2026-12-27', 'Último registro ontem', false],
    ['2026-12-26', 'Último registro há 2 dias', false],
    ['2026-12-25', 'Sem registro há 3 dias', true],
  ])('describes a last record on %s', (lastLoggedDate, label, isIdle) => {
    expect(status('ana', { lastLoggedDate })).toMatchObject({ lastLogged: label, isIdle })
  })

  it('waits three days from the link before a client without records needs attention', () => {
    const empty = { plannedItems: 0, followedItems: 0, lastLoggedDate: null }

    expect(status('elisa', empty, '2026-12-26T12:00:00Z')).toMatchObject({ lastLogged: 'Nenhum registro ainda', isIdle: false, percent: null })
    expect(status('elisa', empty, '2026-12-25T12:00:00Z')).toMatchObject({ lastLogged: 'Nenhum registro ainda', isIdle: true })
  })

  it('calls the adherence low below 70%', () => {
    expect(status('ana', { followedItems: 7 })).toMatchObject({ percent: 70, isLow: false })
    expect(status('ana', { plannedItems: 100, followedItems: 69 })).toMatchObject({ percent: 69, isLow: true })
  })

  it('has no adherence for a client the follow-up did not bring', () => {
    expect(status('ana', null)).toMatchObject({ percent: null, isLow: false })
  })
})

describe('groupByAttention', () => {
  it('puts who is idle or low first, the longest idle on top', () => {
    const { attention, onTrack } = groupByAttention([
      status('ana', {}),
      status('carla', { followedItems: 4 }),
      status('bruno', { lastLoggedDate: '2026-12-20' }),
    ])

    expect(attention.map(({ client }) => client.name)).toEqual(['bruno', 'carla'])
    expect(onTrack.map(({ client }) => client.name)).toEqual(['ana'])
  })
})
