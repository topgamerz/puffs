import type { HTMLAttributes, ReactElement, ReactNode } from 'react'
import { useId, useState } from 'react'
import { Code } from '../parts/code.tsx'
import { Icon } from '../parts/icon.tsx'
import { Tabs } from '../parts/tabs.tsx'
import { DemoIcon } from './demo-icon.tsx'

const SOURCES = import.meta.glob<string>('./examples/*', {
  query: '?raw',
  import: 'default',
  eager: true,
})

interface CaseProps {
  readonly name: string
  readonly title: string
  readonly emblem?: ReactElement
  readonly text: string
  readonly dropTarget?: Pick<
    HTMLAttributes<HTMLDivElement>,
    'onDragOver' | 'onDragLeave' | 'onDrop'
  >
  /** Files of the `examples` folder with the code that matters. */
  readonly files: readonly string[]
  readonly children: ReactNode
}

export const Case = ({
  name,
  title,
  emblem,
  text,
  dropTarget,
  files,
  children,
}: CaseProps): ReactElement => {
  const id = useId()
  const [open, setOpen] = useState(false)
  const hint =
    files.length > 1
      ? 'Copy each file to use this example in your React app.'
      : 'Copy this example into your React app.'
  const tabs = files.map((file) => {
    const source = SOURCES[`./examples/${file}`]!.trim()

    return { name: file, content: <Code label={file}>{source}</Code> }
  })

  return (
    <article
      className={`case ${name}`}
      aria-label={title}
      aria-describedby={id}
    >
      <div className="live" inert={open} {...dropTarget}>
        <h3>
          {emblem}
          {title}
        </h3>
        {children}
      </div>
      <p className="case-tip" id={id}>
        {open ? hint : text}
      </p>
      <details onToggle={(event) => setOpen(event.currentTarget.open)}>
        <summary>
          {open ? <Icon name="play" size={16} /> : <DemoIcon name="code" />}
          {open ? 'Demo' : 'Code'}
          <span className="sr-only"> for {title}</span>
        </summary>
        {open && (
          <div className="files">
            {tabs.length > 1 ? (
              <Tabs label={`Files for ${title}`} tabs={tabs} />
            ) : (
              <>
                <span className="filename">{tabs[0]!.name}</span>
                {tabs[0]!.content}
              </>
            )}
          </div>
        )}
      </details>
    </article>
  )
}
