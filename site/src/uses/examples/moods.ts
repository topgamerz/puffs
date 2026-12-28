import { defineState } from 'botijo'

export const AWAY = defineState({
  blinks: false,
  follows: false,
  pose: { arc: -1, yaw: 0.5, pitch: 0.22, tilt: 5 },
})

export const PEEKING = defineState({
  blinks: false,
  follows: false,
  pose: { wink: 1, tilt: 7, grow: 1.15 },
})

export const NO = defineState({
  from: 'sad',
  follows: false,
  motion: (pose, { since }) => {
    const force = Math.max(0, 1 - since / 1.6)

    pose.yaw = Math.sin(since * 12) * force * 1.6
  },
})
