import { act } from 'react'
import { expect, test, vi } from 'vitest'
import { Sculptor } from '../../site/src/sections/sculptor.tsx'
import { botijoDataUri, defineShape, poseOf } from '../../src/index.ts'
import { bring } from './uses/bring.tsx'

const edit = () => {
  const page = bring(<Sculptor />)
  const field = () => page.host.querySelector('textarea')!
  const paste = (text: string) => {
    act(() => {
      Reflect.set(HTMLTextAreaElement.prototype, 'value', text, field())
      field().dispatchEvent(new Event('input', { bubbles: true }))
    })
  }

  return { ...page, field, paste, code: () => page.text('.sculpture code') }
}

test('Should keep each kind of custom shape when switching tabs', () => {
  const { press, paste, code, field } = edit()

  press('paw')
  const paw = code()
  expect(paw).toContain('parts:')
  press('Contour')
  paste('[[0,0],[6,3],[2,5]]')
  const contour = code()
  expect(contour).toContain('contour:')
  expect(contour).toContain('[6, 3]')
  expect(contour).not.toContain('softness')
  press('Radii')
  paste('[5,4,3,2]')
  expect(code()).toContain('radii: [5, 4, 3, 2]')
  press('Contour')
  expect(code()).toBe(contour)
  expect(field().value).toContain('[6, 3]')
  press('Load example')
  expect(code()).not.toBe(contour)
  press('Balls')
  expect(code()).toBe(paw)
  press('Radii')
  expect(code()).toContain('radii: [5, 4, 3, 2]')
})

test.each([
  ['Contour', '[[1,2],', '[[1,2],[2,3],[1,"x"]]', '[[0,0],[1,1],[2,2]]'],
  ['Radii', '[1, 2, -3]', '[[1,2],[2,3],[3,4]]'],
])(
  'Should keep the last valid %s while the input is incomplete',
  (tab, ...invalid) => {
    const { press, paste, field, code } = edit()

    press(tab)
    const before = code()
    for (const text of ['null', '[]', ...invalid]) {
      paste(text)
      expect(field().getAttribute('aria-invalid')).toBe('true')
      expect(code()).toBe(before)
    }
    press('Load example')
    expect(field().getAttribute('aria-invalid')).toBe('false')
  },
)

test('Should save the same custom body as SVG and plain JSON', () => {
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockReturnValue()
  const { press, paste } = edit()
  const radii = [5, 2, 4, 3, 4, 2]
  const options = {
    shape: defineShape({ radii }),
    color: 'tangerine',
    eyes: 'dot',
  } as const

  press('Radii')
  paste(JSON.stringify(radii))
  press('Save SVG')
  press('Save JSON')
  const [svg, data] = click.mock.contexts as HTMLAnchorElement[]

  expect(svg!.href).toBe(botijoDataUri({ ...options, size: 512 }))
  expect(data!.download).toBe('botijo.json')
  expect(JSON.parse(decodeURIComponent(data!.href.split(',')[1]!))).toEqual(
    poseOf(options),
  )
})

test('Should keep the number of balls in range and show the softness in the code', () => {
  const { host, press, button, code } = edit()

  for (let i = 0; i < 8; i++) press('Add a ball')
  expect(button('Add a ball').disabled).toBe(true)
  expect(host.querySelectorAll('.ball')).toHaveLength(8)
  expect(code()).toContain('[0, 0, 14]')
  for (let i = 0; i < 8; i++) press('Remove the last one')
  expect(button('Remove the last one').disabled).toBe(true)
  expect(host.querySelectorAll('.ball')).toHaveLength(1)
  expect(code()).not.toContain('[0, 0, 14]')

  const slider = host.querySelector('input')!
  act(() => {
    Reflect.set(HTMLInputElement.prototype, 'value', '5.5', slider)
    slider.dispatchEvent(new Event('input', { bubbles: true }))
  })
  expect(code()).toContain('softness: 5.5')
})

test('Should nudge and resize a ball by keyboard and move its handle away from the edges', () => {
  const { host, code } = edit()
  const ball = host.querySelectorAll('.ball')[2]!
  const press = (key: string): void => {
    act(() => {
      ball.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
    })
  }

  press('a')
  expect(code()).toContain('[26, -20, 17]')
  press('ArrowRight')
  press('ArrowDown')
  press('+')
  expect(code()).toContain('[28, -18, 19]')
  expect(ball.getAttribute('aria-label')).toBe('Ball 3 at 28, -18, radius 19')
  for (let step = 0; step < 12; step++) press('ArrowRight')
  expect(code()).toContain('[50, -18, 19]')
  expect(Number(ball.nextElementSibling!.getAttribute('cx'))).toBeLessThan(50)
})

const send = (target: Element, type: string, options: PointerEventInit) => {
  const event = new PointerEvent(type, {
    pointerId: 1,
    bubbles: true,
    buttons: 1,
    ...options,
  })
  act(() => {
    target.dispatchEvent(event)
  })
}

test('Should drag a ball by its edge and pull the handle to resize it', () => {
  const { host, code } = edit()
  const canvas = host.querySelector<SVGSVGElement>('.modeler')!
  const ball = canvas.querySelector('.ball')!
  const handle = canvas.querySelector('.handle')!
  canvas.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100)
  const capture = vi.fn<(id: number) => void>()
  canvas.setPointerCapture = capture

  send(ball, 'pointerdown', { button: 2 })
  expect(capture).not.toHaveBeenCalled()
  send(ball, 'pointerdown', { clientX: 53, clientY: 60 })
  expect(capture).toHaveBeenCalledWith(1)
  send(canvas, 'pointermove', { pointerId: 2 })
  expect(code()).toContain('[0, 8, 28]')
  send(canvas, 'pointermove', { clientX: 63, clientY: 62 })
  expect(code()).toContain('[10, 10, 28]')
  send(canvas, 'pointerup', {})
  send(canvas, 'pointermove', {})
  expect(code()).toContain('[10, 10, 28]')

  send(handle, 'pointerdown', { clientX: 80, clientY: 80 })
  send(canvas, 'pointermove', { clientX: 69, clientY: 72 })
  expect(code()).toContain('[10, 10, 15]')
  send(canvas, 'pointermove', { buttons: 0 })
  send(canvas, 'pointermove', {})
  expect(code()).toContain('[10, 10, 15]')
})
