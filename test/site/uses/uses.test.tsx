import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act } from 'react'
import { expect, test } from 'vitest'
import { Uses } from '../../../site/src/sections/uses.tsx'
import { bring } from './bring.tsx'

const EXAMPLES = resolve('site/src/uses/examples')
const IMPORT = /from '([^']+)'/g

const visit = () => {
  const page = bring(<Uses />)
  const cases = [...page.host.querySelectorAll('article')].map((article) => {
    return { article, title: article.querySelector('h3')!.textContent }
  })

  return {
    ...page,
    cases,
    /** Opens the code of a case and reads its files, by name. */
    open: (article: Element): Map<string, string> => {
      const details = article.querySelector('details')!

      act(() => {
        details.open = true
        details.dispatchEvent(new Event('toggle'))
      })

      const read = (): readonly [name: string, code: string] => {
        const block = details.querySelector('figure')!

        return [
          block.getAttribute('aria-label')!,
          block.querySelector('pre')!.textContent,
        ]
      }
      const files = new Map([read()])

      for (const tab of details.querySelectorAll<HTMLElement>('[role=tab]')) {
        act(() => tab.click())
        files.set(...read())
      }

      return files
    },
  }
}

test('Should name every case and keep its code one tap away', () => {
  const { cases } = visit()

  expect(cases).toHaveLength(7)
  expect(cases[0]!.title).toBe('Agents')
  expect(new Set(cases.map(({ title }) => title)).size).toBe(7)
  expect(
    cases.map(({ article }) => article.querySelector('summary')!.textContent),
  ).toEqual(cases.map(({ title }) => `Code for ${title}`))
})

test('Should show the code that is running, with everything it needs', () => {
  const { cases, open } = visit()

  for (const { article } of cases) {
    const files = open(article)
    const names = [...files.keys()].map((name) => name.replace(/\.tsx?$/, ''))

    for (const [name, code] of files) {
      const imports = [...code.matchAll(IMPORT)].map(([, source]) => source!)

      expect(readFileSync(`${EXAMPLES}/${name}`, 'utf8').trim()).toBe(code)
      expect(['botijo', 'botijo/react', 'react', ...names]).toEqual(
        expect.arrayContaining(
          imports.map((source) => source.replace('./', '')),
        ),
      )
    }
  }
})

test('Should leave out the tabs when there is a single file', () => {
  const { cases, open } = visit()
  const tabs = cases.map(({ article }) => {
    open(article)

    return article.querySelectorAll('[role=tab]').length
  })

  expect(tabs).toEqual([0, 3, 0, 0, 0, 0, 0])
})

test('Should return to the same example after looking at its code', () => {
  const { cases, open, write, field } = visit()
  const { article } = cases[0]!
  const details = article.querySelector('details')!
  const demo = article.querySelector('.live')!
  const summary = details.querySelector('summary')!

  write('Message Nova', 'Can I keep my seat?')
  open(article)
  expect(demo.hasAttribute('inert')).toBe(true)
  expect(summary.textContent).toContain('Demo')

  act(() => {
    details.open = false
    details.dispatchEvent(new Event('toggle'))
  })
  expect(demo.hasAttribute('inert')).toBe(false)
  expect(summary.textContent).toContain('Code')
  expect(field('Message Nova').value).toBe('Can I keep my seat?')
})

test('Should go through the files with the keyboard', () => {
  const { cases, open } = visit()
  const { article } = cases[1]!
  const names = [...open(article).keys()]
  const reach = (key: string): string => {
    const tab = article.querySelector('[role=tab][aria-selected=true]')!

    act(() => {
      tab.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
    })

    return document.activeElement!.textContent
  }

  expect(['Home', 'ArrowRight', 'End', 'ArrowRight'].map(reach)).toEqual([
    names[0],
    names[1],
    names[2],
    names[0],
  ])
  expect(reach('ArrowLeft')).toBe(names[2])
  expect(reach('a')).toBe(names[2])
})

test('Should hide its botijos from screen readers, since the text says it all', () => {
  const { host } = visit()
  const bots = [...host.querySelectorAll('.case .live svg:not(.icon)')]
  const hidden = bots.filter((bot) => bot.closest('[aria-hidden=true]'))

  expect(bots.length).toBeGreaterThan(10)
  expect(hidden).toEqual(bots)
})
