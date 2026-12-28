import type { Stage } from './stage.ts'
import { inBothFormats } from './stage.ts'

const MODULES = {
  preact: 'preact',
  preactServer: 'preact-render-to-string',
  botijoPreact: 'botijo/preact',
}

const CHECKS = `
const { Botijo } = botijoPreact
const ref = preact.createRef()
const bot = preact.h(Botijo, { name: 'ada', state: 'thinking', ref })

assert.equal(bot.props.ref, ref)
assert.match(preactServer.render(bot), /data-b="skin"/)
`

const { files, runs } = inBothFormats(MODULES, CHECKS)

export const PREACT: readonly Stage[] = [
  { peers: ['preact@10.7.0', 'preact-render-to-string@5'], files, runs },
  {
    peers: ['preact@latest', 'preact-render-to-string@latest'],
    files,
    runs,
  },
]
