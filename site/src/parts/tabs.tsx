import type { KeyboardEvent, ReactElement, ReactNode } from 'react'
import { useDeferredValue, useId, useState } from 'react'
import { Framework } from './framework.tsx'

export type Selection = readonly [
  index: number,
  select: (index: number) => void,
]

export interface Tab {
  readonly name: string
  readonly content: ReactNode
}

interface TabsProps {
  readonly label: string
  readonly tabs: readonly Tab[]
  readonly selection?: Selection
}

const STEPS: Readonly<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
}

export const Tabs = ({ label, tabs, selection }: TabsProps): ReactElement => {
  const id = useId()
  const local = useState(0)
  const [active, setActive] = selection ?? local
  // A panel full of bots takes a while. The tab answers before it is there.
  const shown = useDeferredValue(active)

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    const step = STEPS[event.key]
    let next = active

    if (step) next = (active + step + tabs.length) % tabs.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = tabs.length - 1
    else return

    event.preventDefault()
    setActive(next)
    document.getElementById(`${id}-${next}`)?.focus()
  }

  return (
    <div className="tabs">
      <div
        role="tablist"
        aria-label={label}
        className="pills"
        onKeyDown={handleKeyDown}
      >
        {tabs.map(({ name }, index) => (
          <button
            key={name}
            id={`${id}-${index}`}
            type="button"
            role="tab"
            className="pill"
            aria-selected={index === active}
            aria-controls={`${id}-panel`}
            tabIndex={index === active ? 0 : -1}
            onClick={() => setActive(index)}
          >
            <Framework name={name} />
            {name}
          </button>
        ))}
      </div>
      <div
        id={`${id}-panel`}
        role="tabpanel"
        aria-labelledby={`${id}-${active}`}
      >
        {tabs[shown]!.content}
      </div>
    </div>
  )
}
