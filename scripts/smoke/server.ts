import type { Stage } from './stage.ts'
import { inBothFormats } from './stage.ts'

const MODULES = {
  hono: 'hono',
  botijo: 'botijo',
  botijoServer: 'botijo/server',
}

const CHECKS = `
const app = new hono.Hono()
const ada = { name: 'ada', state: 'happy', color: '#ff8800', badge: 'dot', badgeCorner: 'bottom-left' }
const logo = botijo.defineShape({ contour: [[0, 0], [4, 0], [0, 3]] })
const drawing = botijo.poseOf({ ...ada, shape: logo })

assert.equal(drawing.eyes.length, 2)
assert.equal(drawing.badge.corner, 'bottom-left')
assert.deepEqual(JSON.parse(JSON.stringify(drawing)), drawing)

app.get('/botijo/:name', ({ req }) => botijoServer.serveBotijo(req.raw))

const check = async (options, draw) => {
  const response = await app.request(botijoServer.botijoUrl('/botijo', options))

  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type'), /^image.svg/)
  assert.equal(await response.text(), draw(ada))
}

check(ada, botijo.renderBotijo)
check({ ...ada, animate: true }, botijo.recordBotijo)
`

const { files, runs } = inBothFormats(MODULES, CHECKS)

export const SERVER: readonly Stage[] = [
  { peers: ['hono@latest'], files, runs },
]
