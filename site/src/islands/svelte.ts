import { Botijo } from 'botijo/svelte'
import * as svelte from 'svelte'

export const mount = (host: Element, animate: boolean): (() => void) => {
  const bot = svelte.mount(Botijo, {
    target: host,
    props: {
      name: 'svelte',
      size: '100%',
      follow: true,
      interactive: true,
      animate,
    },
  })

  return () => void svelte.unmount(bot)
}
