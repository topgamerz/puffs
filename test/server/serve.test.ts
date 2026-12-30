// @vitest-environment node
import { expect, test } from 'vitest'
import { recordBotijo, renderBotijo } from '../../src/index.ts'
import { botijoUrl, serveBotijo } from '../../src/server/index.ts'

const ask = (address: string, init?: RequestInit): Response => {
  return serveBotijo(new Request(new URL(address, 'https://me.dev'), init))
}

const draw = (address: string): Promise<string> => ask(address).text()

test('Should answer with the bot of the address', async () => {
  const response = ask('/botijo/ada?state=happy&color=ff8800&size=96')

  expect(response.status).toBe(200)
  expect(response.headers.get('Content-Type')).toMatch(/^image\/svg\+xml/)
  expect(await response.text()).toBe(
    renderBotijo({ name: 'ada', state: 'happy', color: '#ff8800', size: 96 }),
  )
})

test('Should only move when it is asked to', async () => {
  expect(await draw('/ada')).not.toContain('<animate')
  expect(await draw('/ada?animate')).toBe(recordBotijo({ name: 'ada' }))
  expect(await draw('/ada?animate&speed=0')).toBe(renderBotijo({ name: 'ada' }))
})

test.each(['crochet', 'fuzz'] as const)(
  'Should preserve a %s finish in still and animated image URLs',
  async (finish) => {
    const options = { name: 'ada', finish, color: ['sky', '#e5f'] } as const
    const url = botijoUrl('/botijo', options)

    expect(await draw(url)).toBe(renderBotijo(options))
    expect(await draw(`${url}&animate`)).toBe(recordBotijo(options))
  },
)

test('Should fall back to the name when it does not know a value', async () => {
  const query = 'state=bored&shape=cone&color=beige&eyes=nose&finish=wood'

  expect(await draw(`/ada?${query}&size=huge`)).toBe(await draw('/ada'))
  expect(await draw('/ada?state=toString&shape=__proto__')).toBe(
    await draw('/ada'),
  )
})

test('Should ignore whatever an image cannot do', async () => {
  expect(await draw('/ada?follow&interactive=true&animate=hover')).toBe(
    await draw('/ada'),
  )
})

test('Should let browsers and networks keep it', () => {
  const { headers } = ask('/ada')

  expect(headers.get('Cache-Control')).toMatch(/^public, max-age=\d+, s-maxage/)
  expect(headers.get('ETag')).toMatch(/^W\/"\w+"$/)
  expect(headers.get('ETag')).toBe(ask('/ada').headers.get('ETag'))
  expect(headers.get('ETag')).not.toBe(ask('/bob').headers.get('ETag'))
})

test('Should not send again what somebody already has', async () => {
  const tag = ask('/ada').headers.get('ETag')!
  const known = [tag, tag.replace('W/', ''), `"old", ${tag}`, '*']
  const answers = known.map((value) => {
    return ask('/ada', { headers: { 'If-None-Match': value } })
  })
  const stale = ask('/ada', { headers: { 'If-None-Match': '"old"' } })

  expect(answers.map(({ status }) => status)).toEqual([304, 304, 304, 304])
  expect(answers[0]!.headers.get('ETag')).toBe(tag)
  expect(answers[0]!.headers.get('Cache-Control')).toContain('max-age')
  expect(await answers[0]!.text()).toBe('')
  expect(stale.status).toBe(200)
})

test('Should answer a HEAD like a GET, without the drawing', async () => {
  const [head, get] = [ask('/ada', { method: 'HEAD' }), ask('/ada')]

  expect(head.status).toBe(200)
  expect([...head.headers]).toEqual([...get.headers])
  expect(await head.text()).toBe('')
})

test('Should let any page read it', () => {
  const preflight = ask('/ada', { method: 'OPTIONS' })
  const answers = [ask('/ada'), preflight, ask('/ada', { method: 'POST' })]

  expect(preflight.status).toBe(204)
  expect(preflight.headers.get('Access-Control-Allow-Methods')).toContain('GET')
  expect(
    answers.map(({ headers }) => headers.get('Access-Control-Allow-Origin')),
  ).toEqual(['*', '*', '*'])
})

test('Should refuse any other method', () => {
  const answers = ['POST', 'PUT', 'DELETE'].map((method) => {
    return ask('/ada', { method })
  })

  expect(answers.map(({ status }) => status)).toEqual([405, 405, 405])
  expect(answers[0]!.headers.get('Allow')).toBe('GET, HEAD, OPTIONS')
})

test('Should be harmless when it is opened on its own', () => {
  const { headers } = ask('/ada')

  expect(headers.get('X-Content-Type-Options')).toBe('nosniff')
  expect(headers.get('Content-Security-Policy')).toMatch(
    /^default-src 'none';.*sandbox$/,
  )
})

test('Should pay no attention to what a framework adds', async () => {
  const handler = serveBotijo as (...args: unknown[]) => Response
  const context = { params: Promise.resolve({ name: 'bob' }) }
  const response = handler(new Request('https://me.dev/ada'), context)

  expect(await response.text()).toBe(await draw('/ada'))
})

test('Should never write what it is told without escaping it', async () => {
  const evil = encodeURIComponent('"><script>alert(1)</script><x y="')
  const keys = [
    'state',
    'shape',
    'color',
    'eyes',
    'finish',
    'size',
    'level',
    'speed',
    'lookAt',
    'label',
  ]
  const query = keys.map((key) => `${key}=${evil}`).join('&')
  const still = await draw(`/${evil}?${query}`)
  const film = await draw(`/${evil}?${query}&animate`)

  expect(still + film).not.toContain('<script')
  expect(still).toContain('aria-label="&quot;&gt;&lt;script&gt;')
})
