import type { VNode } from 'preact'
import { h, options } from 'preact'
import { expect, test, vi } from 'vitest'
import { receiveRef } from '../../src/preact/ref.ts'

test('Should leave the hooks of others in place', () => {
  const handleVnode = vi.fn<(vnode: VNode) => void>()

  options.vnode = handleVnode
  receiveRef('p')

  const node = h('b', null)

  expect(handleVnode).toHaveBeenCalledExactlyOnceWith(node)
})
