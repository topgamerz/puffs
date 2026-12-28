import type { KeyboardEvent, PointerEvent, ReactElement } from 'react'
import { useRef } from 'react'

export type Ball = readonly [x: number, y: number, radius: number]

interface ModelerProps {
  readonly balls: readonly Ball[]
  readonly onBalls: (balls: readonly Ball[]) => void
}

interface Grip {
  readonly pointer: number
  readonly ball: number
  readonly resizes: boolean
  readonly offset: readonly [x: number, y: number]
}

const EDGE = 50
const SMALLEST = 5
const LARGEST = 40
const NUDGE = 2
const HANDLE = 2.6

const KEYS: Readonly<Record<string, Ball>> = {
  ArrowLeft: [-NUDGE, 0, 0],
  ArrowRight: [NUDGE, 0, 0],
  ArrowUp: [0, -NUDGE, 0],
  ArrowDown: [0, NUDGE, 0],
  '+': [0, 0, NUDGE],
  '-': [0, 0, -NUDGE],
}

const within = (value: number, low: number, high: number): number => {
  return Math.round(Math.min(high, Math.max(low, value)))
}

const tidy = ([x, y, radius]: Ball): Ball => {
  return [
    within(x, -EDGE, EDGE),
    within(y, -EDGE, EDGE),
    within(radius, SMALLEST, LARGEST),
  ]
}

/** Handles sit on the lower right, unless that is out of the canvas. */
const handleAt = (center: number, radius: number): number => {
  const aside = radius * Math.SQRT1_2

  return center + aside > EDGE - HANDLE ? center - aside : center + aside
}

export const Modeler = ({ balls, onBalls }: ModelerProps): ReactElement => {
  const canvas = useRef<SVGSVGElement>(null)
  const grip = useRef<Grip>(null)

  const change = (ball: number, next: Ball): void => {
    onBalls(balls.map((old, index) => (index === ball ? tidy(next) : old)))
  }

  const pointOf = (event: PointerEvent): readonly [x: number, y: number] => {
    const { left, top, width, height } = canvas.current!.getBoundingClientRect()

    return [
      ((event.clientX - left) / width) * 2 * EDGE - EDGE,
      ((event.clientY - top) / height) * 2 * EDGE - EDGE,
    ]
  }

  const grab = (event: PointerEvent, ball: number, resizes: boolean): void => {
    const [x, y] = pointOf(event)
    const [ballX, ballY] = balls[ball]!

    if (event.button) return

    canvas.current!.setPointerCapture(event.pointerId)
    grip.current = {
      pointer: event.pointerId,
      ball,
      resizes,
      offset: [ballX - x, ballY - y],
    }
  }

  const release = (): void => {
    grip.current = null
  }

  const handleMove = (event: PointerEvent): void => {
    if (event.pointerId !== grip.current?.pointer) return

    if (!event.buttons) {
      release()

      return
    }

    const { ball, resizes, offset } = grip.current
    const [x, y] = pointOf(event)
    const [ballX, ballY, radius] = balls[ball]!

    if (resizes) change(ball, [ballX, ballY, Math.hypot(x - ballX, y - ballY)])
    else change(ball, [x + offset[0], y + offset[1], radius])
  }

  const handleKeyDown = (event: KeyboardEvent, ball: number): void => {
    const step = KEYS[event.key]

    if (!step) return

    const [x, y, radius] = balls[ball]!

    event.preventDefault()
    change(ball, [x + step[0], y + step[1], radius + step[2]])
  }

  return (
    <svg
      ref={canvas}
      className="modeler"
      viewBox={`${-EDGE} ${-EDGE} ${EDGE * 2} ${EDGE * 2}`}
      role="group"
      aria-label="Balls. Move them with the arrow keys, resize them with plus and minus."
      onPointerMove={handleMove}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <path className="middle" d="M-3 0H3M0-3V3" />
      {balls.map(([x, y, radius], ball) => (
        // oxlint-disable-next-line react/no-array-index-key
        <g key={ball}>
          <circle
            className="ball"
            cx={x}
            cy={y}
            r={radius}
            tabIndex={0}
            role="button"
            aria-label={`Ball ${ball + 1} at ${x}, ${y}, radius ${radius}`}
            onPointerDown={(event) => grab(event, ball, false)}
            onKeyDown={(event) => handleKeyDown(event, ball)}
          />
          <circle
            className="handle"
            cx={handleAt(x, radius)}
            cy={handleAt(y, radius)}
            r={HANDLE}
            onPointerDown={(event) => grab(event, ball, true)}
          />
        </g>
      ))}
    </svg>
  )
}
