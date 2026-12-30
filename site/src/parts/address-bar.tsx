import { CATALOG } from 'botijo'
import type { CSSProperties, KeyboardEvent, ReactElement } from 'react'
import { useRef, useState } from 'react'
import type { Address } from '../address.ts'
import {
  dropParam,
  readAddress,
  setParam,
  spellAddress,
  writeAddress,
} from '../address.ts'
import { Word } from './word.tsx'

const LISTS: Readonly<Record<string, readonly string[]>> = {
  state: CATALOG.state,
  color: CATALOG.color,
  shape: CATALOG.shape,
  eyes: CATALOG.eyes,
  finish: CATALOG.finish,
  badge: CATALOG.badge,
  badgeCorner: CATALOG.badgeCorner,
  badgeColor: CATALOG.color,
}

/** What an address can say, and how it starts. */
const PARAMS = [
  ['state', 'happy'],
  ['color', 'honey'],
  ['animate', ''],
  ['shape', 'cat'],
  ['eyes', 'big'],
  ['finish', 'pearl'],
  ['shadow', ''],
  ['badge', 'dot'],
  ['badgeCorner', 'bottom-right'],
  ['badgeColor', 'cherry'],
] as const

/** Longer lines scroll, instead of making all the others small. */
const LONGEST = 20

/** The letters are as big as the lines, one for each param, let them be. */
const roomFor = (address: Address): CSSProperties => {
  const lines = spellAddress(address).split(/(?=[?&])/)
  const longest = Math.max(...lines.map(({ length }) => length))

  return {
    '--lines': lines.length,
    '--longest': Math.min(longest, LONGEST),
  } as CSSProperties
}

interface AddressBarProps {
  readonly address: Address
  readonly onChange: (address: Address) => void
}

const Words = ({ address, onChange }: AddressBarProps): ReactElement => {
  const { name, params } = address

  return (
    <div className="address" role="group" aria-label="Address of the botijo">
      <span className="chunk">
        /botijo/
        <Word
          label="name"
          value={name}
          onChange={(next) => onChange({ name: next, params })}
        />
      </span>
      {params.map(([key, value], index) => (
        <span className="chunk" key={key}>
          {index ? '&' : '?'}
          {value ? `${key}=` : <b>{key}</b>}
          {value && (
            <Word
              label={key}
              value={value}
              options={LISTS[key]}
              onChange={(next) => onChange(setParam(address, key, next))}
            />
          )}
        </span>
      ))}
    </div>
  )
}

interface TypingProps extends AddressBarProps {
  readonly onDone: () => void
}

const Typing = ({ address, onChange, onDone }: TypingProps): ReactElement => {
  const [typed, setTyped] = useState(() => spellAddress(address))
  const isSame = writeAddress(readAddress(typed)) === writeAddress(address)
  const text = isSame ? typed : spellAddress(address)

  const handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Enter' && event.key !== 'Escape') return

    event.preventDefault()
    onDone()
  }

  return (
    <div className="address typing">
      <span aria-hidden="true">{text}</span>
      <textarea
        autoFocus
        aria-label="Address of the botijo"
        value={text}
        rows={1}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        onKeyDown={handleKeyDown}
        onFocus={({ target }) => {
          target.setSelectionRange(text.length, text.length)
        }}
        onChange={({ target }) => {
          const line = target.value.replaceAll(/\s*\n\s*/g, '')

          setTyped(line)
          onChange(readAddress(line))
        }}
      />
    </div>
  )
}

/** The address of a botijo, to change word by word or to type it whole. */
export const AddressBar = ({
  address,
  onChange,
}: AddressBarProps): ReactElement => {
  const [typing, setTyping] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)

  const finish = (): void => {
    setTyping(false)
    toggle.current!.focus()
  }

  return (
    <div className="address-bar" style={roomFor(address)}>
      {typing ? (
        <Typing address={address} onChange={onChange} onDone={finish} />
      ) : (
        <Words address={address} onChange={onChange} />
      )}
      <div className="extras">
        {PARAMS.map(([key, value]) => {
          const isThere = address.params.some(([other]) => other === key)

          return (
            <button
              key={key}
              type="button"
              className="pill"
              aria-pressed={isThere}
              onClick={() => {
                onChange(
                  isThere
                    ? dropParam(address, key)
                    : setParam(address, key, value),
                )
              }}
            >
              {key}
            </button>
          )
        })}
        <button
          type="button"
          className="as-text"
          ref={toggle}
          onClick={() => setTyping(!typing)}
        >
          {typing ? 'Done' : 'Edit as text'}
        </button>
      </div>
    </div>
  )
}
