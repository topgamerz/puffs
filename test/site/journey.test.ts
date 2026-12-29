import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { travel } from '../../site/src/journey.ts'
import { fakeScreen, frames, numbersOf } from '../helpers.ts'

const host = document.createElement('div')
const find = (selector: string): HTMLElement => host.querySelector(selector)!
const height = (el: HTMLElement): number => Number(el.dataset.y)
const box = (el: HTMLElement): DOMRect => {
  const y = el.closest('.cover') ? Math.min(340, scrollY) : 0
  return new DOMRect(
    Number(el.dataset.x ?? 0),
    height(el) + y - scrollY,
    1000,
    Number(el.dataset.h ?? 100),
  )
}

const scroll = (top: number, steps = 75): void => {
  vi.stubGlobal('scrollY', top)
  window.dispatchEvent(new Event('scroll'))
  frames(steps)
}

const offset = (node: HTMLElement): number =>
  numbersOf(node.style.translate).at(-1)!

const disconnect = vi.fn<() => void>()
const measured = vi.fn<() => void>()
let reset: () => void
let resize: () => void

beforeEach(() => {
  fakeScreen()
  vi.stubGlobal('innerHeight', 1000)
  vi.stubGlobal('innerWidth', 1200)
  vi.stubGlobal('scrollY', 0)
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resize = callback
      }
      observe = vi.fn<ResizeObserver['observe']>()
      disconnect = disconnect
    },
  )
  host.innerHTML = `
    <header class="hero" data-y="0" data-h="1340">
      <div class="cover" data-y="0" data-h="1000" style="top:-40px">
        <svg class="type-b"></svg><svg class="type-t"></svg>
        <button class="kitten"><svg></svg></button>
        <button class="cap"><svg></svg></button>
        <p class="lead" style="font-size:42px" data-y="670">Living botijos for<span class="frameworks"><a data-y="670" style="font-size:32px">Preact</a></span></p>
      </div>
    </header>
    <main>
      <section>
        <h2 data-y="1560" style="font-size:78px">Every name has one</h2>
        <div class="picker" data-y="2100"></div>
      </section>
      <section><h2 data-y="2540" style="font-size:72px">Seven finishes, one light</h2></section>
      <section><h2 data-y="4190" style="font-size:74px">Make one yourself</h2></section>
      <div class="good">
        <dt style="font-size:26px" data-y="5090">First</dt>
        <dt style="font-size:26px" data-y="5090" data-x="600">Second</dt>
      </div>
    </main>
    <footer><a class="back" data-y="6190"><span data-y="6190" style="font-size:19px">Back to top</span></a></footer>`
  document.body.append(host)
  vi.spyOn(document.body, 'offsetHeight', 'get').mockReturnValue(6600)
  for (const node of host.querySelectorAll<HTMLElement>('[data-y]')) {
    node.getBoundingClientRect = () => box(node)
  }
  for (const node of host.querySelectorAll('button')) {
    Object.defineProperties(node, {
      offsetParent: { value: find('.cover') },
      offsetWidth: { value: 100 },
      offsetLeft: { value: node.matches('.cap') ? 600 : 255 },
      offsetTop: { value: 200 },
    })
  }
  const make = document.createRange.bind(document)
  vi.spyOn(document, 'createRange').mockImplementation(() => {
    measured()
    const range = make()
    const rect = (): DOMRect => {
      const element = range.startContainer.parentElement!
      const { x, y } = box(element)
      const start = range.startOffset
      return new DOMRect(
        x + (start % 12) * 20,
        y + Math.floor(start / 12) * 72,
        Math.min(12, range.endOffset - start) * 20,
        72,
      )
    }
    range.getBoundingClientRect = rect
    range.getClientRects = () => [rect()] as unknown as DOMRectList
    return range
  })
  reset = travel()
  frames(1)
})

afterEach(() => {
  reset()
  host.remove()
  vi.useRealTimers()
})

