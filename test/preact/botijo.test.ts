import type { ComponentChild } from 'preact'
import { cloneElement, createRef, h, render as paint } from 'preact'
import { Suspense } from 'preact/compat'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { COLORS } from '../../src/index.ts'
import type { BotijoElement } from '../../src/preact/index.ts'
import { Botijo } from '../../src/preact/index.ts'
import type { FakeScreen } from '../helpers.ts'
import { fakeScreen, frames, numbersOf } from '../helpers.ts'

let host: HTMLElement
let screen: FakeScreen

const render = (node: ComponentChild): SVGSVGElement => {
  paint(node, host)

  return host.querySelector('svg')!
}

const crowdOf = (...names: readonly string[]) => {
  return names.map((name) => h(Botijo, { key: name, name }))
}

beforeEach(() => {
  screen = fakeScreen()
  host = document.createElement('div')
  document.body.append(host)
})

afterEach(() => {
  paint(null, host)
  host.remove()
  vi.useRealTimers()
})

test('Should draw a bot of the given size', () => {
  const svg = render(h(Botijo, { name: 'ada', size: 96 }))

  expect(svg.getAttribute('width')).toBe('96')
  expect(svg.querySelector('[data-b=skin]')).not.toBeNull()
})

test('Should pass everything else to the svg', () => {
  const handleClick = vi.fn<() => void>()
  const svg = render(
    h(Botijo, {
      name: 'ada',
      class: 'avatar',
      id: 'bot',
      onClick: handleClick,
    }),
  )

  svg.dispatchEvent(new MouseEvent('click', { bubbles: true }))

  expect(svg.id).toBe('bot')
  expect(svg.getAttribute('class')).toBe('avatar')
  expect(svg.hasAttribute('name')).toBe(false)
  expect(handleClick).toHaveBeenCalledOnce()
})

test('Should take classes and styles in any of their spellings', () => {
  const written = render(
    h(Botijo, { className: 'avatar', style: 'opacity: 0' }),
  )

  expect(written.getAttribute('class')).toBe('avatar')
  expect(written.style.opacity).toBe('0')

  const built = render(h(Botijo, { class: 'avatar', style: { opacity: 1 } }))

  expect(built.getAttribute('class')).toBe('avatar')
  expect(built.style.opacity).toBe('1')
})

test('Should be named by its label or by aria-label', () => {
  const labelled = render(h(Botijo, { label: 'Ada' }))

  expect(labelled.getAttribute('role')).toBe('img')
  expect(labelled.getAttribute('aria-label')).toBe('Ada')

  const aria = render(h(Botijo, { 'aria-label': 'Grace' }))

  expect(aria.getAttribute('aria-label')).toBe('Grace')
  expect(aria.hasAttribute('aria-hidden')).toBe(false)
})

test('Should come to life and react to new props', () => {
  const svg = render(h(Botijo, { name: 'ada', color: 'sky' }))

  screen.show(true)
  frames(5)
  render(h(Botijo, { name: 'ada', color: 'cherry', size: 32 }))
  frames(60)

  expect(svg.getAttribute('width')).toBe('32')
  expect(svg.innerHTML).toContain(COLORS.cherry)
})

test('Should go back to the defaults when its options go away', () => {
  const svg = render(h(Botijo, { name: 'ada', size: 32, label: 'Ada' }))

  render(h(Botijo, { name: 'ada' }))

  expect(host.querySelector('svg')).toBe(svg)
  expect(svg.getAttribute('width')).toBe('64')
  expect(svg.getAttribute('aria-hidden')).toBe('true')
})

test('Should keep its drawing when the parent renders again', () => {
  const svg = render(h(Botijo, { name: 'ada' }))
  const { firstChild } = svg

  screen.show(true)
  render(h(Botijo, { name: 'ada', state: 'thinking' }))

  expect(host.querySelector('svg')).toBe(svg)
  expect(svg.firstChild).toBe(firstChild)
})

