import type { ReactElement } from 'react'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '../parts/icon.tsx'
import { Theme } from '../parts/theme.tsx'

interface NavProps {
  readonly moving: boolean
  readonly onMoving: (moving: boolean) => void
}

export const Nav = ({ moving, onMoving }: NavProps): ReactElement => {
  const [open, setOpen] = useState(false)
  const menu = useRef<HTMLButtonElement>(null)
  const nav = useRef<HTMLElement>(null)
  const action = moving ? 'Pause animations' : 'Play animations'

  useEffect(() => {
    if (!open) return undefined

    const close = (event: Event): void => {
      if (!nav.current?.contains(event.target as Node)) setOpen(false)
    }

    document.addEventListener('pointerdown', close)
    document.addEventListener('focusin', close)

    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('focusin', close)
    }
  }, [open])

  return (
    <nav
      aria-label="Main"
      ref={nav}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') {
          setOpen(false)
          menu.current?.focus()
        }
      }}
    >
      <div className="identity">
        <a className="brand" href="#top" onClick={() => setOpen(false)}>
          <span className="brand-bot" aria-hidden="true" />
          botijo
        </a>
        <span className="pronunciation">
          <span className="sr-only">Pronounced </span>
          boh·<strong>TEE</strong>·hoh
        </span>
      </div>
      <button
        ref={menu}
        type="button"
        className="round-button menu-toggle"
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-controls="navigation"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon name={open ? 'close' : 'menu'} />
      </button>
      <div className="links" id="navigation" onClick={() => setOpen(false)}>
        <a href="#names">Meet the botijos</a>
        <a href="#states">States</a>
        <a href="#uses">Use cases</a>
        <a href="#make">Playground</a>
        <a href="#start">Get started</a>
      </div>
      <div className="utilities">
        <button
          type="button"
          className="round-button motion"
          onClick={() => onMoving(!moving)}
          title={action}
          aria-label={action}
        >
          <Icon name={moving ? 'pause' : 'play'} size={18} />
        </button>
        <Theme />
        <a
          className="github"
          href="https://github.com/zamarrowski/botijo"
          aria-label="GitHub"
        >
          <Icon name="github" />
          <span>GitHub</span>
          <Icon name="external" size={15} />
        </a>
      </div>
    </nav>
  )
}
