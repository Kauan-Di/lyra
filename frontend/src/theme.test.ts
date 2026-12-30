import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import indexHtml from '../index.html?raw'
import themeScript from '../public/theme.js?raw'
import { DARK_QUERY, isDark, readThemeChoice, STORAGE_KEY, useTheme } from './theme.ts'
import { setReducedMotion, setSystemDark, systemListenerCount } from './mediaQueryTestSupport.ts'

describe('isDark', () => {
  it('follows the system only when the choice is system', () => {
    expect(isDark('system', true)).toBe(true)
    expect(isDark('system', false)).toBe(false)
    expect(isDark('dark', false)).toBe(true)
    expect(isDark('light', true)).toBe(false)
  })
})

describe('readThemeChoice', () => {
  beforeEach(() => localStorage.clear())

  it('starts on the system choice and ignores an unknown value', () => {
    expect(readThemeChoice()).toBe('system')
    localStorage.setItem('lyra-theme', 'sepia')
    expect(readThemeChoice()).toBe('system')
    localStorage.setItem('lyra-theme', 'dark')
    expect(readThemeChoice()).toBe('dark')
  })
})

describe('the script that applies the theme before React', () => {
  afterEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark')
    document.head.querySelector('meta[name="theme-color"]')?.remove()
  })

  it.each([
    { choice: 'light', systemDark: true, color: '#f5f5f5' },
    { choice: 'dark', systemDark: false, color: '#070707' },
    { choice: 'system', systemDark: true, color: '#070707' },
    { choice: 'system', systemDark: false, color: '#f5f5f5' },
  ])('paints the status bar $color for $choice when the system dark mode is $systemDark', ({ choice, systemDark, color }) => {
    document.head.insertAdjacentHTML('beforeend', indexHtml.match(/<meta name="theme-color"[^>]*>/)![0])
    localStorage.setItem(STORAGE_KEY, choice)
    setSystemDark(systemDark)

    new Function(themeScript)()

    expect(document.head.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content).toBe(color)
  })

  it('is loaded from a file, because the content security policy blocks inline scripts', () => {
    expect(indexHtml).toContain('<script src="/theme.js"></script>')
    expect(indexHtml).not.toContain('<script>')
  })

  it('reads the same key and query as the app', () => {
    expect(themeScript).toContain(`localStorage.getItem('${STORAGE_KEY}')`)
    expect(themeScript).toContain(`matchMedia('${DARK_QUERY}')`)
    expect(themeScript).toContain("choice === 'dark' || (choice !== 'light'")
  })
})

describe('useTheme', () => {
  beforeEach(() => localStorage.clear())

  afterEach(() => {
    document.documentElement.classList.remove('dark')
    Reflect.deleteProperty(document, 'startViewTransition')
  })

  function fakeViewTransition() {
    const snapshots: boolean[] = []
    const start = vi.fn((change: () => void) => {
      change()
      snapshots.push(document.documentElement.classList.contains('dark'))
      return { ready: Promise.reject(new DOMException('Transition was skipped', 'AbortError')) }
    })
    Object.assign(document, { startViewTransition: start })
    return { start, snapshots }
  }

  it('fades from one theme to the other', () => {
    const { start, snapshots } = fakeViewTransition()
    const { result } = renderHook(() => useTheme())

    act(() => result.current.choose('dark'))

    expect(start).toHaveBeenCalledOnce()
    expect(snapshots).toEqual([true])
  })

  it('changes at once for someone who asked for less motion', () => {
    const { start } = fakeViewTransition()
    setReducedMotion(true)
    const { result } = renderHook(() => useTheme())

    act(() => result.current.choose('dark'))

    expect(start).not.toHaveBeenCalled()
    expect(document.documentElement).toHaveClass('dark')
  })

  it('follows the system while the choice is system', () => {
    renderHook(() => useTheme())
    expect(document.documentElement).not.toHaveClass('dark')

    act(() => setSystemDark(true))

    expect(document.documentElement).toHaveClass('dark')
  })

  it('stops following the system after a manual choice', () => {
    const { result } = renderHook(() => useTheme())

    act(() => result.current.choose('light'))
    act(() => setSystemDark(true))

    expect(document.documentElement).not.toHaveClass('dark')
    expect(systemListenerCount()).toBe(0)
  })
})
