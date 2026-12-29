import { expect, test } from 'vitest'
import { PHONE, WIDE } from './phone.ts'
import file from './styles/global.css?raw'

const styles = file.replaceAll('\r\n', '\n')

test('the script and the styles agree on what a phone is', () => {
  expect(styles).toContain(`@custom-variant phone {\n  @media ${PHONE} {`)
  expect(styles).toContain(`@custom-variant wide {\n  @media ${WIDE} {`)
})

test('no component puts rules inside a variant, where they would apply to the whole page', () => {
  const components = import.meta.glob<string>('./**/*.astro', { query: '?raw', import: 'default', eager: true })
  const leaking = Object.keys(components).filter((path) => /^ {2}@variant/m.test(components[path]))
  expect(Object.keys(components).length).toBeGreaterThan(0)
  expect(leaking).toEqual([])
})
