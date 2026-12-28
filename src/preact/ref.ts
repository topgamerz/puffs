import type { Ref, VNode } from 'preact'
import { options } from 'preact'

interface Referable {
  ref?: Ref<unknown>
}

/** Hands a component its ref as a prop, which Preact 11 does by itself. */
export const receiveRef = (component: VNode['type']): void => {
  const previous = { ...options }

  options.vnode = (vnode: VNode<Referable>) => {
    previous.vnode?.(vnode)

    if (vnode.type === component && vnode.ref) {
      vnode.props.ref = vnode.ref
      vnode.ref = null
    }
  }
}
