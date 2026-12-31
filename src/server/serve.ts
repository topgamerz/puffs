import { hash } from '../core/hash.ts'
import { recordBotijo } from '../record-string.ts'
import { renderBotijo } from '../render-string.ts'
import { optionsIn } from './params.ts'

const METHODS = 'GET, HEAD, OPTIONS'
const DAY = 86_400
const WEEK = DAY * 7

const OPEN = {
  'Access-Control-Allow-Origin': '*',
  'Cross-Origin-Resource-Policy': 'cross-origin',
  'X-Content-Type-Options': 'nosniff',
}

const IMAGE = {
  ...OPEN,
  'Cache-Control': `public, max-age=${DAY}, s-maxage=${WEEK}, stale-while-revalidate=${WEEK}`,
  'Content-Security-Policy':
    "default-src 'none'; style-src 'unsafe-inline'; sandbox",
}

const isFresh = (request: Request, tag: string): boolean => {
  const known = request.headers.get('If-None-Match') ?? ''

  return known.trim() === '*' || known.includes(tag)
}

/**
 * Answers a request with the bot its address describes, as an SVG. The end of
 * the path is the name, and every other option is a query param: `state`,
 * `shape`, `color`, `eyes`, `finish`, `badge`, `badgeCorner`, `badgeColor`,
 * `shadow`, `size`, `level`, `lookAt` and
 * `label`. With `animate` the bot moves by itself, at the `speed` you say.
 *
 * It only needs the web standards, so it is a route handler almost anywhere.
 */
export const serveBotijo = (request: Request): Response => {
  const { method, url } = request

  if (method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        ...OPEN,
        Allow: METHODS,
        'Access-Control-Allow-Methods': METHODS,
        'Access-Control-Allow-Headers': '*',
        'Access-Control-Max-Age': String(DAY),
      },
    })
  }

  if (method !== 'GET' && method !== 'HEAD') {
    return new Response(null, {
      status: 405,
      headers: { ...OPEN, Allow: METHODS },
    })
  }

  const options = optionsIn(new URL(url))
  const svg = options.animate ? recordBotijo(options) : renderBotijo(options)
  const tag = `"${hash(svg).toString(36)}"`
  const headers = { ...IMAGE, ETag: `W/${tag}` }

  if (isFresh(request, tag)) return new Response(null, { status: 304, headers })

  return new Response(method === 'HEAD' ? null : svg, {
    headers: { ...headers, 'Content-Type': 'image/svg+xml; charset=utf-8' },
  })
}
