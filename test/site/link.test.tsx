import { act } from 'react'
import type { Root } from 'react-dom/client'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Moving } from '../../site/src/parts/bot.tsx'
import { Link } from '../../site/src/sections/link.tsx'
import { recordBotijo } from '../../src/record-string.ts'
import { renderBotijo } from '../../src/render-string.ts'
import { fakeScreen, frames } from '../helpers.ts'

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

const WHOLE = 'textarea'

let host: HTMLElement
let root: Root

const show = async (name: string, moving = true): Promise<void> => {
  await act(async () => {
    root.render(
      <Moving value={moving}>
        <Link name={name} />
      </Moving>,
    )
  })
  await act(async () => frames(1))
}

const button = (name: string): HTMLButtonElement => {
  return [...host.querySelectorAll('button')].find(
    ({ textContent }) => textContent === name,
  )!
}

const press = async (name: string): Promise<void> => {
  await act(async () => button(name).click())
}

const write = async (selector: string, value: string): Promise<void> => {
  const field = host.querySelector<Field>(selector)!
  const type = field instanceof HTMLSelectElement ? 'change' : 'input'

  await act(async () => {
    Reflect.set(Object.getPrototypeOf(field), 'value', value, field)
    field.dispatchEvent(new Event(type, { bubbles: true }))
  })
}

const strike = async (key: string): Promise<void> => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true })

  await act(async () => host.querySelector(WHOLE)!.dispatchEvent(event))
}

/** What the visitor would paste somewhere else. */
const code = (label: string): string => {
  return host.querySelector(`[aria-label="${label}"] code`)!.textContent
}

/** The address, as one reads it. */
const spelled = (): string => {
  const bar = host.querySelector('.address')!.cloneNode(true) as Element

  for (const field of bar.querySelectorAll('input, select')) field.remove()

  return bar.textContent
}

const drawing = (): string => {
  const { src } = host.querySelector('img')!

  return decodeURIComponent(src.replace('data:image/svg+xml,', ''))
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  fakeScreen()
  vi.stubGlobal('IntersectionObserver', undefined)
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.useRealTimers()
})

test('Should show the bot that its address gives', async () => {
  await show('ada')

  expect(spelled()).toBe('/botijo/ada?state=love&color=sky&animate')
  expect(drawing()).toBe(
    recordBotijo({ name: 'ada', state: 'love', color: 'sky' }),
  )
  expect(host.querySelector('img')!.alt).toBe('ada')
  const link = host.querySelector<HTMLAnchorElement>('.picture a')!
  expect(link.querySelector('img')).toBe(host.querySelector('.picture img'))
  expect(link.target).toBe('_blank')
  expect(link.textContent).toContain('Open preview in a new tab')
  expect(link.getAttribute('href')).toBe(
    `./view.html#${spelled().slice('/botijo'.length)}`,
  )
  expect(host.querySelector('.picture code')!.textContent).toMatch(
    /^200 · image\/svg\+xml · \d+\.\d kB$/,
  )
})

test('Should stop an old SVG recording when the address changes', async () => {
  const workers: FakeWorker[] = []
  class FakeWorker extends EventTarget {
    constructor() {
      super()
      workers.push(this)
    }

    postMessage = vi.fn<(url: string) => void>()
    terminate = vi.fn<() => void>()
  }
  vi.stubGlobal('Worker', FakeWorker)
  await show('ada')
  const first = workers.at(-1)!
  expect(first.postMessage.mock.calls[0]![0]).toContain('/ada?')
  await show('luna')
  expect(first.terminate).toHaveBeenCalled()
  const latest = workers.at(-1)!
  const data = { source: 'data:image/svg+xml,luna', summary: 'SVG ready' }
  act(() => {
    latest.dispatchEvent(new MessageEvent('message', { data }))
    first.dispatchEvent(new MessageEvent('message', { data: { source: '' } }))
    first.dispatchEvent(new Event('error'))
  })
  expect(drawing()).toBe('luna')
  expect(latest.terminate).toHaveBeenCalled()
})

