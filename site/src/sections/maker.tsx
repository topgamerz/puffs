import type { BotijoElement } from 'botijo/react'
import type { ReactElement } from 'react'
import { useRef, useState } from 'react'
import { Appearance } from '../parts/appearance.tsx'
import { Bot } from '../parts/bot.tsx'
import { Icon } from '../parts/icon.tsx'
import { Motion } from '../parts/motion.tsx'
import { Save } from '../parts/save.tsx'
import { Snippets } from '../parts/snippets.tsx'
import type { Selection } from '../parts/tabs.tsx'
import { Tabs } from '../parts/tabs.tsx'
import type { Recipe } from '../recipe.ts'
import { FIRST, optionsOf, recipeFor, surprise } from '../recipe.ts'

interface MakerProps {
  readonly name: string
  readonly framework: Selection
}

export const Maker = ({ name, framework }: MakerProps): ReactElement => {
  const element = useRef<BotijoElement>(null)
  const editor = useRef<HTMLDivElement>(null)
  const [tab, setTab] = useState(0)
  const [recipe, setRecipe] = useState(FIRST)
  const options = optionsOf(recipe)

  const change = (part: Partial<Recipe>): void => {
    setRecipe({ ...recipe, ...part })
  }

  const changeDesign = (next: Recipe): void => {
    const { shape, color, shade, eyes, finish } = next
    change({ name: next.name, shape, color, shade, eyes, finish })
  }

  const show = (index: number): void => {
    setTab(index)
    if (window.matchMedia('(max-width: 860px)').matches) {
      editor.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
  }

  const handleSurprise = (): void => {
    changeDesign(surprise())
    element.current?.play('flip')
  }

  const tabs = [
    {
      name: 'Design',
      content: <Appearance recipe={recipe} onChange={change} />,
    },
    {
      name: 'Motion',
      content: (
        <Motion
          recipe={recipe}
          onChange={change}
          onPlay={(gesture) => element.current?.play(gesture)}
        />
      ),
    },
    {
      name: 'Code',
      content: <Snippets options={options} framework={framework} />,
    },
  ]

  return (
    <section className="maker" id="make">
      <div className="heading">
        <h2>Make one yourself</h2>
        <p>
          Pick a shape and a pair of eyes. Choose a state and a badge in Motion,
          then copy the code or save the pose as SVG or JSON.
        </p>
      </div>
      <div className="bench">
        <div className="result">
          <Bot ref={element} size="100%" {...options} />
          <div className="actions">
            <button type="button" className="surprise" onClick={handleSurprise}>
              <Icon name="shuffle" size={18} />
              Surprise me
            </button>
            <Save options={options} />
            <button
              type="button"
              className="round-button"
              onClick={() => setRecipe(FIRST)}
              title="Reset"
              aria-label="Reset"
            >
              <Icon name="reset" />
            </button>
          </div>
        </div>
        <div ref={editor} className="editor">
          <button
            type="button"
            className="use-bot"
            title={`Use ${name || 'my botijo'}`}
            onClick={() => changeDesign(recipeFor(name))}
          >
            <Bot name={name} size={34} animate={false} />
            <span>Use {name || 'my botijo'}</span>
          </button>
          <Tabs label="Playground" tabs={tabs} selection={[tab, show]} />
        </div>
      </div>
    </section>
  )
}
