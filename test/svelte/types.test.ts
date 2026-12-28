import type { ComponentProps } from 'svelte'
import { mount } from 'svelte'
import { expectTypeOf, test } from 'vitest'
import { defineState } from '../../src/index.ts'
import type { BotijoElement, BotijoProps } from '../../src/svelte/index.ts'
import { Botijo } from '../../src/svelte/index.ts'

const accepted: BotijoProps[] = [
  {},
  { name: 'ada', state: 'thinking', color: ['sky', '#ff5c86'], size: 96 },
  { state: defineState({ from: 'working' }), level: () => 0.5 },
  { class: ['avatar', { big: true }], style: 'margin: 0', 'data-id': 7 },
  { onclick: ({ currentTarget }) => currentTarget.pauseAnimations() },
  { [Symbol('attachment')]: (svg) => svg.pauseAnimations() },
]

const rejected = [
  // @ts-expect-error unknown finish
  () => mount(Botijo, { target: document.body, props: { finish: 'gold' } }),
  // @ts-expect-error unknown state
  () => mount(Botijo, { target: document.body, props: { state: 'bored' } }),
  // @ts-expect-error a bot has nothing inside
  (): BotijoProps => ({ children: 'Ada' }),
  // @ts-expect-error unknown gesture
  (bot: Botijo) => bot.play('moonwalk'),
  // @ts-expect-error a spot has two numbers
  (bot: Botijo) => bot.lookAt({ x: 1 }),
]

test('Should describe its props and its methods', () => {
  expectTypeOf(accepted).items.toEqualTypeOf<BotijoProps>()
  expectTypeOf(rejected).items.toBeFunction()
  expectTypeOf<ComponentProps<typeof Botijo>>().toEqualTypeOf<BotijoProps>()
  expectTypeOf<Botijo['element']>().toEqualTypeOf<BotijoElement | undefined>()
})
