// @vitest-environment node
import { renderToString } from 'react-dom/server'
import { expect, test } from 'vitest'
import { Botijo } from '../../src/react/index.ts'

test('Should render the whole bot without a browser', () => {
  const html = renderToString(<Botijo name="ada" state="thinking" />)

  expect(typeof document).toBe('undefined')
  expect(html).toContain('data-b="skin"')
  expect(html).toContain('viewBox="0 0 100 100"')
})

test('Should not say on the server where it looks', () => {
  const ahead = renderToString(<Botijo name="ada" />)

  for (const lookAt of [{ x: 900, y: 0 }, () => document.body]) {
    expect(renderToString(<Botijo name="ada" lookAt={lookAt} />)).toBe(ahead)
  }
})

test('Should not share the ids of a drawing with an equal bot', () => {
  const html = renderToString(
    <>
      <Botijo name="ada" />
      <Botijo name="ada" />
    </>,
  )
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id)

  expect(ids.length).toBeGreaterThan(0)
  expect(new Set(ids).size).toBe(ids.length)
})
