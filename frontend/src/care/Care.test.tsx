import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App.tsx'
import { shiftDay, todayIso } from '../diary/dates.ts'
import { jsonResponse } from '../diary/testSupport.ts'
import { cutting, summary } from '../plans/testSupport.ts'
import { calls, fetchMock, USER } from '../session/testSupport.ts'
import { setWide } from '../mediaQueryTestSupport.ts'
import { clearResourceCache } from '../useAsyncResource.ts'
import { restoreKeptInvite } from './pendingInvite.ts'

const PAULA = { name: 'Paula Reis', crn: '123', crnRegion: 3 }
const SINCE = '2026-12-08T12:00:00Z'

function serve({ professional = false, accept = 204, clientSince = '2026-12-01T12:00:00Z' } = {}) {
  let clients = [{ linkId: 'link-1', clientId: 'client-1', name: 'Marina Costa', since: clientSince }]
  const followUps = [{ clientId: 'client-1', plannedItems: 10, followedItems: 9, lastLoggedDate: todayIso() }]
  let nutritionist: unknown = { ...PAULA, linkId: 'link-2', since: SINCE }
  fetchMock.mockImplementation(async (url, init) => {
    const path = String(url)
    if (path === '/api/me') return jsonResponse(USER)
    if (path === '/api/me/professional') return jsonResponse({ profile: professional ? { crn: '123', crnRegion: 3 } : null })
    if (path === '/api/care/invites') return jsonResponse({ code: 'abc', expiresAt: SINCE }, 201)
    if (path === '/api/care/invites/lookup') {
      return String(init?.body).includes('gone') ? new Response(null, { status: 404 }) : jsonResponse(PAULA)
    }
    if (path === '/api/care/invites/accept') return new Response(null, { status: accept })
    if (path === '/api/care/clients') return jsonResponse(clients)
    if (path === '/api/care/clients/diary') return jsonResponse(followUps)
    if (path.includes('/diary?from=')) {
      const zero = { kcal: 0, protein: 0, carbohydrate: 0, fat: 0 }
      const summary = { loggedDays: 0, plannedDays: 0, eatenAverage: zero, plannedAverage: zero, days: [] }
      return jsonResponse({ since: '2026-12-01', summary, plannedItems: 0, followedItems: 0, changedItems: 0, changes: [], chosenOptions: [] })
    }
    if (path === '/api/care/nutritionist') return jsonResponse({ nutritionist })
    if (path.startsWith('/api/care/links/')) {
      clients = []
      nutritionist = null
      return new Response(null, { status: 204 })
    }
    return jsonResponse([])
  })
}

async function openPlans(): Promise<HTMLElement> {
  fireEvent.keyDown(await screen.findByRole('button', { name: /^Planos/ }), { key: 'Enter' })
  return screen.findByRole('menu')
}

function openAt(hash: string) {
  window.history.replaceState(null, '', `/${hash}`)
  render(<App />)
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  sessionStorage.clear()
  window.history.replaceState(null, '', '/')
})

