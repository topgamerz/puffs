/** @jsxImportSource @solidjs/web */
import type { Component } from 'solid-js'
import { createBot } from './create-bot.ts'
import type { BotijoProps } from './props.ts'

/**
 * An animated bot. The ref is its `<svg>`, with a `play` method on it.
 *
 * @example
 * <Botijo name="ada" state="thinking" size={96} />
 */
export const Botijo: Component<BotijoProps> = (props) => {
  const { attributes, markup, start } = createBot(props)

  return (
    <svg ref={(svg) => start(svg)} {...attributes()}>
      <g innerHTML={markup()} />
    </svg>
  )
}
