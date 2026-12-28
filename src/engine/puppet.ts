import { TAU, blob, isSound } from '../core/geometry.ts'
import { lookOf } from '../look.ts'
import { leapOf } from '../motion/attention.ts'
import { morph } from '../motion/form.ts'
import type { Gesture, GestureSpec } from '../motion/gestures.ts'
import { GESTURES, kicksOf } from '../motion/gestures.ts'
import { blinkAt, ease, lidAt, noise } from '../motion/life.ts'
import type { Pose } from '../motion/pose.ts'
import { integrate, isCalm } from '../motion/springs.ts'
import type { BotijoOptions } from '../options.ts'
import type { Pen } from '../render/eyes.ts'
import { gazeOf } from '../render/eyes.ts'
import { paintFrame } from '../render/frame.ts'
import type { Frame } from '../render/nodes.ts'
import type { Rig } from '../render/rig.ts'
import { sceneMarkup } from '../render/scene.ts'
import { mixTones } from '../render/tones.ts'
import { gleamOf, ongoing, turnsOf } from './acts.ts'
import { collect, patch } from './dom.ts'
import { blinking, chaseGaze } from './gaze.ts'
import { isInvited, targetOf } from './intent.ts'
import type { Puppet } from './posture.ts'
import { postureOf } from './posture.ts'
import { watch } from './sight.ts'
import { giveWay } from './skin.ts'

const FADE = 0.5
const GAZE_RATE = 26
const LID_RATE = 70
const PAUSE = 2
const DEGREES = 360
const RECOIL = 0.1
const HIGH = -10

/** What a bot feels when it becomes someone else. */
const JOLT: GestureSpec = {
  seconds: RECOIL,
  kick: { ripple: 7, squash: -1.75 },
}

export const rigOf = ({ look, form, tones, id }: Puppet): Rig => {
  return { ...look.rig, id, tones, figure: form.figure }
}

/** Draws a bot the way it is right now. */
export const frameOf = <Ink>(puppet: Puppet, pen: Pen<Ink>): Frame<Ink> => {
  const { look, pose, gaze, lid, skin, acts, time } = puppet
  const shown: Pose = {
    ...pose,
    yaw: pose.yaw + turnsOf(acts, time, 'spins') * TAU,
    tilt: pose.tilt + turnsOf(acts, time, 'flips') * DEGREES,
  }

  return paintFrame(
    rigOf(puppet),
    shown,
    {
      gaze: blinking(gaze, lid),
      glyph: look.glyph,
      time,
      dent: skin.dent,
      gleam: gleamOf(acts, time),
    },
    pen,
  )
}

const rebuild = (puppet: Puppet): void => {
  puppet.frame = frameOf(puppet, blob)
  puppet.svg.innerHTML = sceneMarkup(rigOf(puppet), puppet.frame)
  puppet.nodes = collect(puppet.svg)
}

const repaint = (puppet: Puppet): void => {
  const next = frameOf(puppet, blob)

  patch(puppet.nodes, puppet.frame, next)
  puppet.frame = next
}

const chase = (rate: number, seconds: number): number => {
  return 1 - Math.exp(-rate * seconds)
}

const canBlink = (puppet: Puppet): boolean => {
  return isInvited(puppet) && puppet.look.state.blinks !== false
}

/** People often blink when they turn to look at something else. */
const blinkOf = (puppet: Puppet, leap: number): number => {
  const { look, time } = puppet
  const { phase } = look.rig.traits

  if (time - puppet.leapt > PAUSE && leap > noise(Math.floor(time), phase)) {
    puppet.leapt = time
  }

  return Math.max(blinkAt(time, phase), lidAt(time - puppet.leapt))
}

const moveEyes = (puppet: Puppet, seconds: number, leap: number): void => {
  const { look, pose, time, gaze, lid } = puppet
  const { eyes } = look.rig.traits
  const blink = canBlink(puppet) ? blinkOf(puppet, leap) : 0
  const goal = gazeOf(eyes, pose, time, look.glyph)

  puppet.lid = lid + (blink - lid) * chase(LID_RATE, seconds)
  puppet.gaze = chaseGaze(gaze, goal, chase(GAZE_RATE, seconds))
}

