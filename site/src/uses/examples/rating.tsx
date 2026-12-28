import { Botijo } from 'botijo/react'
import { useState } from 'react'

export const MOODS = [
  ['Awful', 'angry'],
  ['Bad', 'sad'],
  ['Fine', 'idle'],
  ['Good', 'happy'],
  ['Wonderful', 'love'],
] as const

export const Rating = () => {
  const [value, setValue] = useState(2)
  const [word, mood] = MOODS[value]!

  return (
    <>
      <Botijo name="fig" size={280} state={mood} />
      <p aria-hidden="true">{word}</p>
      <input
        type="range"
        aria-label="How was it?"
        aria-valuetext={word}
        min={0}
        max={4}
        value={value}
        onChange={(event) => {
          setValue(event.target.valueAsNumber)
        }}
      />
    </>
  )
}
