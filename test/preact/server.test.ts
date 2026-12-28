// @vitest-environment node
import { h } from 'preact'
import { renderToString } from 'preact-render-to-string'
import { expect, test } from 'vitest'
import { Botijo } from '../../src/preact/index.ts'

test('Should render the whole bot without a browser', () => {
  const html = renderToString(h(Botijo, { name: 'ada', state: 'thinking' }))

  expect(typeof document).toBe('undefined')
  expect(html).toContain('data-b="skin"')
  expect(html).toContain('viewBox="0 0 100 100"')
})
