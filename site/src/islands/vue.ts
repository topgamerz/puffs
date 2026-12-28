import { Botijo } from 'botijo/vue'
import { createApp, h } from 'vue'

export const mount = (host: Element, animate: boolean): (() => void) => {
  const app = createApp({
    render: () => {
      return h(Botijo, {
        name: 'vue',
        size: '100%',
        follow: true,
        interactive: true,
        animate,
      })
    },
  })

  app.mount(host)

  return () => app.unmount()
}
