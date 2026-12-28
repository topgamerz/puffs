import type { Spot } from 'botijo'

const RIGHT_TO_LEFT = /[\u0590-\u08ff]/

let pen: CanvasRenderingContext2D | undefined

const pixels = (size: string) =>
  parseFloat(size) || 0

const fontOf = (style: CSSStyleDeclaration) => {
  return [
    style.fontStyle,
    style.fontWeight,
    style.fontSize,
    style.fontFamily,
  ].join(' ')
}

const widthOf = (
  text: string,
  style: CSSStyleDeclaration,
) => {
  const spacing =
    pixels(style.letterSpacing) * text.length

  pen ??= document
    .createElement('canvas')
    .getContext('2d')!
  pen.font = fontOf(style)

  return pen.measureText(text).width + spacing
}

const indexOf = (field: HTMLInputElement) => {
  const { selectionStart, selectionEnd, value } =
    field
  const backward =
    field.selectionDirection === 'backward'

  return (
    (backward ? selectionStart : selectionEnd) ??
    value.length
  )
}

/** Where the caret of a text field is in the window. */
export const caretOf = (
  field: HTMLInputElement,
): Spot => {
  const { value, offsetWidth, scrollLeft } = field
  const box = field.getBoundingClientRect()
  const zoom = box.width / offsetWidth
  const style = getComputedStyle(field)
  const rtl = style.direction === 'rtl'
  const index = indexOf(field)
  const before = widthOf(
    value.slice(0, index),
    style,
  )
  const inside = index > 0 && index < value.length
  const against =
    inside && RIGHT_TO_LEFT.test(value) !== rtl
  const text = against
    ? widthOf(value, style) - before
    : before
  const edge =
    pixels(style.borderInlineStartWidth) +
    pixels(style.paddingInlineStart)
  const x = rtl
    ? offsetWidth - edge - text
    : edge + text

  return {
    x: box.left + (x - scrollLeft) * zoom,
    y: box.top + box.height / 2,
  }
}
