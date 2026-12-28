import { expect, test, vi } from 'vitest'
import { collect, patch } from '../../src/engine/dom.ts'

const stage = (): Element => {
  const root = document.createElement('div')

  root.innerHTML =
    '<i data-b="skin"></i><b data-b="skin"></b><u data-b="eye"></u>'

  return root
}

test('Should group the nodes that share a key', () => {
  const nodes = collect(stage())

  expect(nodes.skin).toHaveLength(2)
  expect(nodes.eye).toHaveLength(1)
})

test('Should write only what has changed', () => {
  const root = stage()
  const nodes = collect(root)
  const write = vi.spyOn(Element.prototype, 'setAttribute')

  patch(
    nodes,
    { skin: { d: 'a', fill: 'red' } },
    { skin: { d: 'b', fill: 'red' } },
  )

  expect(write.mock.calls).toEqual([
    ['d', 'b'],
    ['d', 'b'],
  ])
})

test('Should skip what is not in the drawing', () => {
  const nodes = collect(stage())

  expect(() => patch(nodes, {}, { shadow: { rx: 1 } })).not.toThrow()

  patch(nodes, {}, { eye: { d: undefined, x: 0 } })

  expect(nodes.eye![0]!.getAttributeNames()).toEqual(['data-b', 'x'])
})
