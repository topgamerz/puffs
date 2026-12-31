import { expect, test } from 'vitest'
import { hash } from '../../src/core/hash.ts'
import { serveBotijo } from '../../src/server/index.ts'

const KEYS = [
  'state',
  'shape',
  'color',
  'eyes',
  'finish',
  'badge',
  'badgeCorner',
  'badgeColor',
  'shadow',
  'size',
  'animate',
  'speed',
  'level',
  'lookAt',
  'label',
  '__proto__',
  'constructor',
]

const VALUES = [
  '',
  '0',
  '-1',
  'NaN',
  'Infinity',
  '1e309',
  '__proto__',
  'constructor',
  'toString',
  '"><script>alert(1)</script>',
  "'/><foreignObject onload=alert(1)>",
  ']]>',
  '&amp;&#0;&quot;',
  '\0\u0001\u001F\uFFFE\uFFFF',
  '../../etc/passwd',
  'javascript:alert(1)',
  'url(https://evil.dev/x)',
  'botijo',
  '🦊',
  'sky',
  'dot',
  'warning',
  'a'.repeat(5000),
]

const pick = <T>(from: readonly T[], seed: string): T => {
  return from[hash(seed) % from.length]!
}

type Encode = (text: string) => string

const addressOf = (seed: number, encode: Encode): string => {
  const query = KEYS.map((key) => {
    return `${key}=${encode(pick(VALUES, `${seed} ${key}`))}`
  })

  return `https://me.dev/${encode(pick(VALUES, String(seed)))}?${query.join('&')}`
}

const answer = (address: string): Promise<string> => {
  return serveBotijo(new Request(address)).text()
}

const parse = (svg: string): Document => {
  return new DOMParser().parseFromString(svg, 'image/svg+xml')
}

const SEEDS = Array.from({ length: 200 }, (_, seed) => seed)

test.each([encodeURIComponent, encodeURI] as Encode[])(
  'Should always answer with a drawing, whatever it is told through %o',
  async (encode) => {
    const drawings = await Promise.all(
      SEEDS.map((seed) => answer(addressOf(seed, encode))),
    )
    const pages = drawings.map(parse)
    const roots = pages.map(({ documentElement }) => documentElement.nodeName)
    const strange = pages.map((page) => {
      return page.querySelectorAll('script, foreignObject, a, image').length
    })
    const unlabelled = drawings.map((svg) => {
      return svg.replace(/ aria-label="[^"]*"/, '')
    })

    expect(roots).toEqual(SEEDS.map(() => 'svg'))
    expect(strange).toEqual(SEEDS.map(() => 0))
    expect(unlabelled.join('')).not.toMatch(/NaN|undefined|Infinity/)
  },
)
