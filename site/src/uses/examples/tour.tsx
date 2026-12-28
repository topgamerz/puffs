import { Botijo } from 'botijo/react'
import { useState } from 'react'

const STOPS = [
  ['#sales', 'Here is what you have sold today.'],
  ['#week', 'This is your week. Monday was slow.'],
  ['#order', 'New orders start here.'],
] as const

export const Tour = () => {
  const [stop, setStop] = useState(0)
  const [spot, text] = STOPS[stop]!

  return (
    <>
      <Botijo
        name="scout"
        size={200}
        state="speaking"
        lookAt={() => document.querySelector(spot)}
      />
      <p aria-live="polite">{text}</p>
      <button
        type="button"
        onClick={() =>
          setStop((stop + 1) % STOPS.length)
        }
      >
        Next
      </button>
    </>
  )
}
