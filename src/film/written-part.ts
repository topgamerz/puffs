import type { Attrs } from '../render/nodes.ts'
import { closeLoop } from './loop.ts'
import type { Part } from './part.ts'
import { short } from './short.ts'
import type { Loop, Track } from './track.ts'
import { animationOf, isMoving } from './track.ts'
import type { Values } from './values.ts'
import { mixValues, parse, print } from './values.ts'

const SLIP = 0.15

const TOLERANCES: Readonly<Record<string, number>> = {
  'fill-opacity': 0.03,
  fill: 5,
  'stop-color': 5,
}

/** The same dots, too small to be seen. */
const fadeOut = (dots: string): string => {
  return dots.replaceAll(/a[\d.]+ [\d.]+( 0 1 0) \S+ 0/g, 'a0 0$1 0 0')
}

/** What cannot be seen stays where it was. */
const textsOf = (steps: readonly Attrs[], attribute: string): string[] => {
  const texts = steps.map((attrs) => {
    const isHidden = attrs['fill-opacity'] === 0 && attribute !== 'fill-opacity'

    return isHidden ? '' : String(attrs[attribute])
  })
  let shown = texts.find(Boolean)!

  return texts.map((text) => {
    shown = text || fadeOut(shown)

    return shown
  })
}

const trackOf = (attribute: string, values: readonly Values[]): Track => {
  const isMove = attribute === 'transform'

  return {
    attribute,
    type: isMove ? 'translate' : undefined,
    numbers: values.map(({ numbers }) => numbers),
    tolerance: TOLERANCES[attribute] ?? SLIP,
    write: (frame) => {
      const value = values[frame]!

      return isMove
        ? value.numbers.map((number) => short(number)).join(' ')
        : print(value)
    },
  }
}

/** An attribute that is a number, or text with numbers in it. */
export const writtenPart = (
  steps: readonly Attrs[],
  attribute: string,
  loop: Loop,
): Part => {
  const first = steps[0]![attribute]

  if (steps.every((attrs) => attrs[attribute] === first)) {
    return { attrs: { [attribute]: first }, animations: '' }
  }

  const values = textsOf(steps, attribute).map(parse)
  const end = loop.times.length
  const closed = closeLoop(
    values.slice(0, end),
    values.slice(end - 1),
    mixValues,
  )
  const track = trackOf(attribute, closed)

  return {
    attrs: { [attribute]: print(closed[0]!) },
    animations: isMoving(track) ? animationOf(track, loop) : '',
  }
}
