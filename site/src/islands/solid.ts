import { createComponent, render } from '@solidjs/web'
import { Botijo } from 'botijo/solid'

export const mount = (host: Element, animate: boolean): (() => void) => {
  return render(() => {
    return createComponent(Botijo, {
      name: 'solid',
      size: '100%',
      follow: true,
      interactive: true,
      animate,
    })
  }, host)
}