test('Should render locally when the preview worker cannot load', async () => {
  vi.stubGlobal(
    'Worker',
    class extends EventTarget {
      postMessage(): void {
        this.dispatchEvent(new Event('error'))
      }

      terminate = vi.fn<() => void>()
    },
  )
  await show('ada', false)
  expect(drawing()).toBe(
    renderBotijo({ name: 'ada', state: 'love', color: 'sky' }),
  )
})

test('Should still show the preview if a worker cannot be started', async () => {
  vi.stubGlobal(
    'Worker',
    vi.fn().mockImplementation(() => {
      throw new Error('Unavailable')
    }),
  )
  await show('ada', false)
  expect(drawing()).toBe(
    renderBotijo({ name: 'ada', state: 'love', color: 'sky' }),
  )
})

test('Should hold still while the page does, whatever the address says', async () => {
  await show('ada', false)

  expect(spelled()).toContain('&animate')
  expect(drawing()).toBe(
    renderBotijo({ name: 'ada', state: 'love', color: 'sky' }),
  )
})

test('Should ignore an old image that arrives after the name changes', async () => {
  let respond: (svg: string) => void
  const late = new Promise<string>((resolve) => {
    respond = resolve
  })
  vi.spyOn(Response.prototype, 'text').mockReturnValueOnce(late)
  await show('ada')
  expect(host.querySelector('.picture img')).toBeNull()
  await show('grace')
  const current = drawing()
  expect(current).toContain('<svg')
  await act(async () => respond('<svg id="late"/>'))
  expect(drawing()).toBe(current)
})

test('Should change word by word', async () => {
  await show('ada')
  await write('[aria-label=name]', 'José García')
  await write('[aria-label=state]', 'sleeping')

  expect(spelled()).toBe('/botijo/José García?state=sleeping&color=sky&animate')
  expect(host.querySelector('.picture a')!.getAttribute('href')).toBe(
    './view.html#/Jos%C3%A9%20Garc%C3%ADa?state=sleeping&color=sky&animate',
  )
  expect(code('Address')).toBe(
    'https://example.com/botijo/Jos%C3%A9%20Garc%C3%ADa?state=sleeping&color=sky&animate',
  )
  expect(drawing()).toBe(
    recordBotijo({ name: 'José García', state: 'sleeping', color: 'sky' }),
  )
})

test('Should add and drop params', async () => {
  await show('ada')
  await press('animate')
  await press('color')
  await press('shape')

  expect(spelled()).toBe('/botijo/ada?state=love&shape=cat')
  expect(button('shape').getAttribute('aria-pressed')).toBe('true')
  expect(button('color').getAttribute('aria-pressed')).toBe('false')
  expect(drawing()).toBe(
    renderBotijo({ name: 'ada', state: 'love', shape: 'cat' }),
  )
})

test('Should take a whole address, even one from somewhere else', async () => {
  await show('ada')
  await press('Edit as text')

  const field = host.querySelector<HTMLTextAreaElement>(WHOLE)!

  expect(document.activeElement).toBe(field)
  expect(field.value).toBe('/botijo/ada?state=love&color=sky&animate')

  await write(WHOLE, 'https://bots.dev/a/grace.svg\n?eyes=big&shadow')
  await strike('Enter')

  expect(host.querySelector(WHOLE)).toBeNull()
  expect(document.activeElement).toBe(button('Edit as text'))
  expect(spelled()).toBe('/botijo/grace?eyes=big&shadow')
  expect(drawing()).toBe(
    renderBotijo({ name: 'grace', eyes: 'big', shadow: true }),
  )
})

