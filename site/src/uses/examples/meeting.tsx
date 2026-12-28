import { Botijo } from 'botijo/react'
import { useRef, useState } from 'react'

interface MeetingProps {
  readonly people: readonly string[]
}

export const Meeting = ({
  people,
}: MeetingProps) => {
  const table = useRef<HTMLDivElement>(null)
  const [speaker, setSpeaker] = useState(0)

  return (
    <div ref={table}>
      {people.map((name, index) => {
        const talking = index === speaker
        const watched = () =>
          table.current?.children[speaker]

        return (
          <button
            key={name}
            type="button"
            aria-pressed={talking}
            onClick={() => setSpeaker(index)}
          >
            <Botijo
              name={name}
              size={120}
              state={talking ? 'speaking' : 'idle'}
              lookAt={talking ? null : watched}
            />
            {name}
          </button>
        )
      })}
    </div>
  )
}
