import type { CSSProperties, ReactElement, RefObject } from 'react'
import { paintOf } from '../paint.ts'
import { Bot } from '../parts/bot.tsx'
import { DemoIcon } from './demo-icon.tsx'
import type { Person } from './people.ts'
import { useLate } from './use-late.ts'

interface SeatProps {
  readonly person: Person
  readonly table: RefObject<HTMLUListElement | null>
  /** Position of whoever has the floor. */
  readonly speaker: number
  readonly chosen: boolean
  readonly talking: boolean
  readonly onChoose: () => void
}

export const Seat = ({
  person,
  table,
  speaker,
  chosen,
  talking,
  onChoose,
}: SeatProps): ReactElement => {
  const { name, delay, listening } = person
  const watched = useLate(speaker, delay)

  return (
    <li>
      <button
        type="button"
        aria-pressed={chosen}
        style={{ '--bot': paintOf(name) } as CSSProperties}
        onClick={onChoose}
      >
        <Bot
          name={name}
          state={chosen && talking ? 'speaking' : listening}
          lookAt={() => (chosen ? null : table.current?.children[watched])}
          size="100%"
        />
        <span>
          {name}
          <DemoIcon name={chosen ? 'sound' : 'mute'} size={15} />
        </span>
      </button>
    </li>
  )
}
