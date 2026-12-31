// @vitest-environment node
import { expect, test } from 'vitest'
import { CATALOG, recordBotijo, renderBotijo } from '../src/index.ts'

const idsIn = (svg: string): string[] => {
  return [...svg.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id!)
}

test('Should record a bot that moves by itself, without a browser', () => {
  const svg = recordBotijo({ name: 'ada', size: 128 })

  expect(typeof document).toBe('undefined')
  expect(svg).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/)
  expect(svg).toContain('width="128" height="128"')
  expect(svg).toContain('repeatCount="indefinite"')
  expect(svg).not.toContain('<script')
})

test('Should hold still for whoever prefers reduced motion', () => {
  const svg = recordBotijo({ name: 'ada' })
  const [, still] = svg.split('display="none">')

  expect(svg).toContain('prefers-reduced-motion:reduce')
  expect(still).toContain('<path')
  expect(still).not.toContain('<animate')
})

test.each(['gloss', 'crochet', 'fuzz'] as const)(
  'Should give the moving and still %s bots their own ids',
  (finish) => {
    const ids = idsIn(recordBotijo({ name: 'ada', finish, shadow: true }))
    const others = idsIn(recordBotijo({ name: 'bob', finish, shadow: true }))

    expect(new Set([...ids, ...others]).size).toBe(ids.length + others.length)
  },
)

const NUMBERS: Readonly<Record<string, number>> = {
  M: 2,
  L: 2,
  H: 1,
  V: 1,
  Q: 4,
  T: 2,
  C: 6,
  A: 7,
  Z: 0,
}

/** Whether every command of a path has all of its numbers. */
const isWhole = (path: string): boolean => {
  const commands = [...path.matchAll(/([a-z])([^a-z]*)/gi)]

  return commands.every(([, command, rest]) => {
    const needed = NUMBERS[command!.toUpperCase()]
    const count = rest!.match(/-?\d*\.?\d+/g)?.length ?? 0

    return needed ? count > 0 && count % needed === 0 : count === needed
  })
}

test.each(CATALOG.finish)(
  'Should write every path of a %s bot in full while it moves',
  (finish) => {
    const svg = recordBotijo({ finish, state: 'reading', shape: 'cat' })
    const paths = [...svg.matchAll(/ (?:d|values)="(M[^"]*)"/g)].flatMap(
      ([, path]) => path!.split(';'),
    )

    expect(paths).not.toEqual([])
    expect(paths.filter((path) => !isWhole(path))).toEqual([])
  },
)

test('Should leave room for the still pose even when the loop never reaches it', () => {
  const svg = recordBotijo({
    shape: 'circle',
    finish: 'crochet',
    state: {
      still: 0,
      motion: (pose, { since }) => {
        if (!since) pose.x = -30
      },
    },
  })
  const left = Number(/viewBox="([^ ]+)/.exec(svg)![1])

  // The edge of its body gets to -20, and its loops stick out of it.
  expect(left).toBeLessThan(-20.5)
})

test('Should always film the same bot for the same options', () => {
  expect(recordBotijo({ name: 'ada' })).toBe(recordBotijo({ name: 'ada' }))
  expect(recordBotijo()).toBe(recordBotijo({}))
})

test('Should play at another speed', () => {
  const lengths = [1, 2, 0.5, 1e9, 1e-9].map((speed) => {
    return /dur="([\d.]+)s"/.exec(recordBotijo({ state: 'error', speed }))![1]
  })

  expect(lengths).toEqual(['4', '2', '8', '1', '40'])
})

test('Should be a still drawing when time does not pass', () => {
  const stopped = [0, -1, Number.NaN].map((speed) => recordBotijo({ speed }))

  expect(stopped).toEqual(stopped.map(() => renderBotijo()))
})

test('Should say its name, and escape it', () => {
  const svg = recordBotijo({ label: '"><script>botijo</script>' })

  expect(svg).toContain('role="img"')
  expect(svg).toContain('botijo')
  expect(svg).not.toContain('<script')
})

test('Should not be smaller than a still if it stays in its box', () => {
  expect(recordBotijo({ shape: 'circle', state: 'idle' })).toContain(
    'viewBox="0 0 100 100"',
  )
})
