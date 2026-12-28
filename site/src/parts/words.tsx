import type { CSSProperties, ReactElement } from 'react'

interface WordsProps {
  readonly children: string
}

export const Words = ({ children }: WordsProps): ReactElement => {
  const words = children.split(' ')

  return (
    <>
      {words.map((word, index) => (
        <span
          key={words.slice(0, index + 1).join(' ')}
          className="word"
          style={{ '--turn': index } as CSSProperties}
        >
          {word}{' '}
        </span>
      ))}
    </>
  )
}
