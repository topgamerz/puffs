import { clamp } from './core/geometry.ts'
import { hash } from './core/hash.ts'
import { attentionWithin, svgMarkup } from './drawing.ts'
import { calmMarkup } from './film/calm.ts'
import type { Routine } from './film/loops.ts'
import { routineOf } from './film/loops.ts'
import { filmMarkup } from './film/markup.ts'
import type { Film } from './film/record.ts'
import { record } from './film/record.ts'
import { parse } from './film/values.ts'
import type { BotijoOptions } from './options.ts'
import { renderBotijo } from './render-string.ts'
import type { Outline } from './render/eyes.ts'
import { stillMarkup } from './still.ts'

const PLACEHOLDER = 'botijo'
const SLOWEST = 0.1
const FASTEST = 4

/** A still with ids of its own, since they stop working once it is hidden. */
const understudyOf = (options: BotijoOptions): string => {
  const markup = stillMarkup(options, attentionWithin(options))
  const [, id] = /id="(\w+)-/.exec(markup)!

  return markup
    .replaceAll(id!, `${PLACEHOLDER}s`)
    .replaceAll(/ data-b="\w+"/g, '')
}

/** Films a bot doing what it does in its state. */
export const filmOf = (
  options: BotijoOptions,
  { state, seconds }: Routine = routineOf(options.state),
): Film => {
  const pace = clamp(options.speed ?? 1, SLOWEST, FASTEST)
  const film = record({
    id: PLACEHOLDER,
    options: { ...options, state },
    seconds,
  })

  return { ...film, seconds: seconds / pace }
}

/** A bot that moves by itself, and one that holds still just in case. */
export const livingMarkup = (film: Film, options: BotijoOptions): string => {
  const still = understudyOf(options)
  const markup = calmMarkup(PLACEHOLDER, filmMarkup(film), still)

  return markup.replaceAll(PLACEHOLDER, `f${hash(markup).toString(36)}`)
}

/** Every coordinate a body goes through. It goes where its group does. */
const wayOf = ({ frames }: Film): number[] => {
  return frames.flatMap(({ skin, bot }) => {
    const { numbers } = parse(String(bot!.transform))
    const [across, down] = numbers as [number, number]

    return (skin!.d as Outline).flatMap(([x, y]) => [x + across, y + down])
  })
}

/**
 * Draws a bot as a standalone SVG string that moves by itself, for an `<img>`
 * or anywhere else without scripts. It plays its state in a loop, and holds
 * still for whoever prefers reduced motion.
 */
export const recordBotijo = (options: BotijoOptions = {}): string => {
  const { speed = 1 } = options

  if (!(speed > 0)) return renderBotijo(options)

  const film = filmOf(options)

  return svgMarkup(options, livingMarkup(film, options), wayOf(film))
}
