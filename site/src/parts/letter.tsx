import type { BotijoElement } from 'botijo'
import type { PointerEvent, ReactElement } from 'react'
import {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import type { Place } from '../cast.ts'
import { WIGGLE } from '../cast.ts'
import type { Grip } from '../flight.ts'
import { flight, grab, position, pull } from '../flight.ts'
import { Bot, Moving } from './bot.tsx'

interface LetterProps {
  readonly part: Place
  readonly turn: number
  readonly wave: number
  readonly follow: boolean
}

const land = (
  node: HTMLElement,
  x: number,
  y: number,
  speed: number,
  on?: string,
  delay = 0,
): Animation[] => {
  const { frames, duration, impact } = flight(x, y, speed)
  const drop = node.animate(frames, { duration, delay, fill: 'backwards' })
  const support = on && node.parentElement?.querySelector(on)

  if (!support) return [drop]

  const bump = support.animate(
    [
      { scale: '1 1' },
      { scale: '1.04 .92', offset: 0.17 },
      { scale: '.98 1.04', offset: 0.45 },
      { scale: '1.01 .99', offset: 0.74 },
      { scale: '1 1' },
    ],
    { duration: 380, delay: delay + impact },
  )

  return [drop, bump]
}

export const Letter = ({
  part,
  turn,
  wave,
  follow,
}: LetterProps): ReactElement => {
  const { place, label, looks, idle, state, on } = part
  const element = useRef<BotijoElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const grip = useRef<Grip>(null)
  const actions = useRef<Animation[]>([])
  const wasDragged = useRef(false)
  const moving = useContext(Moving)
  const [index, setIndex] = useState(0)
  const [morph, setMorph] = useState(false)
  const [shape, color, eyes] = looks[(turn + index) % looks.length]!
  const finish = turn % 2 && part.alternate ? part.alternate : part.finish
  const shown = !part.wave || wave >= part.wave
  const resting = moving && !wave && !index && !turn

  useEffect(() => {
    if (!idle || !resting) return undefined

    let reset: ReturnType<typeof setTimeout>
    let cycle: ReturnType<typeof setInterval>
    const change = (): void => {
      setMorph(true)
      reset = setTimeout(() => setMorph(false), 2700)
    }
    const start = setTimeout(() => {
      change()
      cycle = setInterval(change, 18000)
    }, idle[1])

    return () => {
      clearTimeout(start)
      clearTimeout(reset)
      clearInterval(cycle)
      setMorph(false)
    }
  }, [idle, resting])

  const cancel = useCallback((): void => {
    for (const animation of actions.current) animation.cancel()
    actions.current = []
  }, [])

  useLayoutEffect(() => {
    const node = button.current!
    if (!moving || !shown || node.inert || !node.animate) return undefined

    const { width, bottom } = node.getBoundingClientRect()
    if (!width || bottom < 0) return undefined

    const distance = part.wave ? bottom + 20 : width * 0.8
    const delay = part.wave ? (part.wave - 1) * 70 : part.delay

    actions.current = land(node, 0, -distance, 0, on, delay)

    return cancel
  }, [moving, shown, part, on, cancel])

  const start = (event: PointerEvent<HTMLButtonElement>): void => {
    if (event.button || !event.isPrimary) return

    const node = event.currentTarget
    for (const animation of actions.current) {
      if (animation.playState === 'running') animation.pause()
    }
    const { transform } = getComputedStyle(node)
    const offset =
      transform === 'none' ? undefined : new DOMMatrixReadOnly(transform)

    node.setPointerCapture(event.pointerId)
    wasDragged.current = false
    grip.current = grab(event.nativeEvent, offset?.e, offset?.f)
  }

  const drag = (event: PointerEvent<HTMLButtonElement>): void => {
    const hand = grip.current

    if (!hand || hand.id !== event.pointerId) return

    const held = hand.dragging

    pull(hand, event.nativeEvent)
    if (!hand.dragging) return

    const node = event.currentTarget
    if (!held) cancel()
    node.style.transform = position(hand.x, hand.y)
  }

  const release = (event: PointerEvent<HTMLButtonElement>): void => {
    const hand = grip.current

    if (!hand || hand.id !== event.pointerId) return

    grip.current = null
    wasDragged.current = hand.dragging
    if (!hand.dragging) {
      for (const animation of actions.current) {
        if (animation.playState === 'paused') animation.play()
      }

      return
    }

    const node = event.currentTarget
    node.style.removeProperty('transform')
    if (moving && typeof node.animate === 'function') {
      const speed = event.timeStamp - hand.time > 90 ? 0 : hand.speed

      actions.current = land(node, hand.x, hand.y, speed, on)
    }
  }

  return (
    <button
      ref={button}
      className={`letter ${place}`}
      data-finish={finish}
      type="button"
      aria-label={`Change ${label}`}
      disabled={!shown}
      aria-hidden={!shown}
      onPointerDown={start}
      onPointerMove={drag}
      onLostPointerCapture={release}
      onClick={(event) => {
        if (event.detail && wasDragged.current) return

        setIndex(index + 1)
        element.current?.play(WIGGLE)
      }}
    >
      <Bot
        ref={element}
        name={place}
        size="100%"
        follow={follow || Boolean(part.wave && moving)}
        interactive
        shape={idle && resting && morph ? idle[0] : shape}
        color={color}
        eyes={eyes}
        finish={finish}
        state={state}
      />
    </button>
  )
}
