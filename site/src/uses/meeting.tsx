import type { ReactElement } from 'react'
import { useContext, useEffect, useRef, useState } from 'react'
import { Moving } from '../parts/bot.tsx'
import { Words } from '../parts/words.tsx'
import { useSeen } from '../use-seen.ts'
import { Case } from './case.tsx'
import { beatOf, PEOPLE, turnAt } from './people.ts'
import { Seat } from './seat.tsx'

export const Meeting = (): ReactElement => {
  const table = useRef<HTMLUListElement>(null)
  const seen = useSeen(table)
  const moving = useContext(Moving)
  const [beat, setBeat] = useState(0)
  const { speaker, talking, seconds } = turnAt(beat)
  const { name, line } = PEOPLE[speaker]!

  useEffect(() => {
    if (!seen || !moving) return undefined

    const timer = setTimeout(() => setBeat(beat + 1), seconds * 1000)

    return () => clearTimeout(timer)
  }, [beat, moving, seconds, seen])

  return (
    <Case
      name="meeting"
      title="Team standup"
      text="Pick a speaker and watch everyone turn to listen."
      files={['meeting.tsx']}
    >
      <p className="attending">{PEOPLE.length} in call</p>
      <ul className="seats" ref={table} aria-label="Choose a speaker">
        {PEOPLE.map((person, index) => (
          <Seat
            key={person.name}
            person={person}
            table={table}
            speaker={speaker}
            chosen={index === speaker}
            talking={talking}
            onChoose={() => setBeat(beatOf(index))}
          />
        ))}
      </ul>
      <p className="caption" key={line}>
        <strong>{name}</strong>
        {moving ? <Words>{line}</Words> : line}
      </p>
    </Case>
  )
}
