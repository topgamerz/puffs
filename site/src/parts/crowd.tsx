import type { ReactElement } from 'react'
import { memo } from 'react'
import { CROWD } from '../crowd.ts'
import { Bot } from './bot.tsx'

export const Crowd = memo((): ReactElement => {
  return (
    <div className="crowd" aria-hidden="true">
      {CROWD.map((row) => (
        <div key={row[0]!.join()} className="tier">
          {row.map(([shape, color, eyes, state]) => (
            <Bot
              key={shape + color}
              className={state}
              name={shape + color}
              shape={shape}
              color={color}
              eyes={eyes}
              state={state}
              size="100%"
              interactive
            />
          ))}
        </div>
      ))}
    </div>
  )
})
