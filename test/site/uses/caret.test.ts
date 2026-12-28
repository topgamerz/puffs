import { expect, test, vi } from 'vitest'
import { caretOf } from '../../../site/src/uses/examples/caret.ts'

const LETTER = 10

const PEN = {
  font: '',
  measureText: (text: string) => {
    return { width: text.length * LETTER } as TextMetrics
  },
}

interface Draft {
  readonly value: string
  readonly style?: Readonly<Record<string, string>>
  readonly type?: string
  /** Pixels of the window for each pixel of the field. */
  readonly zoom?: number
}

const write = ({ value, style, type = 'text', zoom = 1 }: Draft) => {
  const field = document.createElement('input')

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    PEN as CanvasRenderingContext2D,
  )
  vi.stubGlobal('getComputedStyle', () => {
    return { direction: 'ltr', letterSpacing: 'normal', ...style }
  })
  field.type = type
  field.value = value
  field.getBoundingClientRect = () => {
    return new DOMRect(100, 40, 200 * zoom, 30 * zoom)
  }
  Object.defineProperty(field, 'offsetWidth', { value: 200 })

  return field
}

test('Should find the caret after the text that goes before it', () => {
  const field = write({ value: 'ada@example.com' })

  field.setSelectionRange(3, 3)

  expect(caretOf(field)).toEqual({ x: 130, y: 55 })
})

test('Should find the caret of an empty field where the text would start', () => {
  const field = write({
    value: '',
    style: { borderInlineStartWidth: '2px', paddingInlineStart: '12px' },
  })

  expect(caretOf(field).x).toBe(114)
})

test('Should follow the end of the selection that moves', () => {
  const field = write({ value: 'ada@example.com' })

  field.setSelectionRange(1, 4, 'forward')
  expect(caretOf(field).x).toBe(140)

  field.setSelectionRange(1, 4, 'backward')
  expect(caretOf(field).x).toBe(110)
})

test('Should go to the end of a field that does not tell its selection', () => {
  const field = write({ value: 'ada@x.io', type: 'email' })

  expect(field.selectionEnd).toBeNull()
  expect(caretOf(field).x).toBe(180)
})

test('Should count the space between letters, the scroll and the zoom', () => {
  const field = write({
    value: 'ada@example.com',
    style: { letterSpacing: '-2px', paddingInlineStart: '20px' },
    zoom: 1.5,
  })

  field.scrollLeft = 30

  expect(caretOf(field)).toEqual({ x: 100 + (20 + 120 - 30) * 1.5, y: 62.5 })
})

test('Should measure with the letters of the field', () => {
  const style = {
    fontStyle: 'italic',
    fontWeight: '700',
    fontSize: '20px',
    fontFamily: 'Georgia, serif',
  }

  caretOf(write({ value: 'ada', style }))

  expect(PEN.font).toBe('italic 700 20px Georgia, serif')
})

test('Should count from the right in a field that reads from the right', () => {
  const field = write({
    value: 'שלום עולם',
    style: { direction: 'rtl', paddingInlineStart: '5px' },
  })

  field.setSelectionRange(4, 4)

  expect(caretOf(field).x).toBe(300 - 5 - 40)
})

test('Should know that text against its field grows from the other end', () => {
  const field = write({ value: 'שלום עולם' })

  field.setSelectionRange(2, 2)
  expect(caretOf(field).x).toBe(170)

  field.setSelectionRange(9, 9)
  expect(caretOf(field).x).toBe(190)

  field.setSelectionRange(0, 0)
  expect(caretOf(field).x).toBe(100)
})
