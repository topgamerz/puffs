import { clamp } from '../core/geometry.ts'
import { aim } from '../motion/aim.ts'
import { attend } from '../motion/attention.ts'
import { glanceAt } from '../motion/life.ts'
import type { Pose } from '../motion/pose.ts'
import { levelOf, stillPose } from '../still.ts'
import { perform } from './acts.ts'
import type { Puppet } from './posture.ts'
import { prefersStillness } from './stage.ts'

const SWAY = 9

/** Whether the bot never moves, whatever happens to it. */
export const isStill = ({ options }: Pick<Puppet, 'options'>): boolean => {
  return options.animate === false || prefersStillness()
}

/** Whether the bot is allowed to live its life right now. */
export const isInvited = (
  puppet: Pick<Puppet, 'options' | 'hovered'>,
): boolean => {
  const { options, hovered } = puppet

  return !isStill(puppet) && (options.animate !== 'hover' || hovered)
}

const glance = ({ look, time }: Puppet, pose: Pose): void => {
  if (!look.state.glances) return

  const [x, y] = glanceAt(time, look.rig.traits.phase)

  pose.yaw += x * 0.36
  pose.pitch -= y * 0.26
}

const react = ({ options, hovered, pressed }: Puppet, pose: Pose): void => {
  if (!options.interactive) return

  if (hovered) {
    pose.grow *= 1.1
    pose.squash -= 0.03
  }

  if (pressed !== undefined) pose.squash += 0.05
}

const live = (puppet: Puppet, level: number | undefined): Pose => {
  const { look, time, since, attention } = puppet
  const { traits, figure } = look.rig
  const beat = { time, since, phase: traits.phase, level, sides: figure.sides }
  const pose = aim(look.state, traits, beat)

  glance(puppet, pose)

  if (attention) attend(pose, attention, puppet.pose)

  return pose
}

/** Works out the pose the bot is heading to. */
export const targetOf = (puppet: Puppet): Pose => {
  const { look, options, speed, acts, time, attention } = puppet
  const level = levelOf(options)
  const pose = isInvited(puppet)
    ? live(puppet, level)
    : stillPose(look, level, attention)

  react(puppet, pose)
  perform(acts, time, pose)

  pose.sway = clamp(-speed.x * 0.09 - speed.tilt * 0.03, -SWAY, SWAY)

  return pose
}
