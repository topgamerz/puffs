import { defineState } from 'botijo'
import { Botijo } from 'botijo/react'
import { useRef } from 'react'

interface Item {
  readonly text: string
  readonly done: boolean
}

const AWAKE = defineState({
  enter: 'hop',
  glances: true,
  motion: (pose, { since }) => {
    if (since < 1.6) pose.grow = 1.35
  },
})

export const moodOf = (items: readonly Item[]) => {
  if (!items.length) return 'sleeping'

  return items.every(({ done }) => done)
    ? 'success'
    : AWAKE
}

interface ListProps {
  readonly items: readonly Item[]
}

export const List = ({ items }: ListProps) => {
  const list = useRef<HTMLUListElement>(null)

  return (
    <>
      <Botijo
        name="sloth"
        size={280}
        state={moodOf(items)}
        lookAt={() =>
          list.current?.firstElementChild
        }
      />
      <ul ref={list}>
        {items.map(({ text }) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
    </>
  )
}
