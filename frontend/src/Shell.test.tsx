import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App.tsx'
import { jsonResponse } from './diary/testSupport.ts'
import { calls, fetchMock, USER } from './session/testSupport.ts'
import { setDesktop, setWide } from './mediaQueryTestSupport.ts'
import { subpageFromHash, tabFromHash } from './useHashTab.ts'

beforeEach(() => {
  fetchMock.mockReset()
  fetchMock.mockImplementation(async (url, init) => {
    const path = String(url)
    if (path === '/api/me' && init?.method === 'DELETE') return new Response(null, { status: 204 })
    if (path === '/api/me') return jsonResponse(USER)
    if (path === '/api/me/export') return new Response('{}')
    if (path === '/api/me/professional') return jsonResponse({ profile: null })
    return jsonResponse([])
  })
  vi.stubGlobal('fetch', fetchMock)
  window.history.replaceState(null, '', '/')
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  window.history.replaceState(null, '', '/')
})

async function openProfile() {
  await screen.findByRole('heading', { name: 'Hoje' })
  act(() => {
    window.location.hash = '#perfil'
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  })
  await screen.findByRole('heading', { name: 'Perfil' })
}

describe('tabFromHash', () => {
  it('reads a known tab and falls back to today', () => {
    expect(tabFromHash('#plano')).toBe('plano')
    expect(tabFromHash('#peso')).toBe('peso')
    expect(tabFromHash('#perfil')).toBe('perfil')
    expect(tabFromHash('#perfil/editar')).toBe('perfil')
    expect(subpageFromHash('#perfil/editar')).toBe('editar')
    expect(subpageFromHash('#perfil')).toBeNull()
    expect(tabFromHash('')).toBe('hoje')
    expect(tabFromHash('#unknown')).toBe('hoje')
  })
})

