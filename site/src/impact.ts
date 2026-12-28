export type Support = Range | HTMLElement | SVGElement

export interface Impact {
  readonly bend: (pressure: number) => void
  readonly clear: () => void
}

const bend =
  (node: ElementCSSInlineStyle, depth: number) =>
  (pressure: number): void => {
    const dip = depth * pressure
    node.style.transform = `translateY(${dip * 0.26}em) scale(${1 + dip * 0.25},${1 - dip})`
  }

/** Lifts one letter out of the line without changing its kerning or wrapping. */
const letterAt = (range: Range, parent: Element): HTMLElement => {
  const rect = range.getBoundingClientRect()
  const style = getComputedStyle(parent)
  const letter = document.createElement('span')
  letter.className = 'bouncing-letter'
  letter.ariaHidden = 'true'
  letter.textContent = range.toString()
  Object.assign(letter.style, {
    left: `${rect.left + scrollX}px`,
    top: `${rect.top + scrollY + rect.height / 2}px`,
    fontFamily: style.fontFamily,
    fontWeight: style.fontWeight,
    fontSize: style.fontSize,
    color: style.color,
  })
  document.body.append(letter)
  return letter
}

const underneath = (picker: Element, x: number): SVGSVGElement | undefined => {
  for (const face of picker.querySelectorAll<SVGSVGElement>('.crew svg')) {
    const box = face.getBoundingClientRect()
    if (box.left - 4 <= x && box.right + 4 >= x) return face
  }

  return undefined
}

const press = (element: ElementCSSInlineStyle, depth: number): Impact => {
  return {
    bend: bend(element, depth),
    clear: () => {
      element.style.removeProperty('transform')
    },
  }
}

export const impact = (support: Support, x: number): Impact => {
  if (support instanceof SVGElement) return press(support, 0.082)
  if (support instanceof HTMLElement) {
    const face = underneath(support, x)
    return face ? press(face, 0.2) : press(support, 0.04)
  }

  const parent = support.startContainer.parentElement!
  if (typeof Highlight === 'undefined') return press(parent, 0.04)

  const marks = CSS.highlights.get('landing') ?? new Highlight()
  const letter = letterAt(support, parent)
  marks.add(support)
  CSS.highlights.set('landing', marks)

  return {
    bend: bend(letter, 0.27),
    clear: () => {
      letter.remove()
      marks.delete(support)
      if (!marks.size) CSS.highlights.delete('landing')
    },
  }
}
