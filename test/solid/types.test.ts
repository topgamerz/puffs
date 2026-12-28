import { createSignal } from 'solid-js'
import { expectTypeOf, test } from 'vitest'
import type { BotijoElement, BotijoProps } from '../../src/solid/index.ts'
import { Botijo } from '../../src/solid/index.ts'

const [, setBot] = createSignal<BotijoElement>()

const accepted: BotijoProps[] = [
  {},
  { name: 'ada', state: 'thinking', level: () => 0.5, size: '2em' },
  { class: ['avatar', { busy: true }], style: { color: 'red' }, id: 'bot' },
  { onClick: (event) => event.clientX, viewBox: '0 0 50 50' },
  { ref: setBot },
  { ref: (bot) => bot.play('spin') },
  { ref: [setBot, (bot) => bot.lookAt(null)] },
]

const rejected: BotijoProps[] = [
  // @ts-expect-error unknown finish
  { finish: 'gold' },
  // @ts-expect-error unknown gesture
  { ref: (bot) => bot.play('moonwalk') },
  // @ts-expect-error that is how React spells it
  { className: 'avatar' },
  // @ts-expect-error the drawing is up to the bot
  { innerHTML: '<g />' },
  // @ts-expect-error the drawing is up to the bot
  { children: 'ada' },
]

test('Should describe its props', () => {
  expectTypeOf(Botijo).parameter(0).toEqualTypeOf<BotijoProps>()
  expectTypeOf([...accepted, ...rejected]).items.toEqualTypeOf<BotijoProps>()
  expectTypeOf<BotijoProps['class']>().not.toBeAny()
  expectTypeOf<BotijoProps['onClick']>().not.toBeAny()
  expectTypeOf<BotijoProps['ref']>().not.toBeAny()
})
