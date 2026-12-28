import type { Spot } from 'botijo'
import type {
  KeyboardEvent,
  PointerEvent,
  ReactElement,
  RefObject,
} from 'react'
import { useRef } from 'react'
import type { Grip } from '../flight.ts'
import { grab, pull } from '../flight.ts'

const STEP = 40
const STALE = 90
const KEYS: Readonly<Record<string, readonly [x: number, y: number]>> = {
  ArrowLeft: [-STEP, 0],
  ArrowRight: [STEP, 0],
  ArrowUp: [0, -STEP],
  ArrowDown: [0, STEP],
}

interface Hand extends Grip {
  speedX: number
  speedY: number
}

interface TennisBallProps {
  readonly ref: RefObject<HTMLButtonElement | null>
  /** Where it is now, in the window. */
  readonly spot: () => Spot
  /** Hears whether a mouse is about to take it. */
  readonly onTempt: (tempted: boolean) => void
  readonly onHold: (spot: Spot) => void
  readonly onRelease: (speedX: number, speedY: number) => void
  readonly onBlur: () => void
  readonly onNudge: (x: number, y: number) => void
  readonly onStrike: () => void
}

export const TennisBall = ({
  ref,
  spot,
  onTempt,
  onHold,
  onRelease,
  onBlur,
  onNudge,
  onStrike,
}: TennisBallProps): ReactElement => {
  const hand = useRef<Hand>(null)
  const wasDragged = useRef(false)

  const start = (event: PointerEvent<HTMLButtonElement>): void => {
    if (event.button || !event.isPrimary) return

    const { x, y } = spot()

    event.currentTarget.setPointerCapture(event.pointerId)
    wasDragged.current = false
    hand.current = { ...grab(event.nativeEvent, x, y), speedX: 0, speedY: 0 }
    onHold({ x, y })
  }

  const drag = (event: PointerEvent<HTMLButtonElement>): void => {
    const grip = hand.current

    if (!grip || grip.id !== event.pointerId) return

    const { x, y, time } = grip

    pull(grip, event.nativeEvent)

    if (!grip.dragging) return

    const seconds = (grip.time - time) / 1000

    if (seconds > 0) {
      grip.speedX = (grip.speedX + (grip.x - x) / seconds) / 2
      grip.speedY = (grip.speedY + (grip.y - y) / seconds) / 2
    }

    onHold({ x: grip.x, y: grip.y })
  }

  const release = (event: PointerEvent<HTMLButtonElement>): void => {
    const grip = hand.current

    if (!grip || grip.id !== event.pointerId) return

    const isStale = event.timeStamp - grip.time > STALE

    hand.current = null
    wasDragged.current = grip.dragging
    onRelease(isStale ? 0 : grip.speedX, isStale ? 0 : grip.speedY)
  }

  const handleKeyDown = (event: KeyboardEvent): void => {
    const step = KEYS[event.key]

    if (!step) return

    event.preventDefault()
    onNudge(...step)
  }

  return (
    <button
      ref={ref}
      type="button"
      className="tennis-ball"
      aria-label="Ball. The arrow keys move it. Enter throws it."
      onPointerEnter={(event) => onTempt(event.pointerType === 'mouse')}
      onPointerLeave={() => onTempt(false)}
      onPointerDown={start}
      onPointerMove={drag}
      onLostPointerCapture={release}
      onKeyDown={handleKeyDown}
      onBlur={onBlur}
      onClick={(event) => {
        if (event.detail && wasDragged.current) return

        onStrike()
      }}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="50" />
        <path d="M17 12C46 32 46 68 17 88M83 12C54 32 54 68 83 88" />
      </svg>
    </button>
  )
}
