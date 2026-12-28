import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App.tsx'
import { jsonResponse } from '../diary/testSupport.ts'
import { calls, fetchMock, USER } from '../session/testSupport.ts'
import { restoreKeptInvite } from './pendingInvite.ts'

const PAULA = { name: 'Paula Reis', crn: '123', crnRegion: 3 }
const SINCE = '2026-12-08T12:00:00Z'

function serve({ professional = false, accept = 204 } = {}) {
  let clients = [{ linkId: 'link-1', name: 'Marina Costa', since: SINCE }]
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
    if (path === '/api/care/nutritionist') return jsonResponse({ nutritionist })
    if (path.startsWith('/api/care/links/')) {
      clients = []
      nutritionist = null
      return new Response(null, { status: 204 })
    }
    return jsonResponse([])
  })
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

  it('ends a link only after the confirmation', async () => {
    serve({ professional: true })
    openAt('#consultorio')
    fireEvent.click(await screen.findByRole('button', { name: 'Encerrar' }))
    expect(calls('/api/care/links/link-1', 'DELETE')).toHaveLength(0)

    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Encerrar vínculo' }))

    expect(await screen.findByText('Nenhum paciente ainda')).toBeInTheDocument()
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