describe('the invite', () => {
  it('says who invites and what will be shared, and accepts only on the button', async () => {
    serve()
    openAt('#convite/abc')

    expect(await screen.findByText('Paula Reis')).toBeInTheDocument()
    expect(screen.getByText(/o seu peso, a partir de hoje/)).toBeInTheDocument()
    expect(calls('/api/care/invites/accept', 'POST')).toHaveLength(0)

    fireEvent.click(screen.getByRole('button', { name: 'Aceitar' }))

    await waitFor(() => expect(window.location.hash).toBe('#perfil/nutricionista'))
    expect(JSON.parse(String(calls('/api/care/invites/accept', 'POST')[0][1]?.body))).toEqual({ code: 'abc' })
  })

  it('does not show the answer from before the invite was accepted', async () => {
    let asked = 0
    fetchMock.mockImplementation(async (url) => {
      const path = String(url)
      if (path === '/api/me') return jsonResponse(USER)
      if (path === '/api/me/professional') return jsonResponse({ profile: null })
      if (path === '/api/care/invites/lookup') return jsonResponse(PAULA)
      if (path === '/api/care/invites/accept') return new Response(null, { status: 204 })
      if (path === '/api/care/nutritionist') {
        asked += 1
        return asked === 1 ? jsonResponse({ nutritionist: null }) : new Promise<Response>(() => {})
      }
      return jsonResponse([])
    })
    openAt('#perfil/nutricionista')
    await screen.findByText(/Você não tem um nutricionista/)
    window.location.hash = '#convite/abc'

    fireEvent.click(await screen.findByRole('button', { name: 'Aceitar' }))

    expect(await screen.findByLabelText('Carregando o nutricionista')).toBeInTheDocument()
    expect(screen.queryByText(/Você não tem um nutricionista/)).not.toBeInTheDocument()
  })

  it('explains an invite that is no longer open', async () => {
    serve()
    openAt('#convite/gone')

    expect(await screen.findByText(/não existe, expirou ou já foi usado/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Aceitar' })).not.toBeInTheDocument()
  })

  it('explains that there is already a nutritionist', async () => {
    serve({ accept: 400 })
    openAt('#convite/abc')

    fireEvent.click(await screen.findByRole('button', { name: 'Aceitar' }))

    expect(await screen.findByText(/Você já tem um nutricionista/)).toBeInTheDocument()
  })

  it('is kept while the person signs in and brought back only once', async () => {
    serve()
    fetchMock.mockImplementation(async () => new Response(null, { status: 401 }))
    openAt('#convite/abc')
    await screen.findByRole('link', { name: 'Continuar com Google' })
    window.history.replaceState(null, '', '/')

    restoreKeptInvite()
    expect(window.location.hash).toBe('#convite/abc')

    window.history.replaceState(null, '', '/')
    restoreKeptInvite()
    expect(window.location.hash).toBe('')
  })

  it('does not pull back someone who is signed in and moved on', async () => {
    serve()
    openAt('#convite/abc')
    await screen.findByText('Paula Reis')
    window.history.replaceState(null, '', '/#peso')

    restoreKeptInvite()

    expect(window.location.hash).toBe('#peso')
  })
})

describe('the clients of a nutritionist', () => {
  it('makes a link to send', async () => {
    serve({ professional: true })
    openAt('#consultorio')

    fireEvent.click(await screen.findByRole('button', { name: 'Convidar paciente' }))

    const link = await screen.findByLabelText('Link do convite')
    expect((link as HTMLInputElement).value).toContain('#convite/abc')
  })

  function answer(path: string, response: () => Response) {
    const others = fetchMock.getMockImplementation()!
    fetchMock.mockImplementation(async (url, init) => (String(url) === path ? response() : others(url, init)))
  }

  it('separates who needs attention from who is on track', async () => {
    serve({ professional: true })
    const since = '2026-12-01T12:00:00Z'
    const names = ['Ana', 'Bruno', 'Carla']
    answer('/api/care/clients', () => jsonResponse(names.map((name) => ({ linkId: name, clientId: name, name, since }))))
    answer('/api/care/clients/diary', () =>
      jsonResponse([
        { clientId: 'Ana', plannedItems: 10, followedItems: 9, lastLoggedDate: todayIso() },
        { clientId: 'Bruno', plannedItems: 10, followedItems: 8, lastLoggedDate: shiftDay(todayIso(), -6) },
        { clientId: 'Carla', plannedItems: 10, followedItems: 4, lastLoggedDate: todayIso() },
      ]),
    )
    openAt('#consultorio')

    const attention = within(await screen.findByRole('list', { name: 'Precisam de atenção' })).getAllByRole('link')
    expect(attention.map((link) => link.textContent)).toEqual([
      'BrunoSem registro há 6 dias80% de adesão',
      'CarlaÚltimo registro hoje40% de adesão',
    ])
    const onTrack = within(screen.getByRole('list', { name: 'Em dia' })).getAllByRole('link')
    expect(onTrack.map((link) => link.textContent)).toEqual(['AnaÚltimo registro hoje90% de adesão'])
    expect(screen.queryByRole('button', { name: /Encerrar/ })).not.toBeInTheDocument()
  })

  it('still lists the clients when the adherence does not load, and tries again', async () => {
    serve({ professional: true })
    let isDown = true
    answer('/api/care/clients/diary', () => (isDown ? new Response(null, { status: 500 }) : jsonResponse([])))
    openAt('#consultorio')

    expect(await screen.findByText('Não foi possível carregar a adesão')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Marina Costa' })).toHaveAttribute('href', '#consultorio/client-1')
    isDown = false

    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))

    expect(await screen.findByRole('link', { name: /^Marina Costa.*Nenhum registro ainda/ })).toBeInTheDocument()
  })

  it('ends a link from the page of the client, only after the confirmation, and goes back to the list', async () => {
    serve({ professional: true })
    openAt('#consultorio/client-1')
    fireEvent.click(await screen.findByRole('button', { name: 'Encerrar vínculo' }))
    expect(calls('/api/care/links/link-1', 'DELETE')).toHaveLength(0)

    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Encerrar' }))

    expect(await screen.findByText('Nenhum paciente ainda')).toBeInTheDocument()
    expect(window.location.hash).toBe('#consultorio')
    expect(calls('/api/care/links/link-1', 'DELETE')).toHaveLength(1)
  })

  it('stays on the page of the client when the link does not end', async () => {
    serve({ professional: true })
    answer('/api/care/links/link-1', () => new Response(null, { status: 500 }))
    openAt('#consultorio/client-1')
    fireEvent.click(await screen.findByRole('button', { name: 'Encerrar vínculo' }))

    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Encerrar' }))

    expect(await screen.findByText('Não foi possível encerrar o vínculo')).toBeInTheDocument()
    expect(window.location.hash).toBe('#consultorio/client-1')
  })
})

describe('the plans of a client', () => {
  const CLIENT_PLANS = '/api/care/clients/client-1/plans'
  const written = { ...cutting, name: 'Cutting da Marina', managed: true }

  beforeEach(() => setWide(true))

  function serveClient(plans = [summary(written)]) {
    serve({ professional: true })
    const answer = fetchMock.getMockImplementation()!
    fetchMock.mockImplementation(async (url, init) => {
      const path = String(url)
      if (path === CLIENT_PLANS) return jsonResponse(init?.method === 'POST' ? written : plans, init?.method === 'POST' ? 201 : 200)
      if (path.startsWith(`${CLIENT_PLANS}/`)) return jsonResponse(written)
      return answer(url, init)
    })
  }

  it('opens from the list of clients and shows the plans written for them', async () => {
    serveClient()
    openAt('#consultorio')
    expect(await screen.findByRole('link', { name: /^Marina Costa/ })).toHaveAttribute('href', '#consultorio/client-1')
    act(() => {
      window.location.hash = '#consultorio/client-1'
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })

    expect(await screen.findByRole('heading', { level: 1, name: 'Marina Costa' })).toBeInTheDocument()
    const plan = within(await openPlans()).getByRole('menuitem', { name: /^Cutting da Marina/ })
    expect(plan).toHaveAttribute('href', '#consultorio/client-1/plan-1')
  })

  it('edits a plan through the routes of the client', async () => {
    serveClient()
    openAt('#consultorio/client-1/plan-1')

    fireEvent.click(await screen.findByRole('button', { name: 'Editar' }))
    const form = await screen.findByRole('form', { name: 'Plano' })
    fireEvent.change(within(form).getByLabelText('Nome do plano'), { target: { value: 'Novo nome' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Salvar plano' }))

    await waitFor(() => expect(calls(`${CLIENT_PLANS}/plan-1`, 'PUT')).toHaveLength(1))
    expect(calls('/api/plans/plan-1', 'PUT')).toHaveLength(0)
  })

  it('deletes a plan only after the confirmation', async () => {
    serveClient()
    openAt('#consultorio/client-1/plan-1')
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir' }))
    expect(calls(`${CLIENT_PLANS}/plan-1`, 'DELETE')).toHaveLength(0)

    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Excluir' }))

    await waitFor(() => expect(calls(`${CLIENT_PLANS}/plan-1`, 'DELETE')).toHaveLength(1))
  })

  it('goes back to the list after deleting, without flashing an error', async () => {
    let deleted = false
    serve({ professional: true })
    const answer = fetchMock.getMockImplementation()!
    fetchMock.mockImplementation(async (url, init) => {
      const path = String(url)
      if (path === CLIENT_PLANS) return jsonResponse(deleted ? [] : [summary(written)])
      if (path === `${CLIENT_PLANS}/plan-1`) {
        if (init?.method === 'DELETE') {
          deleted = true
          return new Response(null, { status: 204 })
        }
        return deleted ? jsonResponse({ status: 404, detail: 'Plan not found' }, 404) : jsonResponse(written)
      }
      return answer(url, init)
    })
    openAt('#consultorio/client-1/plan-1')
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir' }))
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Excluir' }))

    expect(await screen.findByText(/Nenhum plano seu ainda/)).toBeInTheDocument()
    expect(window.location.hash).toBe('#consultorio/client-1')
    expect(screen.queryByText('Não foi possível abrir o plano')).not.toBeInTheDocument()
    expect(fetchMock.mock.calls.filter(([url, init]) => url === `${CLIENT_PLANS}/plan-1` && !init?.method)).toHaveLength(1)
  })

  it('slides between the clients, the plans of one and a plan', async () => {
    serveClient()
    openAt('#consultorio')
    await screen.findByRole('link', { name: /^Marina Costa/ })
    const go = (hash: string) =>
      act(() => {
        window.location.hash = hash
        window.dispatchEvent(new HashChangeEvent('hashchange'))
      })

    go('#consultorio/client-1')
    const plan = await screen.findByRole('button', { name: 'Planos, ativo: Cutting da Marina' })
    expect(plan.closest('.enter-from-right')).not.toBeNull()

    go('#consultorio')
    const client = await screen.findByRole('link', { name: /^Marina Costa/ })
    expect(client.closest('.enter-from-left')).not.toBeNull()
  })

  it('lists the active plan first', async () => {
    serveClient([{ ...summary(written), id: 'plan-2', name: 'Antigo', active: false }, summary(written)])
    openAt('#consultorio/client-1')

    const plans = within(await openPlans()).getAllByRole('menuitem')
    expect(plans.map((plan) => plan.textContent)).toEqual(['Cutting da MarinaAtivo', 'Antigo', 'Novo plano'])
  })

  it('lets the nutritionist try again when the plans do not load', async () => {
    serveClient()
    const answer = fetchMock.getMockImplementation()!
    let isDown = true
    fetchMock.mockImplementation(async (url, init) => {
      if (String(url) === CLIENT_PLANS && isDown) return new Response(null, { status: 500 })
      return answer(url, init)
    })
    openAt('#consultorio/client-1')
    await screen.findByText('Não foi possível carregar os planos')
    isDown = false

    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))

    expect(await screen.findByRole('button', { name: 'Planos, ativo: Cutting da Marina' })).toBeInTheDocument()
  })

  it('warns when the client is not using any of them', async () => {
    serveClient([{ ...summary(written), active: false }])
    openAt('#consultorio/client-1')

    expect(await screen.findByRole('button', { name: 'Planos, nenhum ativo' })).toHaveTextContent('Nenhum plano ativo')
    expect(screen.queryByRole('button', { name: 'Editar plano' })).not.toBeInTheDocument()
  })

  it('leaves creating and editing to the computer on a phone', async () => {
    setWide(false)
    serveClient()
    openAt('#consultorio/client-1')
    expect(within(await openPlans()).queryByRole('menuitem', { name: 'Novo plano' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Editar plano', hidden: true })).not.toBeInTheDocument()

    act(() => {
      window.location.hash = '#consultorio/client-1/plan-1'
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })

    expect(await screen.findByText('Para criar ou editar o plano, use o computador.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Editar', hidden: true })).not.toBeInTheDocument()
  })
})

describe('the follow-up of a client', () => {
  const macros = { kcal: 1800, protein: 100, carbohydrate: 200, fat: 50 }
  const entry = {
    id: 'e1',
    date: '2026-12-08',
    mealName: 'Almoço',
    foodId: 'potato',
    foodName: 'Batata',
    quantity: { amount: 200, unit: 'GRAM' },
    macros,
    origin: 'SWAPPED',
    planned: { foodId: 'rice', foodName: 'Arroz', quantity: { amount: 100, unit: 'GRAM' }, macros },
    eaten: true,
    alternatives: [],
  }

  function serveWeek(plannedItems = 8) {
    serve({ professional: true })
    const answer = fetchMock.getMockImplementation()!
    fetchMock.mockImplementation(async (url, init) => {
      const path = String(url)
      if (path.startsWith('/api/care/clients/client-1/diary')) {
        return jsonResponse({
          since: '2026-12-01',
          summary: { loggedDays: 3, plannedDays: 3, eatenAverage: macros, plannedAverage: { ...macros, kcal: 2000 }, days: [] },
          plannedItems,
          followedItems: plannedItems === 0 ? 0 : 6,
          changedItems: plannedItems === 0 ? 0 : 1,
          changes: plannedItems === 0 ? [] : [entry],
          chosenOptions: [],
        })
      }
      if (path === '/api/care/clients/client-1/weights') {
        return jsonResponse([
          { date: '2026-12-02', kilograms: 82 },
          { date: '2026-12-09', kilograms: 80.5 },
        ])
      }
      if (path === '/api/care/clients/client-1/plans') return jsonResponse([])
      return answer(url, init)
    })
  }

  it('shows the adherence of the week, what changed and the weight', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 13, 12))
    serveWeek()
    openAt('#consultorio/client-1')

    expect(await screen.findByText('75%')).toBeInTheDocument()
    expect(screen.getByText('5 como no plano · 1 trocados ou ajustados · 2 pulados ou não marcados')).toBeInTheDocument()
    expect(screen.getByText('Dias marcados: 3 de 7')).toBeInTheDocument()
    const deviation = within(screen.getByRole('list', { name: 'O que mais saiu do plano' })).getByRole('button')
    expect(deviation).toHaveTextContent('Arroz → BatataAlmoço · 100g → 200g1x')
    expect(screen.getByRole('list', { name: 'Calorias por dia' })).toBeInTheDocument()
    expect(await screen.findByText('Peso, média de 7 dias')).toBeInTheDocument()
    expect(screen.getByText('-1,5 kg')).toBeInTheDocument()
    expect(within(screen.getByRole('list', { name: 'Pesos' })).getAllByRole('listitem')).toHaveLength(2)
  })

  it('shows the weight of the day under the pointer', async () => {
    serveWeek()
    openAt('#consultorio/client-1')
    const chart = await screen.findByTestId('weight-chart')
    vi.spyOn(chart, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 96))

    fireEvent.pointerMove(chart, { clientX: 5, pointerType: 'mouse' })
    expect(chart).toHaveTextContent('2 dezPeso82 kgMédia82 kg')

    fireEvent.pointerLeave(chart, { pointerType: 'mouse' })
    expect(chart.textContent).toBe('')
  })

  it('asks for the week before when the arrow is pressed', async () => {
    serveWeek()
    openAt('#consultorio/client-1')
    await screen.findByText('75%')
    const weeks = () => fetchMock.mock.calls.map(([url]) => String(url)).filter((url) => url.includes('/diary?from='))
    const first = weeks()[0]

    fireEvent.click(screen.getByRole('button', { name: 'Semana anterior' }))

    await waitFor(() => expect(weeks().some((url) => url !== first)).toBe(true))
    expect(screen.getByRole('button', { name: 'Próxima semana' })).toBeEnabled()
  })

  it('shows the most frequent deviations and the rest on demand', async () => {
    serveWeek()
    const answer = fetchMock.getMockImplementation()!
    fetchMock.mockImplementation(async (url, init) => {
      if (!String(url).includes('/diary?from=')) return answer(url, init)
      const changes = Array.from({ length: 7 }, (_, index) => ({ ...entry, id: `e${index}`, foodName: `Comida ${index}` }))
      const summary = { loggedDays: 3, plannedDays: 3, eatenAverage: macros, plannedAverage: macros, days: [] }
      return jsonResponse({ since: '2026-12-01', summary, plannedItems: 8, followedItems: 6, changedItems: 1, changes, chosenOptions: [] })
    })
    openAt('#consultorio/client-1')

    const list = await screen.findByRole('list', { name: 'O que mais saiu do plano' })
    expect(within(list).getAllByRole('button')).toHaveLength(5)

    fireEvent.click(screen.getByRole('button', { name: 'Ver todos (7)' }))

    expect(within(list).getAllByRole('button')).toHaveLength(7)
  })

  it('shows the meal options that were eaten, and nothing when there were none', async () => {
    serveWeek()
    openAt('#consultorio/client-1')
    await screen.findByText('75%')
    expect(screen.queryByText('Opções escolhidas')).not.toBeInTheDocument()
    cleanup()
    clearResourceCache()

    const answer = fetchMock.getMockImplementation()!
    fetchMock.mockImplementation(async (url, init) => {
      const response = await answer(url, init)
      if (!String(url).includes('/diary?from=')) return response
      const chosenOptions = [
        { date: '2026-12-08', mealName: 'Almoço', optionName: 'Sem feijão' },
        { date: '2026-12-07', mealName: 'Almoço', optionName: 'Com feijão' },
        { date: '2026-12-09', mealName: 'Almoço', optionName: 'Com feijão' },
      ]
      return jsonResponse({ ...(await response.json()), chosenOptions })
    })
    openAt('#consultorio/client-1')

    const list = await screen.findByRole('list', { name: 'Opções escolhidas' })
    expect(within(list).getAllByRole('button').map((row) => row.textContent)).toEqual(['Com feijãoAlmoço2x', 'Sem feijãoAlmoço1x'])
  })

  it('opens a deviation to show each day', async () => {
    serveWeek()
    openAt('#consultorio/client-1')
    const deviation = await screen.findByRole('button', { name: /Arroz → Batata/ })
    expect(screen.queryByRole('list', { name: 'Dias de Arroz → Batata' })).not.toBeInTheDocument()

    fireEvent.click(deviation)

    expect(deviation).toHaveAttribute('aria-expanded', 'true')
    expect(within(screen.getByRole('list', { name: 'Dias de Arroz → Batata' })).getByRole('listitem')).toHaveTextContent('ter, 8 dez200g')

    fireEvent.click(deviation)
    expect(screen.queryByRole('list', { name: 'Dias de Arroz → Batata' })).not.toBeInTheDocument()
  })

  it('keeps the week on screen while the next one loads and slides it in from its side', async () => {
    serveWeek()
    const answer = fetchMock.getMockImplementation()!
    let release = () => {}
    const released = new Promise<void>((resolve) => (release = resolve))
    let isFirstWeek = true
    fetchMock.mockImplementation(async (url, init) => {
      if (!String(url).includes('/diary?from=') || isFirstWeek) {
        if (String(url).includes('/diary?from=')) isFirstWeek = false
        return answer(url, init)
      }
      await released
      return answer(url, init)
    })
    openAt('#consultorio/client-1')
    const shown = await screen.findByText('75%')
    expect(shown.closest('.enter-from-left')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Semana anterior' }))

    expect(shown).toBeInTheDocument()
    expect(screen.queryByLabelText('Carregando a semana do paciente')).not.toBeInTheDocument()

    await act(async () => release())
    await waitFor(() => expect(screen.getByText('75%').closest('.enter-from-left')).not.toBeNull())
  })

  it('opens on the first week of a client linked on a Monday', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 14, 12))
    serve({ professional: true, clientSince: '2026-12-14T12:00:00Z' })
    openAt('#consultorio/client-1')

    expect(await screen.findByRole('heading', { name: 'Semana de 14 a 20 de dez.' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Semana anterior' })).toBeDisabled()
  })

  it('does not go before the link even when a week does not load', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 3, 12))
    serve({ professional: true })
    const answer = fetchMock.getMockImplementation()!
    fetchMock.mockImplementation(async (url, init) =>
      String(url).includes('/diary?from=') ? new Response(null, { status: 500 }) : answer(url, init),
    )
    openAt('#consultorio/client-1')

    expect(await screen.findByText('Não foi possível carregar a semana')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Semana anterior' })).toBeDisabled()
  })

  it('says when the person is not a client', async () => {
    serve({ professional: true })
    openAt('#consultorio/someone-else')

    expect(await screen.findByText('Você não acompanha essa pessoa.')).toBeInTheDocument()
  })

  it('opens on the week of yesterday, so a Monday is not empty', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 14, 12))
    serveWeek()
    openAt('#consultorio/client-1')

    expect(await screen.findByRole('heading', { name: 'Semana de 7 a 13 de dez.' })).toBeInTheDocument()
  })

  it('counts only the days that could have been marked', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 2, 12))
    serveWeek()
    openAt('#consultorio/client-1')

    expect(await screen.findByText('Dias marcados: 3 de 2')).toBeInTheDocument()
  })

  it('stays on the same week after opening a plan and coming back', async () => {
    setWide(true)
    serveWeek()
    const answer = fetchMock.getMockImplementation()!
    const plan = { ...cutting, name: 'Cutting da Marina', managed: true }
    fetchMock.mockImplementation(async (url, init) => {
      const path = String(url)
      if (path === '/api/care/clients/client-1/plans') return jsonResponse([summary(plan)])
      if (path === '/api/care/clients/client-1/plans/plan-1') return jsonResponse(plan)
      return answer(url, init)
    })
    openAt('#consultorio/client-1')
    fireEvent.click(await screen.findByRole('button', { name: 'Semana anterior' }))
    const title = () => screen.getByRole('heading', { name: /^Semana de/ }).textContent
    const chosen = title()
    const go = (hash: string) =>
      act(() => {
        window.location.hash = hash
        window.dispatchEvent(new HashChangeEvent('hashchange'))
      })

    go('#consultorio/client-1/plan-1')
    await screen.findByRole('button', { name: 'Editar' })
    go('#consultorio/client-1')

    await screen.findByRole('heading', { name: /^Semana de/ })
    expect(title()).toBe(chosen)
  })

  it('says there is nothing to measure in a week without marked days', async () => {
    serveWeek(0)
    openAt('#consultorio/client-1')

    expect(await screen.findByText('Nada fora do plano nesta semana.')).toBeInTheDocument()
    expect(screen.getByText('Sem dados')).toBeInTheDocument()
  })

  it('says that no day was marked in an empty week', async () => {
    serve({ professional: true })
    openAt('#consultorio/client-1')

    expect(await screen.findByText('Nenhum dia marcado')).toBeInTheDocument()
  })

  it('edits the active plan without opening it', async () => {
    serveWeek()
    const answer = fetchMock.getMockImplementation()!
    const plan = { ...cutting, name: 'Cutting da Marina', managed: true }
    fetchMock.mockImplementation(async (url, init) => {
      const path = String(url)
      if (path === '/api/care/clients/client-1/plans') return jsonResponse([summary(plan)])
      if (path === '/api/care/clients/client-1/plans/plan-1') return jsonResponse(plan)
      return answer(url, init)
    })
    setWide(true)
    openAt('#consultorio/client-1')

    fireEvent.click(await screen.findByRole('button', { name: 'Editar plano' }))

    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(await screen.findByText(/valem a partir do próximo dia/)).toBeInTheDocument()
  })
})

