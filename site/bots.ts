import type { Connect, Plugin, ResolvedConfig } from 'vite'
import { createServer } from 'vite'
import type * as Server from '../src/server/index.ts'

type Load = () => Promise<typeof Server>

const ENTRY = 'botijo/server'
const PAGE = /^(?:index|404|view)?(?:\.html)?$/

/** Answers with the bot of an address, unless a page lives there. */
const botsAt = (base: string, load: Load): Connect.NextHandleFunction => {
  return async (request, response, next) => {
    const { originalUrl = '', method = 'GET' } = request
    const url = new URL(originalUrl, 'http://localhost')
    const file = url.pathname.slice(base.length)

    if (file.includes('/') || PAGE.test(file)) {
      next()

      return
    }

    try {
      const { serveBotijo } = await load()
      const bot = serveBotijo(new Request(url, { method }))

      for (const [name, value] of bot.headers) response.setHeader(name, value)

      response.setHeader('Cache-Control', 'no-store')
      response.writeHead(bot.status)
      response.end(await bot.text())
    } catch (error) {
      next(error)
    }
  }
}

/** The built page knows nothing of the source, so it has to be read apart. */
const openSource = ({ root, base, resolve }: ResolvedConfig) => {
  return createServer({
    configFile: false,
    root,
    base,
    resolve: { alias: resolve.alias },
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, ws: false },
    appType: 'custom',
    logLevel: 'error',
  })
}

/**
 * Turns every address that has nothing of its own into a bot, drawn by the
 * source as it is right now. It comes after the page, its files and vite.
 */
export const bots = (): Plugin => {
  return {
    name: 'bots',
    configureServer: (server) => {
      const load = () => server.ssrLoadModule(ENTRY) as Promise<typeof Server>

      return () => {
        server.middlewares.use(botsAt(server.config.base, load))
      }
    },
    configurePreviewServer: ({ middlewares, httpServer, config }) => {
      let source: ReturnType<typeof openSource> | undefined
      const load = async () => {
        source ??= openSource(config)

        return (await source).ssrLoadModule(ENTRY) as Promise<typeof Server>
      }

      httpServer.on(
        'close',
        () => void source?.then((server) => server.close()),
      )

      return () => {
        middlewares.use(botsAt(config.base, load))
      }
    },
  }
}
