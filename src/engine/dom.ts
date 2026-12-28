import type { Frame } from '../render/nodes.ts'

export type Nodes = Readonly<Record<string, readonly Element[]>>

export const collect = (root: Element): Nodes => {
  const nodes: Record<string, Element[]> = {}

  for (const node of root.querySelectorAll('[data-b]')) {
    const key = node.getAttribute('data-b')!
    const group = nodes[key]

    if (group) group.push(node)
    else nodes[key] = [node]
  }

  return nodes
}

export const patch = (nodes: Nodes, previous: Frame, next: Frame): void => {
  for (const key in next) {
    const targets = nodes[key]
    const before = previous[key]
    const attrs = next[key]!

    if (!targets) continue

    for (const name in attrs) {
      const value = attrs[name]

      if (value === undefined || before?.[name] === value) continue

      for (const node of targets) node.setAttribute(name, String(value))
    }
  }
}
