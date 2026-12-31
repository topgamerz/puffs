import { createRef } from 'react'
import { expectTypeOf, test } from 'vitest'
import { h } from 'vue'
import type {
  BotijoElement,
  BotijoOptions,
  GestureSpec,
  MountedBotijo,
  Spot,
  State,
  Target,
} from '../src/index.ts'
import {
  CATALOG,
  defineGesture,
  defineShape,
  defineState,
  mountBotijo,
  renderBotijo,
  traitsOf,
} from '../src/index.ts'
import { Botijo as ReactBotijo } from '../src/react/index.ts'
import { botijoUrl, serveBotijo } from '../src/server/index.ts'
import type { BotijoExposed } from '../src/vue/index.ts'
import { Botijo as VueBotijo } from '../src/vue/index.ts'

const focused = defineState({
  from: 'working',
  pose: { open: 0.4 },
  motion: (pose, { time, level = 0 }) => {
    pose.tilt += Math.sin(time) + level
  },
})

const moonwalk = defineGesture({
  seconds: 1.2,
  track: { x: [0, -12, 12, 0], tilt: [0, 8, -8, 0] },
})

const mouse = defineShape({
  softness: 4,
  parts: [
    [0, 8, 28],
    [-26, -20, 17, -30, -24, 12],
  ],
})

const accepted: BotijoOptions[] = [
  {},
  { name: 'ada', state: 'thinking', finish: 'pearl', color: 'sky' },
  { color: '#ff8800', state: focused, level: () => 0.5 },
  { state: { eyes: 'heart' } },
  { state: { eyes: 'big' } },
  { color: ['honey', '#ff5c86'], eyes: 'big', animate: 'hover' },
  { shape: mouse },
  {
    shape: defineShape({
      contour: [
        [0, 0],
        [1, 0],
        [0, 1],
      ],
    }),
  },
  { shape: defineShape({ radii: [5, 2, 6, 3] }) },
  { state: 'warning', badgeCorner: 'bottom-right', badgeColor: '#07a' },
  { badge: 'dot', state: 'thinking' },
  { state: defineState({ enter: moonwalk, every: [moonwalk, 6] }) },
  { state: { enter: 'pop', every: [defineGesture({ from: 'nod' }), 3] } },
  { lookAt: { x: 812, y: 340 }, follow: true },
  { lookAt: document.body },
  { lookAt: document.createElementNS('http://www.w3.org/2000/svg', 'rect') },
  { lookAt: new MouseEvent('click') },
  { lookAt: () => document.querySelector('button') },
  { lookAt: () => undefined },
  { lookAt: null },
]

const rejected = [
  // @ts-expect-error unknown state
  () => renderBotijo({ state: 'bored' }),
  // @ts-expect-error colour names are not CSS keywords
  () => renderBotijo({ color: 'orange' }),
  // @ts-expect-error a body has one colour or two
  () => renderBotijo({ color: ['sky', 'mint', 'lime'] }),
  // @ts-expect-error a ball has three numbers
  () => defineShape({ parts: [[0, 0]] }),
  // @ts-expect-error a contour has points, not balls
  () => defineShape({ contour: [[0, 0, 5]] }),
  // @ts-expect-error choose a single way to make the body
  () => defineShape({ radii: [1, 2, 3], parts: [] }),
  // @ts-expect-error the badge needs a corner
  () => <ReactBotijo badge="dot" badgeCorner="top" />,
  // @ts-expect-error unknown badge
  () => defineState({ badge: 'red' }),
  // @ts-expect-error unknown eyes
  () => defineState({ eyes: 'nose' }),
  // @ts-expect-error unknown channel
  () => defineState({ pose: { nose: 1 } }),
  // @ts-expect-error unknown gesture
  () => mountBotijo(document.body).play('moonwalk'),
  // @ts-expect-error a name is not a gesture of your own
  () => defineState({ enter: 'moonwalk' }),
  // @ts-expect-error unknown gesture to start from
  () => defineGesture({ from: 'moonwalk' }),
  // @ts-expect-error unknown channel
  () => defineGesture({ track: { nose: [0, 1, 0] } }),
  // @ts-expect-error gravity owns the height: use a kick
  () => defineGesture({ track: { y: [0, -10, 0] } }),
  // @ts-expect-error a track is a list of values
  () => defineGesture({ track: { tilt: 8 } }),
  // @ts-expect-error unknown state
  () => botijoUrl('/botijo', { state: 'bored' }),
  // @ts-expect-error a point has two numbers
  () => renderBotijo({ lookAt: { x: 812 } }),
  // @ts-expect-error a selector is not an element
  () => mountBotijo(document.body, { lookAt: '#send' }),
  // @ts-expect-error a ref is read with a function
  () => <ReactBotijo lookAt={createRef<HTMLButtonElement>()} />,
  // @ts-expect-error `null` lets go, a function is only an option
  () => mountBotijo(document.body).lookAt(() => null),
  // @ts-expect-error unknown finish
  () => <ReactBotijo finish="gold" />,
  // @ts-expect-error unknown finish
  () => h(VueBotijo, { finish: 'gold' }),
]

test('Should describe its options', () => {
  expectTypeOf(accepted).items.toEqualTypeOf<BotijoOptions>()
  expectTypeOf(rejected).items.toBeFunction()
  expectTypeOf(CATALOG.state).items.toEqualTypeOf<State>()
  expectTypeOf(traitsOf('ada').gap).toBeNumber()
  expectTypeOf(moonwalk).toEqualTypeOf<GestureSpec>()
  expectTypeOf(mountBotijo(document.body).play).toBeCallableWith(moonwalk)
  expectTypeOf(<ReactBotijo state={focused} className="bot" />).toBeObject()
  expectTypeOf(h(VueBotijo, { state: focused, class: 'bot' })).toBeObject()
})

test('Should be a route wherever requests and responses are standard', () => {
  type Context = { params: Promise<{ name: string }> }

  expectTypeOf(serveBotijo).toExtend<
    (request: Request, context: Context) => Response | Promise<Response>
  >()
})

test('Should be told where to look the same way everywhere', () => {
  type LookAt = (target: Target | null) => void

  expectTypeOf<BotijoElement['lookAt']>().toEqualTypeOf<LookAt>()
  expectTypeOf<MountedBotijo['lookAt']>().toEqualTypeOf<LookAt>()
  expectTypeOf<BotijoExposed['lookAt']>().toEqualTypeOf<LookAt>()
  expectTypeOf<MouseEvent>().toExtend<Spot>()
  expectTypeOf<DOMRect>().toExtend<Target>()
})
