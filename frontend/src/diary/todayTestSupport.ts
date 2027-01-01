import { fetchMock } from '../session/testSupport.ts'
import type { DayStatusOfDate, DiaryDay } from './diaryApi.ts'
import { jsonResponse, planDay, rice } from './testSupport.ts'

export const TODAY = '2026-11-19'
export const spoon = { name: 'colher', pluralName: 'colheres', amount: 25 }
export const unit = { name: 'unidade', pluralName: 'unidades', amount: 45 }
export const egg = { ...rice, id: 'egg', name: 'Ovo cozido', measures: [{ id: 'egg-unit', own: false, ...unit }] }

type Server = {
  day?: (date: string) => DiaryDay
  fill?: (path: string) => Response
  statuses?: DayStatusOfDate[]
}

export function serve({ day = () => planDay, fill = () => jsonResponse(planDay), statuses = [] }: Server = {}) {
  fetchMock.mockImplementation(async (url, init) => {
    const path = String(url)
    const method = init?.method ?? 'GET'
    if (path.startsWith('/api/diary/days?')) return jsonResponse(statuses)
    if (path.startsWith('/api/foods?query=')) return jsonResponse([egg])
    if (path.endsWith('/measures')) return jsonResponse(path === '/api/foods/rice/measures' ? [{ id: 'm-spoon', own: false, ...spoon }] : [])
    if (path.includes('/plan') && method === 'POST') return fill(path)
    if (path.endsWith('/meals/eaten')) return jsonResponse(planDay)
    if (path.startsWith('/api/diary/entries/') && method === 'DELETE') return new Response(null, { status: 204 })
    if (path.startsWith('/api/diary/entries/')) return jsonResponse({})
    const date = path.replace('/api/diary/', '')
    return jsonResponse(day(date))
  })
}
