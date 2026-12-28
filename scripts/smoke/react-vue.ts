import type { Stage } from './stage.ts'
import { inBothFormats } from './stage.ts'

const MODULES = {
  react: 'react',
  reactServer: 'react-dom/server',
  vue: 'vue',
  vueServer: 'vue/server-renderer',
  botijo: 'botijo',
  botijoReact: 'botijo/react',
  botijoVue: 'botijo/vue',
  botijoAudio: 'botijo/audio',
}

const CHECKS = `
const props = { name: 'ada', state: 'thinking' }
const drawn = botijo.renderBotijo(props)
const fromReact = reactServer.renderToString(
  react.createElement(botijoReact.Botijo, props),
)

assert.match(drawn, /^<svg/)
assert.match(fromReact, /data-b="skin"/)
assert.equal(typeof botijoAudio.createMeter, 'function')

vueServer
  .renderToString(vue.createSSRApp(botijoVue.Botijo, props))
  .then((fromVue) => assert.match(fromVue, /data-b="skin"/))
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
`

const { files, runs } = inBothFormats(MODULES, CHECKS)

export const REACT_AND_VUE: readonly Stage[] = [
  { peers: ['react@18', 'react-dom@18', 'vue@3.3'], files, runs },
  { peers: ['react@latest', 'react-dom@latest', 'vue@latest'], files, runs },
]
