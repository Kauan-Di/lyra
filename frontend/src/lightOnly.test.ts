import { describe, expect, it } from 'vitest'
import indexHtml from '../index.html?raw'
import styles from './index.css?raw'

describe('the light theme', () => {
  it('does not follow the theme of the device', () => {
    expect(indexHtml).not.toContain('prefers-color-scheme')
    expect(indexHtml).toContain('<meta name="theme-color" content="#f5f5f5" />')
  })

  it('keeps the dark classes of shadcn/ui off, because without this line Tailwind follows the device', () => {
    expect(styles).toContain('@custom-variant dark (&:is(.dark *));')
  })
})

describe('index.html', () => {
  it('has no inline script, because the content security policy blocks it', () => {
    expect(indexHtml).not.toMatch(/<script(?![^>]*src=)/)
  })
})
