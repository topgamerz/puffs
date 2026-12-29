import type { BotijoElement, Spot, Target } from 'botijo'
import type { Player } from '../../src/engine/stage.ts'
import { isMoving, rest, wake } from '../../src/engine/stage.ts'
import type { Ball, Court } from './ball.ts'
import { fly, landingOf, serve, toss } from './ball.ts'

const JUMP = 0.17
const HEAD = 0.1
const SLOWEST = 0.3
const TELLING = 0.05

/** The parts of the page that take part. */
export interface Pitch {
  readonly field: Element
  readonly ball: HTMLElement
  /** The bots under the field. They head the ball. */
  readonly heads: readonly BotijoElement[]
  readonly crowd: readonly BotijoElement[]
  /** Hears where the ball is, in the window. */
  readonly onSpot: (spot: Spot) => void
}

/** What changes on every frame, kept away from React. */
export interface Match extends Pitch, Player {
  readonly state: Ball
  court: Court
  /** Top left corner of the field, in the window. */
  corner: Spot
  /** The middle of every head, from the left of the field. Some are hidden. */
  seats: readonly number[]
  /** Only the spectators that fit across the court need to follow the ball. */
  watching: readonly BotijoElement[]
  /** What everyone looks at. If there is none, the ball. */
  target: Target | null | undefined
  /** Where a hand has the ball, in the window. */
  hand: Spot | undefined
  /** Whether the ball hangs in the air. */
  waits: boolean
  /** Whether somebody is about to take the ball. Time slows down. */
  tempts: boolean
  pace: number
  headed: boolean
  scrolled: boolean
  elapsed: number
}

export const spotOf = ({ state, corner }: Match): Spot => {
  return { x: corner.x + state.x, y: corner.y + state.y }
}

const tell = (match: Match): void => {
  if (match.target === undefined) match.onSpot(spotOf(match))
}

/** Reads where everything is. Frames only write, which keeps them cheap. */
const measure = (match: Match): void => {
  const { left, top, width, height } = match.field.getBoundingClientRect()
  const boxes = new Map(
    match.heads.map((bot) => [bot, bot.getBoundingClientRect()]),
  )
  const radius = match.ball.offsetWidth / 2

  const across = (box: DOMRect): boolean => {
    return box.width > 0 && box.right > left && box.left < left + width
  }
  const heads = [...boxes.values()]
  const tallest = Math.max(...heads.map((box) => box.height))

  match.corner = { x: left, y: top }
  match.court = { width, radius, floor: height - radius + tallest * HEAD }
  match.watching = match.crowd.filter((bot) =>
    across(boxes.get(bot) ?? bot.getBoundingClientRect()),
  )
  match.seats = heads.map((box) => {
    return across(box) ? box.left + box.width / 2 - left : Infinity
  })
}

const show = (match: Match): void => {
  const { ball, state, court, watching } = match
  const x = state.x - court.radius
  const y = state.y - court.radius

  ball.style.transform = `translate(${x}px, ${y}px) rotate(${state.angle}rad)`

  if (match.target !== undefined) return

  // Finding the ball takes a look at the page, but it still is there after it
  // scrolls. A spot is not.
  const target = isMoving(match) ? spotOf(match) : ball

  for (const bot of watching) bot.lookAt(target)
}

const carry = ({ state, corner, hand }: Match): void => {
  if (!hand) return

  state.x = hand.x - corner.x
  state.y = hand.y - corner.y
}

/** The head of somebody on the other side. */
const nextOf = ({ state, court, seats }: Match): number => {
  const { width } = court
  const isLeft = state.x < width / 2
  const others = seats.filter((seat) => {
    const across = (isLeft ? seat : width - seat) / width

    return across > 0.55 && across < 0.95
  })

  return (
    others[Math.floor(Math.random() * others.length)] ??
    width * (isLeft ? 0.75 : 0.25)
  )
}

/** The bot under the ball jumps to meet it. */
const head = (match: Match): void => {
  const { state, court, seats, heads } = match
  const seconds = landingOf(state, court)

  if (match.headed || seconds > JUMP * match.pace) return

  const x = state.x + state.speedX * seconds
  const distances = seats.map((seat) => Math.abs(seat - x))

  match.headed = true
  const closest = Math.min(...distances)
  if (closest < Infinity) heads[distances.indexOf(closest)]!.play('hop')
}