describe('a plan written by the nutritionist, seen by the client', () => {
  const mine = { ...cutting, managed: true }

  function servePlan() {
    serve()
    const answer = fetchMock.getMockImplementation()!
    fetchMock.mockImplementation(async (url, init) => {
      const path = String(url)
      if (path === '/api/plans') return jsonResponse([summary(mine)])
      if (path === '/api/plans/plan-1') return jsonResponse(mine)
      return answer(url, init)
    })
  }

  it('can be read but not edited or deleted, on a phone as well', async () => {
    servePlan()
    openAt('#plano')
    expect(await screen.findByRole('link', { name: 'Ver' })).toHaveAttribute('href', '#plano/plan-1')
    expect(screen.queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Excluir' })).not.toBeInTheDocument()

    act(() => {
      window.location.hash = '#plano/plan-1'
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })

    expect(await screen.findByRole('heading', { name: 'Almoço' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('button', { name: 'Mais ações' }), { key: 'ArrowDown' })
    expect(within(await screen.findByRole('menu')).queryByRole('menuitem', { name: 'Excluir' })).not.toBeInTheDocument()
  })
})

describe('my nutritionist', () => {
  it('shows who follows me and lets me end it', async () => {
    serve()
    openAt('#perfil/nutricionista')
    expect(await screen.findByText('Paula Reis')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Encerrar vínculo' }))
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Encerrar' }))

    expect(await screen.findByText(/Você não tem um nutricionista/)).toBeInTheDocument()
    expect(calls('/api/care/links/link-2', 'DELETE')).toHaveLength(1)
  })
})
