import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { calls, fetchMock } from '../session/testSupport.ts'
import type { DiaryDay, DiaryEntry } from './diaryApi.ts'
import { losesChangesOnSwitch } from './diaryFormat.ts'
import { adjustedRice, jsonResponse, lunchRice, planDay } from './testSupport.ts'
import { serve, TODAY } from './todayTestSupport.ts'
import { TodayPage } from './TodayPage.tsx'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 10, 19, 12))
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('the options of a meal', () => {
  const plannedRice = { ...adjustedRice, id: 'planned-rice', origin: 'PLANNED' as const, planned: { ...adjustedRice.planned!, mealName: 'Almoço' } }

  function lunchOf(selectedOption: string, entry: DiaryEntry = plannedRice): DiaryDay {
    const [lunch, ...others] = planDay.meals
    return { ...planDay, meals: [{ ...lunch, entries: [entry], options: ['Com feijão', 'Sem feijão'], selectedOption }, ...others] }
  }

  function serveOptions(entry?: DiaryEntry) {
    let current = lunchOf('Com feijão', entry)
    serve({ day: () => current })
    const answer = fetchMock.getMockImplementation()!
    fetchMock.mockImplementation(async (url, init) => {
      if (!String(url).endsWith('/meals/option')) return answer(url, init)
      current = lunchOf((JSON.parse(String(init?.body)) as { optionName: string }).optionName)
      return jsonResponse(current)
    })
  }

  const sent = () => calls(`/api/diary/${TODAY}/meals/option`, 'POST')
  const lunch = (option: string) => screen.findByRole('button', { name: `Almoço ${option}` })

  async function pick(from: string, to: string) {
    fireEvent.keyDown(await lunch(from), { key: 'Enter' })
    fireEvent.click(await screen.findByRole('menuitemradio', { name: to }))
  }

  it('opens from the name of the meal, only in the meal that has them', async () => {
    serveOptions()
    render(<TodayPage />)

    fireEvent.keyDown(await lunch('Com feijão'), { key: 'Enter' })

    expect(await screen.findByRole('menuitemradio', { name: 'Com feijão' })).toBeChecked()
    expect(screen.getAllByRole('menuitemradio')).toHaveLength(2)
    expect(within(screen.getByRole('heading', { name: 'Jantar', hidden: true })).queryByRole('button', { hidden: true })).not.toBeInTheDocument()
  })

  it('switches at once when nothing would be lost', async () => {
    serveOptions()
    render(<TodayPage />)

    await pick('Com feijão', 'Sem feijão')

    await waitFor(() => expect(sent()).toHaveLength(1))
    expect(JSON.parse(String(sent()[0][1]?.body))).toEqual({ mealName: 'Almoço', optionName: 'Sem feijão' })
    await waitFor(async () => expect(await lunch('Sem feijão')).toBeEnabled())
  })

  it('brings the new option in from its side, as when the day changes, and is still when the day opens', async () => {
    serveOptions()
    render(<TodayPage />)
    await lunch('Com feijão')
    const list = () => screen.getByRole('checkbox', { name: 'Arroz, tipo 1, cozido comido' }).closest('ul')
    expect(list()).not.toHaveClass('enter-from-right')

    await pick('Com feijão', 'Sem feijão')
    await waitFor(() => expect(list()).toHaveClass('enter-from-right'))

    await waitFor(async () => expect(await lunch('Sem feijão')).toBeEnabled())
    await pick('Sem feijão', 'Com feijão')
    await waitFor(() => expect(list()).toHaveClass('enter-from-left'))
  })

  it('sends nothing for the option that is already chosen', async () => {
    serveOptions()
    render(<TodayPage />)

    await pick('Com feijão', 'Com feijão')

    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    expect(sent()).toHaveLength(0)
  })

  it('cannot be opened again while the switch is being sent', async () => {
    serveOptions()
    const answer = fetchMock.getMockImplementation()!
    fetchMock.mockImplementation(async (url, init) => (String(url).endsWith('/meals/option') ? new Promise<Response>(() => {}) : answer(url, init)))
    render(<TodayPage />)

    await pick('Com feijão', 'Sem feijão')

    expect(await screen.findByRole('button', { name: 'Almoço Trocando a opção Sem feijão' })).toBeDisabled()
  })

  it.each([
    ['eaten', { eaten: true }],
    ['changed', { origin: 'ADJUSTED' as const }],
  ])('asks first when something was %s', async (_case, change) => {
    serveOptions({ ...plannedRice, ...change })
    render(<TodayPage />)

    await pick('Com feijão', 'Sem feijão')
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(sent()).toHaveLength(0)

    await pick('Com feijão', 'Sem feijão')
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Trocar' }))

    await waitFor(() => expect(sent()).toHaveLength(1))
    expect(await lunch('Sem feijão')).toBeInTheDocument()
  })

  it('goes back to the option of the day and says why when the switch fails', async () => {
    serveOptions()
    const answer = fetchMock.getMockImplementation()!
    fetchMock.mockImplementation(async (url, init) =>
      String(url).endsWith('/meals/option') ? jsonResponse({ detail: 'The option is gone' }, 404) : answer(url, init),
    )
    render(<TodayPage />)

    await pick('Com feijão', 'Sem feijão')

    expect(await screen.findByRole('alert')).toHaveTextContent('The option is gone')
    expect(await lunch('Com feijão')).toBeEnabled()
  })

  it('cannot be switched without internet', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    serveOptions()
    render(<TodayPage />)

    fireEvent.keyDown(await lunch('Com feijão'), { key: 'Enter' })

    expect(await screen.findByRole('menuitemradio', { name: 'Sem feijão' })).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByText('Conecte-se para trocar de opção.')).toBeInTheDocument()
  })
})

describe('losesChangesOnSwitch', () => {
  it('sees what was moved to another meal and ignores the extras', () => {
    const ofLunch = { ...adjustedRice, origin: 'PLANNED' as const, planned: { ...adjustedRice.planned!, mealName: 'Almoço' } }
    const dayWith = (...entries: DiaryEntry[]) => ({ ...planDay, meals: [{ ...planDay.meals[0], entries }] })

    expect(losesChangesOnSwitch(dayWith(ofLunch, lunchRice), 'Almoço')).toBe(false)
    expect(losesChangesOnSwitch(dayWith({ ...ofLunch, mealName: 'Jantar' }), 'Almoço')).toBe(true)
  })
})
