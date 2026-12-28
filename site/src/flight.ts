const GRAVITY = 4200
const GRIP = 5
const ACCELERATE = 'cubic-bezier(.3333,0,.6667,.3333)'
const DECELERATE = 'cubic-bezier(.3333,.6667,.6667,1)'

export const waveAt = (scroll: number, height: number): number => {
  const step = Math.max(1, height * 0.07)

  return Math.min(4, Math.ceil(Math.max(0, scroll - 6) / step))
}

const limit = (value: number, extent: number): number => {
  return Math.max(-extent, Math.min(value, extent))
}

export interface Grip {
  readonly id: number
  readonly startX: number
  readonly startY: number
  readonly offsetX: number
  readonly offsetY: number
  x: number
  y: number
  time: number
  speed: number
  dragging: boolean
}

export const grab = (event: PointerEvent, offsetX = 0, offsetY = 0): Grip => {
  return {
    id: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    offsetX,
    offsetY,
    x: offsetX,
    y: offsetY,
    time: event.timeStamp,
    speed: 0,
    dragging: false,
  }
}

export const pull = (grip: Grip, event: PointerEvent): void => {
  const x = event.clientX - grip.startX
  const y = event.clientY - grip.startY

  if (!grip.dragging && Math.hypot(x, y) < GRIP) return

  const seconds = (event.timeStamp - grip.time) / 1000

  if (seconds > 0)
    grip.speed = limit((y + grip.offsetY - grip.y) / seconds, 800)
  grip.dragging = true
  grip.x = x + grip.offsetX
  grip.y = y + grip.offsetY
  grip.time = event.timeStamp
}

export const position = (x: number, y: number): string => {
  return `translate(${x}px, ${y}px) rotate(${limit(x * 0.08, 26)}deg)`
}

export const flight = (x: number, y: number, speed: number) => {
  const lift = Math.max(Math.abs(x) * 0.15, 26)
  const velocity =
    y > -lift
      ? -Math.sqrt(2 * GRAVITY * (y + lift))
      : Math.min(0, limit(speed, 800))
  const apex = -velocity / GRAVITY
  const height = -y + velocity ** 2 / (2 * GRAVITY)
  const fall = Math.sqrt((2 * height) / GRAVITY)
  const rebound = Math.min(0.17, fall * 0.38)
  const impact = apex + fall
  const duration = impact + rebound * 3 + 0.12
  const rise = (GRAVITY * rebound ** 2) / 2
  const frames: Keyframe[] = [
    {
      offset: 0,
      transform: position(x, y),
      easing: apex ? DECELERATE : ACCELERATE,
    },
  ]

  if (apex) {
    frames.push({
      offset: apex / duration,
      transform: position(x * (fall / impact) ** 2, -height),
      easing: ACCELERATE,
    })
  }

  const touch = (after: number, transform: string, easing = 'linear'): void => {
    frames.push({ offset: (impact + after) / duration, transform, easing })
  }

  touch(0, 'scale(.96, 1.04)')
  touch(0.045, 'scale(1.13, .82)', DECELERATE)
  touch(0.045 + rebound, `translateY(-${rise}px) scale(.97, 1.04)`, ACCELERATE)
  touch(0.045 + 2 * rebound, 'scale(1.045, .94)', DECELERATE)
  touch(0.045 + 2.5 * rebound, `translateY(-${rise / 4}px)`, ACCELERATE)
  touch(0.045 + 3 * rebound, 'scale(1.014, .98)')
  frames.push({ offset: 1, transform: 'none' })

  return { frames, duration: duration * 1000, impact: impact * 1000 }
}
