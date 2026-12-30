import { describe, expect, it } from 'vitest'
import indexHtml from '../index.html?raw'

describe('index.html', () => {
  it('has no inline script, because the content security policy blocks it', () => {
    expect(indexHtml).not.toMatch(/<script(?![^>]*src=)/)
  })
})
