import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import indexHtml from '../index.html?raw'
import themeScript from '../public/theme.js?raw'
import { DARK_QUERY, isDark, readThemeChoice, STORAGE_KEY, useTheme } from './theme.ts'
import { setReducedMotion, setSystemDark, systemListenerCount } from './mediaQueryTestSupport.ts'

const LAUNCH_LINKS = 'link[rel="apple-touch-startup-image"]'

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
    document.head.querySelectorAll(LAUNCH_LINKS).forEach((link) => link.remove())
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

  it('points every iPhone launch screen at the chosen theme', () => {
    document.head.insertAdjacentHTML('beforeend', indexHtml.match(/<link rel="apple-touch-startup-image"[^>]*>/g)!.join(''))
    const hrefs = () => [...document.head.querySelectorAll(LAUNCH_LINKS)].map((link) => link.getAttribute('href'))
    const original = hrefs()
    const { result } = renderHook(() => useTheme())

    act(() => result.current.choose('light'))
    expect(hrefs().filter((href) => !href!.startsWith('/splash/light-'))).toEqual([])

    act(() => result.current.choose('dark'))
    expect(hrefs().filter((href) => !href!.startsWith('/splash/dark-'))).toEqual([])

    act(() => result.current.choose('system'))
    expect(hrefs()).toEqual(original)
  })

  it('stops following the system after a manual choice', () => {
    const { result } = renderHook(() => useTheme())

    act(() => result.current.choose('light'))
    act(() => setSystemDark(true))

    expect(document.documentElement).not.toHaveClass('dark')
    expect(systemListenerCount()).toBe(0)
  })
})
