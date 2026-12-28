import { traitsOf } from 'botijo'
import type { ReactElement } from 'react'
import { useEffect, useId, useRef } from 'react'
import { Bot } from '../parts/bot.tsx'
import { Code } from '../parts/code.tsx'
import { Icon } from '../parts/icon.tsx'
import { Save } from '../parts/save.tsx'
import { reactElement } from '../snippets.ts'

const CREW =
  'ada grace alan margaret dennis barbara ken radia tim hedy edsger joan vint katherine linus karen donald sophie john evelyn bjarne frances guido adele james lynn larry shafi leslie anita niklaus mary yukihiro kathleen tony susan steve ellen brian elizabeth andrew jean rob marissa dorothy marvin gladys claude'.split(
    ' ',
  )

const describe = (name: string): string => {
  const { shape, color, eyes } = traitsOf(name)
  const article = /^[aeiou]/.test(color) ? 'an' : 'a'

  return `is ${article} ${color} ${shape} with ${eyes} eyes`
}

interface NamesProps {
  readonly name: string
  readonly onName: (name: string) => void
}

const Crew = ({ name, onName }: NamesProps): ReactElement => {
  const list = useRef<HTMLUListElement>(null)
  const group = useId()

  useEffect(() => {
    const row = list.current!
    const selected = row.children[CREW.indexOf(name)]

    if (!selected) return

    const { left, right, width } = row.getBoundingClientRect()
    const item = selected.getBoundingClientRect()

    if (item.left < left - 1 || item.right > right + 1) {
      row.scrollBy({ left: item.left - left + (item.width - width) / 2 })
    }
  }, [name])

  const slide = (direction: number): void => {
    const row = list.current!
    const end = row.scrollWidth - row.clientWidth
    const next = row.scrollLeft + direction * row.clientWidth

    if (direction < 0 && row.scrollLeft < 1) row.scrollTo({ left: end })
    else if (direction > 0 && row.scrollLeft >= end - 1)
      row.scrollTo({ left: 0 })
    else row.scrollTo({ left: next })
  }

  return (
    <div className="picker">
      <button
        type="button"
        className="round-button"
        aria-label="Previous names"
        onClick={() => slide(-1)}
      >
        <Icon name="arrow" />
      </button>
      <ul className="crew" ref={list} aria-label="Try a name" tabIndex={-1}>
        {CREW.map((member) => (
          <li key={member}>
            <label>
              <input
                type="radio"
                name={group}
                value={member}
                checked={name === member}
                onChange={() => onName(member)}
              />
              <Bot name={member} size="100%" animate="hover" interactive />
              {member}
            </label>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="round-button"
        aria-label="Next names"
        onClick={() => slide(1)}
      >
        <Icon name="arrow" />
      </button>
    </div>
  )
}

export const Names = ({ name, onName }: NamesProps): ReactElement => {
  const shuffle = (): void => {
    const others = CREW.filter((member) => member !== name)

    onName(others[Math.floor(Math.random() * others.length)]!)
  }

  return (
    <section className="names" id="names">
      <div className="split">
        <div className="stage">
          <Bot name={name} size="100%" shadow follow interactive />
          <Save options={{ name }} />
        </div>
        <div className="naming">
          <h2>Every name has one</h2>
          <p>
            Type your name or pick one below. The same name always gives you the
            same botijo, on any device.
          </p>
          <div className="name">
            <label htmlFor="bot-name">Your name</label>
            <div>
              <input
                id="bot-name"
                value={name}
                onChange={(event) => onName(event.target.value)}
                onFocus={(event) => event.target.select()}
                placeholder="Type a name"
                maxLength={24}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
              />
              <button
                type="button"
                className="round-button"
                onClick={shuffle}
                aria-label="Try a random name"
                title="Try a random name"
              >
                <Icon name="shuffle" size={22} />
              </button>
            </div>
          </div>
          <p className="traits" aria-live="polite">
            <strong>{name || 'Nobody'}</strong> {describe(name)}
          </p>
          <Code label="Code for this botijo">{reactElement({ name })}</Code>
        </div>
      </div>
      <Crew name={name} onName={onName} />
    </section>
  )
}
