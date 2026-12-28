const GRAVITY = 1500
const BOUNCE = 0.8
const FASTEST = 2600
const HIGHEST = 1500

/** Where the ball plays. The top is 0 and the floor is on the heads. */
export interface Court {
  readonly width: number
  readonly floor: number
  readonly radius: number
}

export interface Ball {
  x: number
  y: number
  speedX: number
  speedY: number
  /** How far it has turned, in radians. */
  angle: number
}

const within = (value: number, low: number, high: number): number => {
  return Math.max(low, Math.min(value, high))
}

/** Sends the ball in an arc that comes down at `target`. */
export const serve = (
  ball: Ball,
  { floor, radius }: Court,
  target: number,
  luck = Math.random(),
): void => {
  const top = Math.min(ball.y, radius + (floor - radius) * 0.35 * luck)
  const rise = Math.sqrt((2 * (ball.y - top)) / GRAVITY)
  const fall = Math.sqrt((2 * (floor - top)) / GRAVITY)

  ball.speedX = (target - ball.x) / (rise + fall)
  ball.speedY = -GRAVITY * rise
}

/** Lets go of the ball at the speed of the hand. */
export const toss = (ball: Ball, speedX: number, speedY: number): void => {
  ball.speedX = within(speedX, -FASTEST, FASTEST)
  ball.speedY = within(speedY, -HIGHEST, FASTEST)
}

/** Moves the ball forward in time. Returns whether it is on the heads. */
export const fly = (ball: Ball, court: Court, seconds: number): boolean => {
  const { width, floor, radius } = court

  ball.speedY += GRAVITY * seconds
  ball.x += ball.speedX * seconds
  ball.y += ball.speedY * seconds
  ball.angle += (ball.speedX * seconds) / radius

  const inside = within(ball.x, radius, width - radius)

  if (ball.x !== inside) {
    ball.speedX = Math.sign(inside - ball.x) * Math.abs(ball.speedX) * BOUNCE
    ball.x = inside
  }

  return ball.speedY > 0 && ball.y >= floor
}

/** Seconds until the ball is on the heads. */
export const landingOf = ({ y, speedY }: Ball, { floor }: Court): number => {
  const drop = Math.max(0, floor - y)

  return (Math.sqrt(speedY ** 2 + 2 * GRAVITY * drop) - speedY) / GRAVITY
}
