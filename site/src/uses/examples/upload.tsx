import { defineState } from 'botijo'
import { Botijo } from 'botijo/react'

export const rolling = (turns: number) => {
  return defineState({
    from: 'working',
    motion: (pose, { level = 0 }) => {
      pose.roll = level * turns * 2 * Math.PI
      pose.yaw = 0.35
    },
  })
}

export const MOODS = {
  ready: 'idle',
  sending: rolling(3),
  cut: 'offline',
  sent: 'success',
} as const

interface CarrierProps {
  readonly status: keyof typeof MOODS
  readonly progress: number
}

export const Carrier = ({
  status,
  progress,
}: CarrierProps) => {
  const left = `calc((100% - 160px) * ${progress})`

  return (
    <div style={{ marginLeft: left }}>
      <Botijo
        name="chloe"
        size={160}
        state={MOODS[status]}
        level={progress}
      />
    </div>
  )
}
