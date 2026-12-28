import type { Gesture, GestureSpec } from '../motion/gestures.ts'
import type { BotijoOptions, Target } from '../options.ts'
import { isInvited, isStill } from './intent.ts'
import { act, advance, createPuppet, direct, snap } from './puppet.ts'
import { watch } from './sight.ts'
import type { Performer } from './stage.ts'
import { LONGEST_FRAME, enter, isMoving, leave, rest, wake } from './stage.ts'

/**
 * The bot's `<svg>`, with a `play` method on it, the way a `<video>` has one.
 */
export interface BotijoElement extends SVGSVGElement {
  /** Perform a one-off gesture on top of the current state. */
  play: (gesture: Gesture | GestureSpec) => void
  /**
   * Look at a point of the window or at an element from now on. `null` lets
   * go, and the bot goes back to what its options say. If it does not move,
   * call it again when its target does.
   */
  lookAt: (target: Target | null) => void
}

export interface Animation {
  readonly update: (options: BotijoOptions) => void
  readonly stop: () => void
}

const HEAD_START = 0.1

let instances = 0
let realm = ''

const uniqueId = (): string => {
  realm ||= Math.random().toString(36).slice(2, 7)

  return `b${realm}${(instances++).toString(36)}`
}

const isSame = (before: BotijoOptions, after: BotijoOptions): boolean => {
  const keys = Object.keys({ ...before, ...after })

  return keys.every((key) => {
    return Object.is(
      before[key as keyof BotijoOptions],
      after[key as keyof BotijoOptions],
    )
  })
}

const angleTo = (svg: Element, event: PointerEvent): number => {
  const { left, top, width, height } = svg.getBoundingClientRect()

  return Math.atan2(
    event.clientY - top - height / 2,
    event.clientX - left - width / 2,
  )
}

export const animateBotijo = (
  svg: SVGSVGElement,
  options: BotijoOptions,
): Animation => {
  const puppet = createPuppet(svg, options, uniqueId())
  let visible: boolean | undefined

  /** Draws the bot at once when no frame is going to do it. */
  const hold = (): void => {
    if (visible === false || isInvited(puppet) || isMoving(performer)) return

    snap(puppet)
  }

  const performer: Performer = {
    element: svg,
    measure: () => watch(puppet),
    step: (seconds) => {
      // On a slow display two turns can span more than one safe spring step.
      if (seconds > LONGEST_FRAME) {
        seconds /= 2
        advance(puppet, seconds, () => undefined)
      }
      if (!advance(puppet, seconds)) rest(performer)
    },
    reveal: (shown) => {
      visible = shown
      performer.refresh()
    },
    refresh: () => {
      if (visible && isInvited(puppet)) {
        wake(performer)

        return
      }

      rest(performer)
      hold()
    },
  }

  const play: BotijoElement['play'] = (gesture) => {
    if (visible === false || isStill(puppet)) return

    act(puppet, gesture)

    if (visible) wake(performer)
    else advance(puppet, HEAD_START)
  }

  const lookAt: BotijoElement['lookAt'] = (target) => {
    puppet.target = target
    hold()
  }

  const handlePointer = (event: PointerEvent): void => {
    const { type } = event
    const released = type === 'pointerup' && puppet.pressed !== undefined

    puppet.hovered = type !== 'pointerleave' && type !== 'pointercancel'
    puppet.pressed =
      type === 'pointerdown' && puppet.options.interactive
        ? angleTo(svg, event)
        : undefined

    if (!visible || isStill(puppet)) return
    if (released) act(puppet, 'hop')

    wake(performer)
  }

  const events = [
    'pointerenter',
    'pointerleave',
    'pointerdown',
    'pointerup',
    'pointercancel',
  ] as const

  for (const type of events) svg.addEventListener(type, handlePointer)

  Object.assign(svg, { play, lookAt })
  enter(performer)

  if (options.lookAt) hold()

  return {
    update: (next) => {
      const { options: before } = puppet

      if (isSame(before, next)) return

      if (isSame({ ...before, lookAt: next.lookAt }, next)) {
        puppet.options = next
        hold()

        return
      }

      direct(puppet, next)

      if (visible && !isStill(puppet)) wake(performer)
      else {
        rest(performer)
        snap(puppet)
      }
    },
    stop: () => {
      leave(performer)

      for (const type of events) svg.removeEventListener(type, handlePointer)
    },
  }
}