const recolor = (puppet: Puppet, seconds: number): void => {
  const { fade, look } = puppet

  if (!fade) return

  const { from } = fade
  const { tones, finish } = look.rig
  const progress = fade.progress + seconds / FADE

  if (progress < 1) {
    puppet.tones = mixTones(from, tones, ease(progress), finish)
    puppet.fade = { from, progress }

    return
  }

  puppet.tones = tones
  puppet.fade = undefined
}

const encore = (puppet: Puppet, seconds: number): void => {
  const { every } = puppet.look.state

  if (!every || !isInvited(puppet)) return

  const [gesture, period] = every
  const before = Math.floor(puppet.since / period)
  const after = Math.floor((puppet.since + seconds) / period)

  if (after > before) act(puppet, gesture)
}

const passTime = (puppet: Puppet, seconds: number): void => {
  encore(puppet, seconds)

  if (isInvited(puppet) || puppet.acts.length) puppet.time += seconds

  puppet.since += seconds
  puppet.acts = ongoing(puppet.acts, puppet.time)
}

/** Moves a bot forward in time. Returns `false` once it has nothing to do. */
export const advance = (
  puppet: Puppet,
  elapsed: number,
  show = repaint,
): boolean => {
  const { pose, speed, form, look, pressed, attention } = puppet
  const seconds = elapsed * Math.max(0, puppet.options.speed ?? 1)
  const target = targetOf(puppet)
  const leap = attention && canBlink(puppet) ? leapOf(pose, attention) : 0

  integrate(pose, speed, target, seconds, 1 + leap)
  moveEyes(puppet, seconds, leap)
  recolor(puppet, seconds)

  const morphing = morph(form, look.rig.figure, seconds)

  puppet.skin = giveWay(puppet.skin, pressed, seconds)
  passTime(puppet, seconds)
  show(puppet)

  return (
    isInvited(puppet) ||
    morphing ||
    puppet.skin.speed !== 0 ||
    puppet.acts.length > 0 ||
    puppet.fade !== undefined ||
    !isCalm(pose, speed, target)
  )
}

/** Takes a bot straight to the still drawing of its state. */
export const snap = (puppet: Puppet): void => {
  watch(puppet)
  Object.assign(puppet, postureOf(puppet))
  repaint(puppet)
}

export const createPuppet = (
  svg: Element,
  options: BotijoOptions,
  id: string,
): Puppet => {
  const attention = undefined
  const puppet: Puppet = {
    ...postureOf({ look: lookOf(options, id), options, attention }),
    svg,
    id,
    options,
    hovered: false,
    pressed: undefined,
    target: null,
    attention,
    frame: {},
    nodes: {},
  }

  rebuild(puppet)

  return puppet
}

/** Kicks never add up, however fast they come: the body would fly apart. */
const push = (puppet: Puppet, spec: GestureSpec): void => {
  const { acts, pose, speed, time } = puppet

  if (!(spec.seconds > 0 && isSound(spec.seconds))) return

  const before = acts.find((current) => current.spec === spec)
  const recent = before && time - before.start < RECOIL

  if (recent || (before && (spec.spins || spec.flips))) return

  for (const [channel, value] of kicksOf(spec)) {
    if (!isSound(value)) continue
    if (channel !== 'y' || pose.y > HIGH) speed[channel] = value
  }

  puppet.acts = [
    ...acts.filter((current) => current !== before),
    { spec, start: time },
  ]
}

export const act = (puppet: Puppet, gesture: Gesture | GestureSpec): void => {
  const spec = typeof gesture === 'string' ? GESTURES[gesture] : gesture

  if (spec) push(puppet, spec)
}

const unroll = ({ look, pose }: Puppet): void => {
  const lap = TAU / look.rig.figure.sides

  pose.roll -= Math.round(pose.roll / lap) * lap
}

/** Gives a bot new options. It finds its own way to the new look. */
export const direct = (puppet: Puppet, options: BotijoOptions): void => {
  const previous = puppet.look
  const look = lookOf(options, puppet.id)

  puppet.options = options
  puppet.look = look

  if (look.rig.tones.paint.join() !== previous.rig.tones.paint.join()) {
    puppet.fade = { from: puppet.tones, progress: 0 }
  }

  if (look.identity !== previous.identity) push(puppet, JOLT)
  if (look.structure !== previous.structure) {
    if (puppet.fade) recolor(puppet, 0)
    else puppet.tones = look.rig.tones

    rebuild(puppet)
  }

  if (look.mood === previous.mood) return

  puppet.since = 0
  unroll(puppet)

  if (look.state.enter) act(puppet, look.state.enter)
}