test('Should take the same two bots from the logo onto the words, one at a time', () => {
  const cat = find('.kitten')
  const ghost = find('.cap')
  const drawing = cat.firstElementChild
  const measurements = measured.mock.calls.length
  expect(measurements).toBeGreaterThan(0)
  expect(cat.style.translate).toBe('')
  scroll(430, 10)
  const first = cat.style.translate
  expect(cat.inert).toBe(true)
  expect(ghost.style.translate).toBe('')
  scroll(445, 2)
  frames(64)
  expect(cat.style.translate).not.toBe(first)
  const lead = offset(cat)
  expect(lead).toBeGreaterThan(430)
  scroll(600)
  expect(ghost.inert).toBe(true)
  expect(offset(cat)).toBe(lead)
  scroll(1200)
  const title = offset(cat)
  expect(title).toBeGreaterThan(lead + 400)
  scroll(1800)
  expect(offset(cat)).toBeGreaterThan(title + 400)
  expect(cat.firstElementChild).toBe(drawing)
  expect(measured).toHaveBeenCalledTimes(measurements)
  scroll(500)
  expect(offset(cat)).toBeCloseTo(lead)
  scroll(0)
  expect(cat.inert).toBe(false)
  expect(ghost.style.translate).toBe('')
  expect(cat.style.rotate).toBe('')
})

test('Should remeasure wrapped headings on a resize, land in the footer and release on pause', () => {
  const cat = find('.kitten')
  scroll(1230)
  const original = offset(cat)
  find('h2').dataset.y = '1620'
  find('.frameworks a').dataset.y = '740'
  resize()
  frames(2)
  expect(offset(cat)).toBeCloseTo(original + 60)
  scroll(2730)
  const sideways = offset(cat)
  scroll(3060)
  expect(offset(cat)).toBeGreaterThan(sideways)
  expect(offset(cat)).toBeLessThan(sideways + 330)
  scroll(2730)
  expect(offset(cat)).toBeCloseTo(sideways)
  scroll(3770)
  expect(offset(cat)).toBeGreaterThan(sideways)
  scroll(5600)
  expect(offset(cat)).toBeGreaterThan(5600)
  scroll(5370, 4)
  reset()
  expect(disconnect).toHaveBeenCalled()
  expect(cat.style.translate).toBe('')
  expect(find('.cap').style.scale).toBe('')
  scroll(1300)
  expect(cat.style.translate).toBe('')
})

test('Should hold both sides of a wide viewport even when it has a scrollbar', () => {
  vi.stubGlobal('innerWidth', 2560)
  vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(2544)
  resize()
  scroll(2730)
  for (const name of ['.kitten', '.cap']) {
    const node = find(name)
    const center = node.offsetLeft + numbersOf(node.style.translate)[1]!
    const inset = name === '.kitten' ? center : 2544 - center
    expect(inset).toBeCloseTo(5.2)
  }
})

test('Should let galleries remember their size before skipping off-screen drawings', () => {
  const root = document.documentElement
  const ready = (): boolean => root.hasAttribute('data-measured')

  expect(ready()).toBe(false)
  frames(1)
  expect(ready()).toBe(true)
  scroll(1200)
  expect(ready()).toBe(true)
  vi.stubGlobal('innerWidth', 640)
  window.dispatchEvent(new Event('resize'))
  expect(ready()).toBe(false)
  frames(2)
  expect(ready()).toBe(true)
  reset()
  expect(ready()).toBe(false)
})

test('Should work out each bot ahead while there is time to spare, and stop on pause', () => {
  const jobs: IdleRequestCallback[] = []
  const cancel = vi.fn<(id: number) => void>()
  const asked: string[] = []
  const spend = (milliseconds: number): void => {
    jobs.shift()!({ didTimeout: false, timeRemaining: () => milliseconds })
  }

  for (const id of ['ada', 'bob', 'eve']) {
    const bot = document.createElement('span')

    bot.className = 'bot'
    bot.getBoundingClientRect = () => {
      asked.push(id)

      return new DOMRect()
    }
    host.append(bot)
  }

  reset()
  vi.stubGlobal('cancelIdleCallback', cancel)
  vi.stubGlobal('requestIdleCallback', (job: IdleRequestCallback) => {
    return jobs.push(job)
  })
  reset = travel()
  frames(1)
  expect(jobs).toHaveLength(0)
  frames(1)
  expect(asked).toEqual([])
  spend(1)
  expect(asked).toEqual(['ada'])
  spend(20)
  expect(asked).toEqual(['ada', 'bob', 'eve'])
  expect(jobs).toHaveLength(0)
  expect(cancel).not.toHaveBeenCalled()
  reset()
  expect(cancel).toHaveBeenCalledExactlyOnceWith(1)
})

