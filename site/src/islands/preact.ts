import { Botijo } from 'botijo/preact'
import { h, render } from 'preact'

export const mount = (host: Element, animate: boolean): (() => void) => {
  const bot = h(Botijo, {
    name: 'preact',
    size: '100%',
    follow: true,
    interactive: true,
    animate,
  })

  render(bot, host)

  return () => render(null, host)
}
