import type { DefineComponent, PropType, ShallowRef } from 'vue'
import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  watch,
} from 'vue'
import type { Animation, BotijoElement } from '../engine/animate.ts'
import { animateBotijo } from '../engine/animate.ts'
import type { BotijoOptions } from '../options.ts'
import { svgAttrs } from '../render/svg.ts'
import { stillMarkup } from '../still.ts'

/** What a template ref to `<Botijo>` gives you. */
export interface BotijoExposed {
  /** The bot's `<svg>`. */
  readonly element: Readonly<ShallowRef<BotijoElement | undefined>>
  /** Perform a one-off gesture on top of the current state. */
  readonly play: BotijoElement['play']
  /** Look at something from now on. `null` lets go. */
  readonly lookAt: BotijoElement['lookAt']
}

type Choice<Key extends keyof BotijoOptions> = PropType<
  NonNullable<BotijoOptions[Key]>
>

const flag = { type: Boolean, default: undefined }

const props = {
  name: String,
  state: [String, Object] as Choice<'state'>,
  shape: [String, Object] as Choice<'shape'>,
  color: [String, Array] as Choice<'color'>,
  eyes: String as Choice<'eyes'>,
  finish: String as Choice<'finish'>,
  badge: String as Choice<'badge'>,
  badgeCorner: String as Choice<'badgeCorner'>,
  badgeColor: String as Choice<'badgeColor'>,
  shadow: flag,
  size: [Number, String],
  animate: { type: [Boolean, String] as Choice<'animate'>, default: undefined },
  follow: flag,
  lookAt: [Object, Function] as Choice<'lookAt'>,
  interactive: flag,
  level: [Number, Function] as Choice<'level'>,
  speed: Number,
  label: String,
}

/**
 * An animated bot. A template ref to it has a `play` method.
 *
 * @example
 * <Botijo name="ada" state="thinking" :size="96" />
 */
export const Botijo: DefineComponent<BotijoOptions, BotijoExposed> =
  defineComponent({
    name: 'Botijo',
    props,
    setup: (options, { expose }) => {
      const element = shallowRef<BotijoElement>()
      const markup = stillMarkup({ ...options })
      let animation: Animation | undefined

      onMounted(() => {
        animation = animateBotijo(element.value!, { ...options })
      })

      onBeforeUnmount(() => animation?.stop())

      watch(
        () => ({ ...options }),
        (next) => animation?.update(next),
        { flush: 'post' },
      )

      expose({
        element,
        play: (gesture) => element.value?.play(gesture),
        lookAt: (target) => element.value?.lookAt(target),
      } satisfies BotijoExposed)

      return () => {
        return h('svg', {
          ...svgAttrs(options),
          ref: element,
          innerHTML: markup,
        })
      }
    },
  }) as unknown as DefineComponent<BotijoOptions, BotijoExposed>
