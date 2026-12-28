import { expect, test } from 'vitest'
import { escape, live, tag } from '../../src/render/nodes.ts'

test('Should escape everything that could break out of an attribute', () => {
  expect(escape("\"<a href='b'>&")).toBe("&quot;&lt;a href='b'&gt;&amp;")
})

test('Should leave out the attributes without a value', () => {
  expect(tag('path', { d: '', fill: undefined, x: 0 })).toBe(
    '<path d="" x="0"/>',
  )
  expect(tag('g', {}, '<a/>')).toBe('<g><a/></g>')
})

test('Should mark the nodes that change with the frame', () => {
  const frame = { eye: { d: 'M0 0' } }

  expect(live(frame, 'eye', 'path', { fill: 'red' })).toBe(
    '<path data-b="eye" fill="red" d="M0 0"/>',
  )
})
