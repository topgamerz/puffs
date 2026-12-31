import { CATALOG, botijoDataUri } from 'botijo'
import { act } from 'react'
import { expect, test, vi } from 'vitest'
import { FIRST, optionsOf } from '../../site/src/recipe.ts'
import { Finishes } from '../../site/src/sections/finishes.tsx'
import { Maker } from '../../site/src/sections/maker.tsx'
import { bring } from './uses/bring.tsx'

const editor = (name = 'ada', moving = true) => {
  return bring(
    <Maker name={name} framework={[0, vi.fn<(index: number) => void>()]} />,
    moving,
  )
}

test('Should show a sample of each finish in the catalogue', () => {
  const { host, field } = bring(<Finishes name="ada" />)
  const samples = [...host.querySelectorAll('.samples li')]
  const names = samples.map(
    (sample) => sample.querySelector('code')!.textContent,
  )

  expect(names.sort()).toEqual([...CATALOG.finish].sort())
  expect(host.querySelectorAll('.samples svg')).toHaveLength(names.length)

  const colours = () =>
    samples
      .filter((sample) => {
        return /crochet|fuzz/.test(sample.querySelector('code')!.textContent)
      })
      .map((sample) => {
        return sample.querySelector('[data-b=base]')!.getAttribute('stop-color')
      })

  expect(new Set(colours()).size).toBe(2)
  act(() => field('Use my botijo for all nine').click())
  expect(new Set(colours()).size).toBe(1)
})

test.each(['crochet', 'fuzz'] as const)(
  'Should keep the selected %s finish in the code and the saved SVG',
  (finish) => {
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockReturnValue()
    const { field, press, text } = editor()

    act(() => field(finish).click())
    press('Code')
    expect(text('.snippets code')).toContain(`finish="${finish}"`)

    press('Save SVG')
    const [link] = click.mock.contexts as HTMLAnchorElement[]
    expect(link?.href).toBe(
      botijoDataUri({ ...optionsOf(FIRST), finish, size: 512 }),
    )
  },
)

test('Should keep the stitches when changing the shape, eyes and dyes', () => {
  const { button, field, host, press, text } = editor('', false)
  const input = (label: string) =>
    host.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)!
  const reveal = vi.fn<() => void>()
  host.querySelector<HTMLElement>('.editor')!.scrollIntoView = reveal

  act(() => field('crochet').click())
  act(() => input('bunny').click())
  act(() => field('dot').click())
  act(() => input('none').click())
  expect(button('Swap colours').disabled).toBe(true)
  act(() => input('rose').click())
  const shade = input('Custom second colour')
  act(() => {
    Reflect.set(HTMLInputElement.prototype, 'value', '#55aaff', shade)
    shade.dispatchEvent(new Event('input', { bubbles: true }))
  })
  expect(button('Swap colours').disabled).toBe(false)
  press('Swap colours')
  press('Code')

  expect(reveal).toHaveBeenCalledOnce()
  const code = text('.snippets code')
  expect(code).toContain('finish="crochet"')
  expect(code).toContain('shape="bunny"')
  expect(code).toContain('eyes="dot"')
  expect(code).toContain("['#55aaff', 'rose']")
})

test('Should keep motion when trying a random finish and return to gloss on reset', () => {
  const { press, button, field, text } = editor()
  vi.spyOn(Math, 'random').mockReturnValue(0.999)
  press('Motion')
  press('Next state')
  press('spin')
  expect(button('spin').dataset.playing).toBe('true')
  press('Surprise me')
  expect(text('.current-state strong')).toBe('listening')
  press('Design')
  expect(field('fuzz').checked).toBe(true)
  press('Use ada')
  expect(field('gloss').checked).toBe(true)
  act(() => field('fuzz').click())
  press('Reset')
  expect(field('gloss').checked).toBe(true)
})