describe('the navigation', () => {
  it('hides the bottom bar while the food search page is open on a phone', async () => {
    window.history.replaceState(null, '', '/#hoje/adicionar')
    render(<App />)

    expect(await screen.findByRole('region', { name: 'Adicionar ao diário' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Principal' })).not.toBeInTheDocument()
  })

  it('opens on today and marks it as the current tab', async () => {
    render(<App />)

    const nav = await screen.findByRole('navigation', { name: 'Principal' })
    expect(within(nav).getByRole('link', { name: 'Hoje' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Peso' })).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('heading', { name: 'Hoje' })).toBeInTheDocument()
  })

  it('shows the screen of the tab in the address', async () => {
    render(<App />)
    await screen.findByRole('heading', { name: 'Hoje' })

    act(() => {
      window.location.hash = '#peso'
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })

    expect(await screen.findByRole('heading', { name: 'Peso' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Peso' })).toHaveAttribute('aria-current', 'page')
  })
})

describe('the profile page', () => {
  it('shows who is signed in', async () => {
    render(<App />)
    await openProfile()

    expect(await screen.findByText('ana@example.com')).toBeInTheDocument()
  })

  it('opens the edit page as a page of its own, with a way back', async () => {
    render(<App />)
    await openProfile()

    fireEvent.click(screen.getByRole('link', { name: 'Editar perfil' }))

    expect(await screen.findByRole('heading', { name: 'Editar perfil' })).toBeInTheDocument()
    expect(screen.getByText('Ana Souza')).toBeInTheDocument()
    expect(screen.getByText('ana@example.com')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Voltar para o perfil' })).toHaveAttribute('href', '#perfil')
  })

  it('brings the list back from the left when the user returns from a page, and not on the first visit', async () => {
    render(<App />)
    await openProfile()
    expect(screen.getByRole('heading', { name: 'Perfil' }).parentElement).not.toHaveClass('enter-from-left')

    act(() => {
      window.location.hash = '#perfil/editar'
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })
    expect(await screen.findByRole('heading', { name: 'Editar perfil' })).toBeInTheDocument()
    act(() => {
      window.location.hash = '#perfil'
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })

    expect(await screen.findByRole('heading', { name: 'Perfil' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Perfil' }).parentElement).toHaveClass('enter-from-left')
  })

  it('downloads the export', async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:lyra')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    render(<App />)
    await openProfile()

    fireEvent.click(await screen.findByRole('button', { name: 'Exportar meus dados' }))

    await waitFor(() => expect(calls('/api/me/export')).toHaveLength(1))
  })

  it('deletes the account only after the confirmation', async () => {
    render(<App />)
    await openProfile()
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir conta' }))

    expect(await screen.findByText('Excluir a conta?')).toBeInTheDocument()
    expect(calls('/api/me', 'DELETE')).toHaveLength(0)

    fireEvent.click(screen.getByRole('button', { name: 'Excluir para sempre' }))

    expect(await screen.findByRole('link', { name: 'Continuar com Google' })).toBeInTheDocument()
    expect(calls('/api/me', 'DELETE')).toHaveLength(1)
  })

  it('keeps the account when the user cancels', async () => {
    render(<App />)
    await openProfile()
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir conta' }))

    fireEvent.click(await screen.findByRole('button', { name: 'Cancelar' }))

    await waitFor(() => expect(screen.queryByText('Excluir a conta?')).not.toBeInTheDocument())
    expect(calls('/api/me', 'DELETE')).toHaveLength(0)
  })
})

describe('the theme', () => {
  afterEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark')
  })

  it('switches to dark and remembers the choice', async () => {
    render(<App />)
    await openProfile()
    fireEvent.click(screen.getByRole('button', { name: /^Aparência/ }))
    const dark = await screen.findByRole('radio', { name: /^Escuro/ })

    fireEvent.click(dark)

    await waitFor(() => expect(document.documentElement).toHaveClass('dark'))
    expect(localStorage.getItem('lyra-theme')).toBe('dark')
    expect(screen.getByRole('radio', { name: /^Escuro/ })).toBeChecked()
  })
})

describe('changing tabs', () => {
  function goTo(hash: string) {
    act(() => {
      window.location.hash = hash
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })
  }

  it('does not animate the first screen', async () => {
    render(<App />)
    const heading = await screen.findByRole('heading', { name: 'Hoje' })

    expect(heading.closest('main')!.firstElementChild).not.toHaveClass('animate-in')
  })

  it('brings the new screen from the side of its tab', async () => {
    render(<App />)
    await screen.findByRole('heading', { name: 'Hoje' })

    goTo('#peso')
    const peso = await screen.findByRole('heading', { name: 'Peso' })
    expect(peso.closest('main')!.firstElementChild).toHaveClass('enter-from-right')

    goTo('#plano')
    const plano = await screen.findByRole('heading', { name: 'Plano' })
    expect(plano.closest('main')!.firstElementChild).toHaveClass('enter-from-left')
  })
})

describe('the account menu on a desktop', () => {
  afterEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark')
  })

  async function openMenu() {
    setDesktop(true)
    render(<App />)
    fireEvent.keyDown(await screen.findByRole('button', { name: 'Conta' }), { key: 'ArrowDown' })
    return screen.findByRole('menu')
  }

  it('opens a menu instead of a panel and changes the theme', async () => {
    const menu = await openMenu()

    expect(within(menu).getByText('ana@example.com')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    fireEvent.click(within(menu).getByRole('menuitemradio', { name: 'Escuro' }))

    await waitFor(() => expect(document.documentElement).toHaveClass('dark'))
  })

  it('deletes the account only after the confirmation', async () => {
    const menu = await openMenu()

    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Excluir conta' }))
    expect(await screen.findByText('Excluir a conta?')).toBeInTheDocument()
    expect(calls('/api/me', 'DELETE')).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: 'Excluir para sempre' }))

    await waitFor(() => expect(calls('/api/me', 'DELETE')).toHaveLength(1))
  })
})

describe('the professional mode', () => {
  function serveProfessional(profile: unknown) {
    fetchMock.mockImplementation(async (url, init) => {
      const path = String(url)
      if (path === '/api/me') return jsonResponse(USER)
      if (path === '/api/me/professional') {
        return jsonResponse({ profile: init?.method === 'PUT' ? JSON.parse(String(init.body)) : profile })
      }
      return jsonResponse([])
    })
  }

  it('shows the office only to a professional', async () => {
    setDesktop(true)
    serveProfessional({ crn: '123', crnRegion: 3 })
    window.history.replaceState(null, '', '/#consultorio')
    render(<App />)

    expect(await screen.findByText('Nenhum paciente ainda')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Consultório' })).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('link', { name: 'Pacientes' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Registrar alimento' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Peso' })).not.toBeInTheDocument()
  })

  it('has no area switch for someone who is not a professional', async () => {
    setDesktop(true)
    serveProfessional(null)
    render(<App />)
    await screen.findByRole('navigation', { name: 'Principal' })

    expect(screen.queryByRole('navigation', { name: 'Áreas' })).not.toBeInTheDocument()
  })

  it('fills the form with the saved data when the page is opened directly', async () => {
    serveProfessional({ crn: '123', crnRegion: 3 })
    window.history.replaceState(null, '', '/#perfil/profissional')
    render(<App />)

    expect(await screen.findByLabelText('Número do CRN')).toHaveValue('123')
  })

  it('offers to try again instead of hiding the mode when the profile cannot be loaded', async () => {
    let fails = true
    fetchMock.mockImplementation(async (url) => {
      const path = String(url)
      if (path === '/api/me') return jsonResponse(USER)
      if (path === '/api/me/professional') {
        return fails ? new Response(null, { status: 500 }) : jsonResponse({ profile: { crn: '123', crnRegion: 3 } })
      }
      return jsonResponse([])
    })
    window.history.replaceState(null, '', '/#consultorio')
    render(<App />)
    expect(await screen.findByText('Não foi possível carregar o perfil profissional')).toBeInTheDocument()
    expect(screen.queryByText('Modo profissional desativado')).not.toBeInTheDocument()

    fails = false
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))

    expect(await screen.findByText('Nenhum paciente ainda')).toBeInTheDocument()
  })

  it('turns the mode on from the profile with the CRN', async () => {
    serveProfessional(null)
    window.history.replaceState(null, '', '/#perfil/profissional')
    render(<App />)
    const form = await screen.findByRole('form', { name: 'Dados profissionais' })
    const activate = within(form).getByRole('button', { name: 'Ativar modo profissional' })
    expect(activate).toBeDisabled()

    fireEvent.keyDown(within(form).getByRole('combobox', { name: 'Região do CRN' }), { key: 'ArrowDown' })
    fireEvent.click(await screen.findByRole('option', { name: 'CRN-3' }))
    fireEvent.change(within(form).getByLabelText('Número do CRN'), { target: { value: '123' } })
    fireEvent.click(activate)

    expect(await screen.findByText('Modo profissional ativo: CRN-3 123')).toBeInTheDocument()
    expect(JSON.parse(String(calls('/api/me/professional', 'PUT')[0][1]?.body))).toEqual({ crn: '123', crnRegion: 3 })
  })
})

describe('the menu on a desktop', () => {
  afterEach(() => {
    document.cookie = 'sidebar_state=; max-age=0'
  })

  async function openApp(wide: boolean) {
    setDesktop(true)
    setWide(wide)
    render(<App />)
    await screen.findByRole('navigation', { name: 'Principal' })
    return document.querySelector('[data-slot="sidebar"][data-state]')!
  }

  it('opens the add panel over the current screen from any tab', async () => {
    window.history.replaceState(null, '', '/#peso')
    await openApp(true)

    fireEvent.click(screen.getByRole('link', { name: 'Registrar alimento' }))

    expect(await screen.findByRole('dialog', { name: 'Adicionar ao diário' })).toBeInTheDocument()
    expect(window.location.hash).toBe('#hoje/adicionar')
  })

  it('starts open on a wide screen and collapsed on a narrow one', async () => {
    expect(await openApp(true)).toHaveAttribute('data-state', 'expanded')
    act(() => setWide(false))
    expect(document.querySelector('[data-slot="sidebar"][data-state]')).toHaveAttribute('data-state', 'collapsed')
  })

  it('keeps the choice of the user when the width changes', async () => {
    const sidebar = await openApp(false)

    fireEvent.click(screen.getByRole('button', { name: 'Recolher ou abrir o menu' }))
    act(() => setWide(true))
    act(() => setWide(false))

    expect(sidebar).toHaveAttribute('data-state', 'expanded')
    expect(document.cookie).toContain('sidebar_state=true')
  })
})
