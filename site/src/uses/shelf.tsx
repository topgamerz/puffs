import type { FocusEvent, KeyboardEvent, ReactElement } from 'react'
import { useId, useRef, useState } from 'react'

export interface Item {
  readonly name: string
  readonly icon?: ReactElement
  readonly content: ReactElement
}

interface ShelfProps {
  readonly items: readonly Item[]
}

/** How far a card is from the place where the shelf stops. */
const gapOf = (shelf: Element, card: Element): number => {
  const start = parseFloat(getComputedStyle(shelf).scrollPaddingLeft)
  const { left } = shelf.getBoundingClientRect()

  return card.getBoundingClientRect().left - left - start
}

const currentOf = (shelf: Element): number => {
  const { scrollLeft, scrollWidth, clientWidth } = shelf
  const gaps = Array.from(shelf.children, (card) => {
    return Math.abs(gapOf(shelf, card))
  })

  if (scrollLeft + clientWidth > scrollWidth - 2) return gaps.length - 1

  return gaps.indexOf(Math.min(...gaps))
}

export const Shelf = ({ items }: ShelfProps): ReactElement => {
  const id = useId()
  const shelf = useRef<HTMLDivElement>(null)
  const [current, setCurrent] = useState(0)

  const goTo = (index: number): void => {
    const { scrollLeft, children } = shelf.current!
    const gap = gapOf(shelf.current!, children[index]!)

    setCurrent(index)
    shelf.current!.scrollTo({ left: scrollLeft + gap })
  }

  const navigate = (event: KeyboardEvent<HTMLDivElement>): void => {
    const count = items.length
    let next: number

    if (event.key === 'ArrowRight') next = (current + 1) % count
    else if (event.key === 'ArrowLeft') next = (current + count - 1) % count
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = count - 1
    else return

    event.preventDefault()
    goTo(next)
    document.getElementById(`${id}-tab-${next}`)?.focus()
  }

  const follow = ({ target }: FocusEvent, index: number): void => {
    if (!target.matches(':focus-visible')) return

    requestAnimationFrame(() => goTo(index))
  }

  return (
    <>
      <div
        className="pills"
        role="tablist"
        aria-label="Interactive examples"
        onKeyDown={navigate}
      >
        {items.map(({ name, icon }, index) => (
          <button
            key={name}
            id={`${id}-tab-${index}`}
            type="button"
            className="pill"
            role="tab"
            aria-selected={index === current}
            aria-controls={`${id}-case-${index}`}
            tabIndex={index === current ? 0 : -1}
            onClick={() => goTo(index)}
          >
            {icon}
            {name}
          </button>
        ))}
      </div>
      <div
        className="shelf"
        ref={shelf}
        tabIndex={-1}
        onScroll={() => setCurrent(currentOf(shelf.current!))}
      >
        {items.map(({ name, content }, index) => (
          <div
            key={name}
            id={`${id}-case-${index}`}
            role="tabpanel"
            aria-labelledby={`${id}-tab-${index}`}
            inert={index !== current}
            aria-hidden={index !== current}
            onFocus={(event) => follow(event, index)}
          >
            {content}
          </div>
        ))}
      </div>
    </>
  )
}
