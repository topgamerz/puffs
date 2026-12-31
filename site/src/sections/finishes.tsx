import type { BotijoOptions, Finish } from 'botijo'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { Bot } from '../parts/bot.tsx'

type Entry = readonly [finish: Finish, does: string, look: BotijoOptions]

const FLOWER = { shape: 'flower', color: 'cherry', eyes: 'dot' } as const

const ENTRIES: readonly Entry[] = [
  ['gloss', 'Rich colour, sharp shine', FLOWER],
  ['pearl', 'Iridescent edges', FLOWER],
  ['matte', 'No reflections', { shape: 'bear', color: 'honey', eyes: 'oval' }],
  [
    'plush',
    'Soft, fluffy fur',
    { shape: 'pebble', color: 'rose', eyes: 'oval' },
  ],
  [
    'crochet',
    'Stitch after stitch',
    { shape: 'bunny', color: 'lilac', eyes: 'dot' },
  ],
  [
    'fuzz',
    'Fine, curly fluff',
    { shape: 'squircle', color: 'peach', eyes: 'pill' },
  ],
  [
    'glass',
    'You can see through it',
    { shape: 'circle', color: 'sky', eyes: 'pill' },
  ],
  [
    'flat',
    'Colour and nothing else',
    { shape: 'star', color: 'leaf', eyes: 'block' },
  ],
  ['line', 'An outline', { shape: 'cat', color: 'tangerine', eyes: 'tall' }],
]

interface FinishesProps {
  readonly name: string
}

export const Finishes = ({ name }: FinishesProps): ReactElement => {
  const [same, setSame] = useState(false)

  return (
    <section className="finishes" id="finishes">
      <div className="heading">
        <h2>Nine finishes, one light</h2>
        <div>
          <p>
            The first two botijos share a colour. <strong>Gloss</strong> gives
            it a bright shine. <strong>Pearl</strong> adds a milky centre and a
            rainbow rim.
          </p>
          <label className="switch">
            <input
              type="checkbox"
              checked={same}
              onChange={(event) => setSame(event.target.checked)}
            />
            Use my botijo for all nine
          </label>
        </div>
      </div>
      <ul className="samples">
        {ENTRIES.map(([finish, does, look]) => (
          <li key={finish}>
            <Bot
              finish={finish}
              size="100%"
              follow
              interactive
              {...(same ? { name } : look)}
            />
            <code>{finish}</code>
            <span>{does}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
