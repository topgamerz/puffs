import { attentionWithin, svgMarkup } from './drawing.ts'
import type { BotijoOptions } from './options.ts'
import { stillDrawing } from './still.ts'

/**
 * Draws a bot as a standalone SVG string, for a file, a template or a plain
 * `<img>`. It holds a representative pose of its state. Works anywhere, with
 * or without a browser.
 */
export const renderBotijo = (options: BotijoOptions = {}): string => {
  const { markup, outline, pose } = stillDrawing(
    options,
    attentionWithin(options),
  )
  const coordinates = outline.match(/-?[\d.]+/g)!.map((value, axis) => {
    return Number(value) + (axis % 2 ? pose.y + pose.float : pose.x)
  })

  return svgMarkup(options, markup, coordinates)
}

/** The same drawing as `renderBotijo`, ready for `src` or CSS `url()`. */
export const botijoDataUri = (options: BotijoOptions = {}): string => {
  return `data:image/svg+xml,${encodeURIComponent(renderBotijo(options))}`
}