test('Should keep falling when the mobile toolbar retracts and still land at the bottom', () => {
  reset()
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  reset = travel()
  frames(1)
  const before = measured.mock.calls.length
  scroll(1200, 6)
  const halfway = offset(find('.kitten'))
  vi.stubGlobal('innerHeight', 1130)
  window.dispatchEvent(new Event('resize'))
  frames(3)
  expect(offset(find('.kitten'))).not.toBe(halfway)
  expect(measured).toHaveBeenCalledTimes(before)
  scroll(5470)
  expect(offset(find('.kitten'))).toBeGreaterThan(5600)
  expect(offset(find('.cap'))).toBeGreaterThan(5600)

  vi.stubGlobal('innerWidth', 800)
  window.dispatchEvent(new Event('resize'))
  frames(2)
  expect(measured.mock.calls.length).toBeGreaterThan(before)
})

test('Should leave time to land on the last title when a tall screen already shows the footer', () => {
  vi.stubGlobal('innerHeight', 2360)
  resize()
  scroll(4000)
  const title = offset(find('.kitten'))
  scroll(4075)
  expect(offset(find('.kitten'))).toBeCloseTo(title)
  scroll(4240)
  expect(offset(find('.kitten'))).toBeGreaterThan(title + 1000)
})

const raised = (): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>('.bouncing-letter'),
]

test('Should bounce only the letters under the two feet without disturbing the heading', () => {
  const marks = new Map<string, Set<Range>>()
  vi.stubGlobal('Highlight', Set)
  vi.stubGlobal('CSS', { highlights: marks })
  const heading = find('h2')
  const text = heading.firstChild!
  scroll(1200, 14)
  expect(raised()).toHaveLength(0)
  for (let i = 0; i < 25 && raised().length < 2; i++) frames(1)
  const contacts = [...marks.get('landing')!]
  const letters = raised()
  expect(contacts).toHaveLength(2)
  expect(contacts.every((range) => range.startContainer === text)).toBe(true)
  expect(letters.map((node) => node.textContent)).toEqual(
    contacts.map((range) => range.toString()),
  )
  expect(letters.every((node) => node.ariaHidden === 'true')).toBe(true)
  const last = letters.at(-1)!
  expect(numbersOf(last.style.transform)[0]).toBeGreaterThan(0)
  frames(10)
  expect(numbersOf(last.style.transform)[0]).toBeLessThan(0)
  frames(28)
  expect(raised()).toHaveLength(0)
  expect(marks.size).toBe(0)
  expect(heading.firstChild).toBe(text)
})

test('Should release a landing on resize or pause, including a hit on the name picker', () => {
  const marks = new Map<string, Set<Range>>()
  vi.stubGlobal('Highlight', Set)
  vi.stubGlobal('CSS', { highlights: marks })
  const picker = find('.picker')
  picker.innerHTML = '<div class="crew"><svg></svg><svg></svg></div>'
  const faces = picker.querySelectorAll('svg')
  faces[0]!.getBoundingClientRect = () => new DOMRect(330, 0, 80, 80)
  faces[1]!.getBoundingClientRect = () => new DOMRect(710, 0, 80, 80)

  scroll(1200, 42)
  expect(marks.size).toBe(1)
  resize()
  frames(1)
  expect(marks.size).toBe(0)
  scroll(1800, 42)
  expect(
    [...faces].every((face) => face.style.transform.includes('scale')),
  ).toBe(true)
  reset()
  expect([...faces].every((face) => !face.style.transform)).toBe(true)
  expect(document.querySelector('.bouncing-letter')).toBeNull()
})
