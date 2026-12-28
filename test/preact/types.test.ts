import { signal } from '@preact/signals'
import type { JSX } from 'preact'
import { createRef, h } from 'preact'
import { useRef } from 'preact/hooks'
import { expectTypeOf, test } from 'vitest'
import { defineState } from '../../src/index.ts'
import type {
  BotijoElement,
  BotijoProps,
  State,
} from '../../src/preact/index.ts'
import { Botijo } from '../../src/preact/index.ts'

const focused = defineState({ from: 'working', pose: { open: 0.4 } })

const accepted: BotijoProps[] = [
  {},
  { name: 'ada', state: 'thinking', color: ['honey', '#ff5c86'], key: 'ada' },
  { state: focused, level: () => 0.5, lookAt: null },
  { class: 'bot', style: { opacity: 1 }, id: 'bot', tabIndex: 0 },
  { className: 'bot', style: 'opacity: 1', 'aria-label': 'Ada' },
  { state: signal<State>('idle'), size: signal(96), class: signal('bot') },
  { ref: createRef<BotijoElement>() },
  { ref: (bot) => bot?.play('spin') },
  {
    onClick: ({ clientX, currentTarget }) =>
      currentTarget.setAttribute('x', `${clientX}`),
  },
]

const Hooked = () => h(Botijo, { ref: useRef<BotijoElement>(null) })

const rejected = [
  // @ts-expect-error unknown finish
  () => h(Botijo, { finish: 'gold' }),
  // @ts-expect-error a size is not a boolean
  () => h(Botijo, { size: true }),
  // @ts-expect-error a signal has to hold what the option accepts
  () => h(Botijo, { state: signal(3) }),
  // @ts-expect-error the ref is an svg
  () => h(Botijo, { ref: createRef<HTMLDivElement>() }),
  // @ts-expect-error a bot has no children
  () => Botijo({ children: 'Ada' }),
  // @ts-expect-error the drawing belongs to the bot
  () => Botijo({ dangerouslySetInnerHTML: { __html: '' } }),
]

test('Should describe its props', () => {
  expectTypeOf(accepted).items.toEqualTypeOf<BotijoProps>()
  expectTypeOf(rejected).items.toBeFunction()
  expectTypeOf(Botijo).returns.toEqualTypeOf<JSX.Element>()
  expectTypeOf(Hooked).returns.toBeObject()
})
