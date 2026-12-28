import type { FormEvent, ReactElement } from 'react'
import { useContext, useEffect, useRef, useState } from 'react'
import { Bot, Moving } from '../parts/bot.tsx'
import { Blank } from './blank.tsx'
import { Case } from './case.tsx'
import { DemoIcon } from './demo-icon.tsx'
import { moodOf } from './examples/empty-list.tsx'

interface Chore {
  readonly id: number
  readonly text: string
  readonly done: boolean
}

const IDEAS = ['Water the plants', 'Call grandma', 'Buy bread', 'Fix the tap']
const GLANCE = 1600
const PARTY = 2800

export const Chores = (): ReactElement => {
  const list = useRef<HTMLUListElement>(null)
  const add = useRef<HTMLButtonElement>(null)
  const moving = useContext(Moving)
  const [count, setCount] = useState(0)
  const [text, setText] = useState(IDEAS[0]!)
  const [chores, setChores] = useState<readonly Chore[]>([])
  const [fresh, setFresh] = useState<number>()
  const left = chores.filter(({ done }) => !done).length
  const finished = chores.length > 0 && !left

  useEffect(() => {
    if (fresh === undefined) return undefined

    const timer = setTimeout(() => setFresh(undefined), GLANCE)

    return () => clearTimeout(timer)
  }, [fresh])

  useEffect(() => {
    if (!finished) return undefined

    const timer = setTimeout(() => {
      if (list.current!.contains(document.activeElement)) {
        add.current!.focus({ preventScroll: true })
      }

      setChores([])
    }, PARTY)

    return () => clearTimeout(timer)
  }, [finished])

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault()

    if (!text.trim()) return

    setChores([{ id: count, text, done: false }, ...chores])
    setFresh(count)
    list.current!.scrollTop = 0
    setText(IDEAS[(count + 1) % IDEAS.length]!)
    setCount(count + 1)
  }

  const toggle = (id: number): void => {
    setChores(
      chores.map((chore) => {
        return chore.id === id ? { ...chore, done: !chore.done } : chore
      }),
    )
  }

  const look = (): Element | null => {
    return fresh === undefined ? null : list.current!.querySelector('span')
  }

  return (
    <Case
      name="chores"
      title="My tasks"
      text="Add a task to wake it. Finish the list to celebrate."
      files={['empty-list.tsx']}
    >
      <p className="remaining" role="status">
        {left > 0 && `${left} to do.`}
        {finished && 'All done.'}
      </p>
      <div className="bed">
        <Bot
          name="sloth"
          state={moodOf(chores)}
          lookAt={look}
          size="100%"
          follow
          interactive
        />
        {chores.length === 0 && <p>Nothing to do. Time for a nap.</p>}
      </div>
      <ul ref={list} data-leaving={(finished && moving) || undefined}>
        {chores.map(({ id, text: chore, done }) => (
          <li key={id}>
            <label>
              <input
                type="checkbox"
                checked={done}
                onChange={() => toggle(id)}
              />
              <span>{chore}</span>
            </label>
          </li>
        ))}
      </ul>
      <form onSubmit={handleSubmit}>
        <Blank
          label="Something to do"
          maxLength={40}
          value={text}
          onChange={(event) => setText(event.target.value)}
        >
          <button ref={add} type="submit" className="pill">
            <DemoIcon name="plus" size={18} />
            Add
          </button>
        </Blank>
      </form>
    </Case>
  )
}
