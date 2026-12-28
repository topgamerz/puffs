import { serveBotijo } from 'botijo/server'

const DEMO = 'https://zamarrowski.github.io/botijo/'

export default {
  fetch: (request: Request): Response => {
    const { pathname } = new URL(request.url)

    return pathname === '/' ? Response.redirect(DEMO) : serveBotijo(request)
  },
}
