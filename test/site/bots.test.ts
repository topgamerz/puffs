// @vitest-environment node
import type { ServerResponse } from 'node:http'
import type { Connect, ViteDevServer } from 'vite'
import { expect, test, vi } from 'vitest'
import { bots } from '../../site/bots.ts'
import * as Server from '../../src/server/index.ts'

type Handler = (
  request: Partial<Connect.IncomingMessage>,
  response: ServerResponse,
  next: (error?: unknown) => void,
) => Promise<void>

interface Answer {
  readonly status: number | undefined
  readonly headers: Readonly<Record<string, string>>
  readonly body: string
  /** Whether it was left for vite, and with what error. */
  readonly passed: readonly unknown[][]
}

const start = (load: () => Promise<unknown> = async () => Server) => {
  const use = vi.fn<(handler: Handler) => void>()
  const server = {
    config: { base: '/botijo/' },
    middlewares: { use },
    ssrLoadModule: load,
  } as unknown as ViteDevServer
  const configure = bots().configureServer as (
    server: ViteDevServer,
  ) => () => void
  const finish = configure(server)

  return { use, finish }
}

const ask = async (
  address: string,
  load?: () => Promise<unknown>,
): Promise<Answer> => {
  const { use, finish } = start(load)
  const headers: Record<string, string> = {}
  const response = {
    setHeader: (name: string, value: string) => {
      headers[name.toLowerCase()] = value
    },
    writeHead: vi.fn<(status: number) => void>(),
    end: vi.fn<(body: string) => void>(),
  }
  const next = vi.fn<(error?: unknown) => void>()

  finish()
  await use.mock.calls[0]![0](
    { originalUrl: address, method: 'GET' },
    response as unknown as ServerResponse,
    next,
  )

  return {
    status: response.writeHead.mock.calls[0]?.[0],
    headers,
    body: response.end.mock.calls[0]?.[0] ?? '',
    passed: next.mock.calls,
  }
}

test('Should turn an address of the demo into a bot, never kept', async () => {
  const { status, headers, body } = await ask('/botijo/ada?state=happy')

  expect(status).toBe(200)
  expect(headers['content-type']).toMatch(/^image\/svg\+xml/)
  expect(headers['cache-control']).toBe('no-store')
  expect(body).toMatch(/^<svg/)
})

test('Should leave pages and folders alone', async () => {
  const addresses = [
    '/botijo/',
    '/botijo/?name=ada',
    '/botijo/index.html',
    '/botijo/index',
    '/botijo/404.html',
    '/botijo/src/main.tsx',
  ]
  const answers = await Promise.all(addresses.map((address) => ask(address)))

  expect(answers.map(({ body }) => body)).toEqual(addresses.map(() => ''))
  expect(answers.map(({ passed }) => passed)).toEqual(addresses.map(() => [[]]))
})

test('Should let vite and the public files go first', () => {
  const { use, finish } = start()

  expect(use).not.toHaveBeenCalled()
  finish()
  expect(use).toHaveBeenCalledOnce()
})

test('Should let vite tell what is wrong with the source', async () => {
  const error = new Error('Unexpected token')
  const { passed } = await ask('/botijo/ada', () => Promise.reject(error))

  expect(passed).toEqual([[error]])
})