test('Should offer the svg and its gestures through the ref', () => {
  const ref = createRef<BotijoElement>()
  const svg = render(h(Botijo, { ref, name: 'ada', animate: 'hover' }))

  screen.show(true)

  const before = svg.innerHTML

  ref.current!.play('nod')
  frames(20)

  expect(ref.current).toBe(svg)
  expect(svg.innerHTML).not.toBe(before)
})

test('Should look where the ref tells it to', () => {
  const ref = createRef<BotijoElement>()
  const svg = render(h(Botijo, { ref, name: 'ada', state: {} }))
  const eye = svg.querySelector('[data-b=eyeR]')!

  screen.show(true)
  frames(60)

  const [ahead] = numbersOf(eye.getAttribute('d')!)

  ref.current!.lookAt({ x: 900, y: 0 })
  frames(60)

  expect(numbersOf(eye.getAttribute('d')!)[0]).toBeGreaterThan(ahead! + 4)
})

test('Should give a ref function a bot that can already play', () => {
  const handlePlay = vi.fn<(play: unknown) => void>()
  const handleRef = (bot: BotijoElement | null) => handlePlay(bot?.play)
  const svg = render(h(Botijo, { ref: handleRef, name: 'ada' }))
  const { play } = svg as BotijoElement

  render(h(Botijo, { ref: handleRef, name: 'grace' }))
  render(null)

  expect(play).toBeTypeOf('function')
  expect(handlePlay.mock.calls).toEqual([[play], [undefined]])
})

test('Should pass from one ref to another', () => {
  const before = createRef<BotijoElement>()
  const after = createRef<BotijoElement>()
  const svg = render(h(Botijo, { ref: before }))

  render(h(Botijo, { ref: after }))

  expect(before.current).toBeNull()
  expect(after.current).toBe(svg)
})

test('Should give a clone its own ref or the one it had', () => {
  const before = createRef<BotijoElement>()
  const after = createRef<BotijoElement>()
  const bot = h(Botijo, { ref: before })
  const svg = render(cloneElement(bot, { name: 'ada' }))

  expect(before.current).toBe(svg)

  render(cloneElement(bot, { ref: after }))

  expect(before.current).toBeNull()
  expect(after.current).toBe(svg)
})

test('Should stop when it is unmounted', () => {
  const ref = createRef<BotijoElement>()

  render(h(Botijo, { ref, name: 'ada' }))

  expect(screen.observed()).toBe(1)

  render(null)

  expect(ref.current).toBeNull()
  expect(screen.observed()).toBe(0)
  expect(vi.getTimerCount()).toBe(0)
})

test('Should leave a list without disturbing the others', () => {
  render(crowdOf('ada', 'grace', 'alan'))

  const [ada, , alan] = host.children

  render(crowdOf('alan', 'ada'))

  expect(host.children).toHaveLength(2)
  expect(host.firstChild).toBe(alan)
  expect(host.lastChild).toBe(ada)
  expect(screen.observed()).toBe(2)
})

test('Should rest while it is suspended and then go on', async () => {
  const ref = createRef<BotijoElement>()
  let wait: Promise<void> | undefined
  let resume: (() => void) | undefined

  const Neighbour = () => {
    if (wait) throw wait

    return null
  }
  const app = () => {
    return h(Suspense, { fallback: null }, [
      h(Botijo, { ref, name: 'ada' }),
      h(Neighbour, null),
    ])
  }
  const svg = render(app())

  wait = new Promise((resolve) => {
    resume = resolve
  })
  render(app())

  await vi.waitFor(() => expect(svg.isConnected).toBe(false))
  expect(screen.observed()).toBe(0)

  wait = undefined
  resume?.()

  await vi.waitFor(() => expect(svg.isConnected).toBe(true))
  expect(ref.current).toBe(svg)
  expect(screen.observed()).toBe(1)
})