test('Should keep what is typed as it is, until something else changes it', async () => {
  await show('ada')
  await press('Edit as text')
  await write(WHOLE, '/botijo/ada?state=')

  const field = host.querySelector<HTMLTextAreaElement>(WHOLE)!

  expect(field.value).toBe('/botijo/ada?state=')
  await strike('a')
  expect(host.querySelector(WHOLE)).toBe(field)
  await press('shadow')
  expect(field.value).toBe('/botijo/ada?state&shadow')
  await strike('Escape')
  expect(spelled()).toBe('/botijo/ada?state&shadow')
})

test('Should be whoever the page is about', async () => {
  await show('ada')
  await press('color')
  await show('grace')

  expect(spelled()).toBe('/botijo/grace?state=love&animate')
})

test('Should give the image to paste it anywhere', async () => {
  await show('ada')
  await press('HTML')
  expect(code('Image tag')).toContain(
    'src="https://example.com/botijo/ada?state=love&color=sky&animate"',
  )
  await press('Markdown')
  expect(code('Markdown image')).toBe(
    '![ada](https://example.com/botijo/ada?state=love&color=sky&animate)',
  )
})

test.each([
  'Next.js',
  'Hono',
  'SvelteKit',
  'Cloudflare',
  'Bun',
  'Deno',
  'Node',
])('Should tell how to serve it with %s', async (server) => {
  await show('ada')
  await press(server)

  expect(code(`${server} route`)).toContain('serveBotijo')
  expect(code(`${server} route`)).toContain("botijo/server'")
})

test('Should wait until the preview is visible and disconnect after first sight', async () => {
  let notify: (entries: { intersectionRatio: number }[]) => void
  const stop = vi.fn<() => void>()
  class Observer {
    constructor(update: typeof notify) {
      notify = update
    }
    observe = vi.fn<(node: Element) => void>()
    disconnect = stop
  }
  vi.stubGlobal('IntersectionObserver', Observer)
  await show('ada')
  act(() => notify([]))
  expect(host.querySelector('.picture img')).toBeNull()
  await act(async () => notify([{ intersectionRatio: 0.8 }]))
  expect(host.querySelector('.picture img')).not.toBeNull()
  expect(stop).toHaveBeenCalledOnce()
})

test('Should keep a typed custom colour selectable and an empty name addressable', async () => {
  await show('')
  expect(host.querySelector('.picture a')?.getAttribute('href')).toContain(
    './view.html#/.svg?',
  )
  await press('Edit as text')
  await write(WHOLE, '/botijo/ada?color=7182ff')
  await strike('Enter')
  expect(
    host.querySelector<HTMLSelectElement>('[aria-label=color]')!.value,
  ).toBe('7182ff')
})

test.each(['pearl', 'crochet', 'fuzz'] as const)(
  'Should copy a shareable link on this host with a safe name and the %s finish',
  async (finish) => {
    const writeText = vi
      .fn<(value: string) => Promise<void>>()
      .mockResolvedValue()
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    await show('Fran & Zoë')
    await press('finish')
    await write('[aria-label="finish"]', finish)
    await press('Copy link')

    const link = host.querySelector<HTMLAnchorElement>('.picture a')!
    expect(writeText).toHaveBeenCalledWith(link.href)
    expect(new URL(link.href).origin).toBe(location.origin)
    expect(link.href).toContain('view.html#/Fran%20%26%20Zo%C3%AB?')
    expect(link.href).toContain(`finish=${finish}`)
  },
)

test('Should share the badge, its colour and corner in the preview URL', async () => {
  await show('ada')
  await press('animate')
  await press('badge')
  await press('badgeCorner')
  await press('badgeColor')
  await write('[aria-label=badge]', 'error')
  await write('[aria-label=badgeCorner]', 'top-left')
  await write('[aria-label=badgeColor]', 'honey')

  expect(spelled()).toContain(
    '&badge=error&badgeCorner=top-left&badgeColor=honey',
  )
  expect(drawing()).toBe(
    renderBotijo({
      name: 'ada',
      state: 'love',
      color: 'sky',
      badge: 'error',
      badgeCorner: 'top-left',
      badgeColor: 'honey',
    }),
  )
})
