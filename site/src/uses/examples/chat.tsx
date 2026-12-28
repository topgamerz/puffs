import { Botijo } from 'botijo/react'
import type { RefObject } from 'react'

export const MOODS = {
  ready: 'idle',
  typing: 'listening',
  submitted: 'thinking',
  streaming: 'speaking',
  approval: 'waiting',
  reviewing: 'reading',
  done: 'success',
  error: 'error',
  away: 'sleeping',
  pleased: 'happy',
  unsure: 'confused',
} as const

export type Status = keyof typeof MOODS

interface AgentProps {
  readonly name: string
  readonly status: Status
  readonly input?: RefObject<HTMLInputElement | null>
  readonly animate?: boolean
}

export const Agent = ({
  name,
  status,
  input,
  animate = true,
}: AgentProps) => {
  return (
    <Botijo
      name={name}
      state={MOODS[status]}
      lookAt={() =>
        status === 'typing' ? input?.current : null
      }
      size={76}
      animate={animate}
      interactive
      follow
    />
  )
}
