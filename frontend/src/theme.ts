import { useEffect, useState } from 'react'

export const THEME_CHOICES = ['system', 'light', 'dark'] as const

export type ThemeChoice = (typeof THEME_CHOICES)[number]

export const STORAGE_KEY = 'lyra-theme'
export const DARK_QUERY = '(prefers-color-scheme: dark)'
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

export function isThemeChoice(value: string | null): value is ThemeChoice {
  return THEME_CHOICES.some((choice) => choice === value)
}

export function readThemeChoice(): ThemeChoice {
  const stored = localStorage.getItem(STORAGE_KEY)
  return isThemeChoice(stored) ? stored : 'system'
}

export function isDark(choice: ThemeChoice, systemPrefersDark: boolean): boolean {
  return choice === 'dark' || (choice === 'system' && systemPrefersDark)
}

function applyLaunchScreens(choice: ThemeChoice) {
  document.querySelectorAll('link[rel="apple-touch-startup-image"]').forEach((link) => {
    const systemTheme = link.getAttribute('media')?.includes(DARK_QUERY) ? 'dark' : 'light'
    const theme = choice === 'system' ? systemTheme : choice
    link.setAttribute('href', link.getAttribute('href')!.replace(/(light|dark)-/, `${theme}-`))
  })
}

function applyTheme(choice: ThemeChoice) {
  const root = document.documentElement
  const dark = isDark(choice, window.matchMedia(DARK_QUERY).matches)
  root.classList.toggle('dark', dark)
  const background = getComputedStyle(root).getPropertyValue('--background').trim()
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute('content', background))
  applyLaunchScreens(choice)
}

function fade(change: () => void) {
  if (!document.startViewTransition || window.matchMedia(REDUCED_MOTION_QUERY).matches) change()
  else document.startViewTransition(change).ready.catch(() => {})
}

export function useTheme(): { choice: ThemeChoice; choose: (choice: ThemeChoice) => void } {
  const [choice, setChoice] = useState<ThemeChoice>(readThemeChoice)

  useEffect(() => {
    applyTheme(choice)
    if (choice !== 'system') return
    const query = window.matchMedia(DARK_QUERY)
    const follow = () => applyTheme('system')
    query.addEventListener('change', follow)
    return () => query.removeEventListener('change', follow)
  }, [choice])

  function choose(next: ThemeChoice) {
    localStorage.setItem(STORAGE_KEY, next)
    fade(() => {
      applyTheme(next)
      setChoice(next)
    })
  }

  return { choice, choose }
}