const move = (match: Match, seconds: number): void => {
  const { state, court } = match
  const pace = match.tempts ? SLOWEST : 1

  match.pace += (pace - match.pace) * Math.min(1, seconds * 14)
  head(match)

  if (!fly(state, court, seconds * match.pace)) return

  serve(state, court, nextOf(match))
  match.headed = false
}

/** The ball never waits for its turn to be drawn. */
const step = (match: Match, seconds: number): number => {
  carry(match)

  if (!match.hand && !match.waits) move(match, seconds)

  match.elapsed += seconds

  return Infinity
}

const draw = (match: Match): void => {
  show(match)

  if (match.elapsed < TELLING) return

  match.elapsed = 0
  tell(match)
}

const locate = (match: Match): void => {
  const { left, top } = match.field.getBoundingClientRect()
  match.corner = { x: left, y: top }
  match.scrolled = false
}

/** Share the bots' clock so the ball yields to a swipe with the crowd. */
export const play = (match: Match): void => {
  wake(match)
}

export const pause = (match: Match): void => {
  rest(match)
  show(match)
}

/** Draws everything as it is, unless the next frame is going to. */
const refresh = (match: Match): void => {
  if (isMoving(match)) return

  carry(match)
  show(match)
  tell(match)
}

/** Something moved the page. Nobody has to turn: the ball moved with it. */
export const scroll = (match: Match): void => {
  if (isMoving(match)) {
    match.scrolled = true

    return
  }

  locate(match)
  tell(match)
}

/** Something changed the size of the page. The ball keeps its place in it. */
export const resize = (match: Match): void => {
  const { state, court } = match

  measure(match)
  state.x *= match.court.width / court.width
  state.y *= match.court.floor / court.floor
  if (match.target !== undefined) point(match, match.target)
  refresh(match)
}

/** Holds the ball somewhere in the window. */
export const hold = (match: Match, spot: Spot): void => {
  match.hand = spot
  refresh(match)
}

/** Lets go of the ball at the speed of the hand. */
export const release = (match: Match, speedX = 0, speedY = 0): void => {
  match.hand = undefined
  match.waits = false
  match.tempts = false
  match.headed = false
  match.pace = 1
  toss(match.state, speedX, speedY)
}

/** Sends the ball to the other side. If nothing moves, it is there at once. */
export const strike = (match: Match): void => {
  const { state, court } = match

  release(match)
  serve(state, court, nextOf(match))

  if (isMoving(match)) return

  state.x += state.speedX * landingOf(state, court)
  state.y = court.floor
  refresh(match)
}

/** Moves the ball a little and leaves it in the air. */
export const nudge = (match: Match, x: number, y: number): void => {
  const { state, court } = match
  const { width, floor, radius } = court

  match.waits = true
  state.x = Math.max(radius, Math.min(state.x + x, width - radius))
  state.y = Math.max(0, Math.min(state.y + y, floor))
  refresh(match)
}

/** Has everyone look at something. Without it, at the ball. */
export const point = (match: Match, target?: Target | null): void => {
  match.target = target

  if (target === undefined) {
    refresh(match)

    return
  }

  for (const bot of match.watching) bot.lookAt(target)
}

/** Starts with the ball on the head of somebody on the right. */
export const matchOf = (pitch: Pitch): Match => {
  const match: Match = {
    ...pitch,
    measure: () => {
      if (match.scrolled) locate(match)
    },
    step: (seconds) => step(match, seconds),
    draw: () => draw(match),
    state: { x: 0, y: 0, speedX: 0, speedY: 0, angle: 0.4 },
    court: { width: 0, floor: 0, radius: 1 },
    corner: { x: 0, y: 0 },
    seats: [],
    watching: [],
    target: undefined,
    hand: undefined,
    waits: false,
    tempts: false,
    pace: 1,
    headed: false,
    scrolled: false,
    elapsed: 0,
  }

  measure(match)

  const { width } = match.court
  const right = match.seats.find((seat) => seat > width * 0.6 && seat < width)

  match.state.x = right ?? width / 2
  match.state.y = match.court.floor
  refresh(match)

  return match
}
