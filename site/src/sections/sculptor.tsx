import { defineShape } from 'botijo'
import type { ReactElement } from 'react'
import { useDeferredValue, useMemo, useState } from 'react'
import { Bot } from '../parts/bot.tsx'
import { Code } from '../parts/code.tsx'
import type { Ball } from '../parts/modeler.tsx'
import { Modeler } from '../parts/modeler.tsx'
import { Save } from '../parts/save.tsx'
import type { Measurements } from '../parts/shape-input.tsx'
import { KITE, PETALS, ShapeInput } from '../parts/shape-input.tsx'
import { Tabs } from '../parts/tabs.tsx'
import { shapeSnippet } from '../snippets.ts'

const MOST_BALLS = 8

const MODELS: Readonly<Record<string, readonly Ball[]>> = {
  mouse: [
    [0, 8, 28],
    [-26, -20, 17],
    [26, -20, 17],
  ],
  mushroom: [
    [-18, -12, 22],
    [18, -12, 22],
    [0, -18, 26],
    [0, 24, 17],
  ],
  paw: [
    [0, 12, 26],
    [-32, -8, 11],
    [-13, -26, 12],
    [13, -26, 12],
    [32, -8, 11],
  ],
  blob: [
    [-14, 6, 27],
    [18, 14, 20],
    [10, -18, 19],
  ],
}

export const Sculptor = (): ReactElement => {
  const [balls, setBalls] = useState(MODELS.mouse!)
  const [softness, setSoftness] = useState(4)
  const [mode, setMode] = useState(0)
  const [contour, setContour] = useState<Measurements>(KITE)
  const [radii, setRadii] = useState<Measurements>(PETALS)
  const sculpted = useMemo(
    () => ({ softness, parts: balls }),
    [softness, balls],
  )
  const tabs = [
    {
      name: 'Balls',
      shape: sculpted,
      content: (
        <div className="worktop">
          <Modeler balls={balls} onBalls={setBalls} />
          <div className="tools">
            <div className="pills" role="group" aria-label="Models">
              {Object.entries(MODELS).map(([model, parts]) => (
                <button
                  key={model}
                  type="button"
                  className="pill"
                  aria-pressed={parts === balls}
                  onClick={() => setBalls(parts)}
                >
                  {model}
                </button>
              ))}
            </div>
            <div className="pills">
              <button
                type="button"
                className="pill"
                disabled={balls.length >= MOST_BALLS}
                onClick={() => setBalls([...balls, [0, 0, 14]])}
              >
                Add a ball
              </button>
              <button
                type="button"
                className="pill"
                disabled={balls.length === 1}
                onClick={() => setBalls(balls.slice(0, -1))}
              >
                Remove the last one
              </button>
            </div>
            <label className="slider">
              Softness
              <input
                type="range"
                min={1}
                max={12}
                step={0.5}
                value={softness}
                onChange={(event) => setSoftness(event.target.valueAsNumber)}
              />
              <output>{softness}</output>
            </label>
          </div>
        </div>
      ),
    },
    {
      name: 'Contour',
      shape: contour,
      content: (
        <ShapeInput key="contour" value={contour} onChange={setContour} />
      ),
    },
    {
      name: 'Radii',
      shape: radii,
      content: <ShapeInput key="radii" value={radii} onChange={setRadii} />,
    },
  ]
  const custom = tabs[mode]!.shape
  const shape = useMemo(() => defineShape(custom), [custom])
  const snippet = useDeferredValue(shapeSnippet(custom))
  const options = { shape, color: 'tangerine', eyes: 'dot' } as const

  return (
    <section className="sculptor" id="sculpt">
      <div className="heading">
        <h2>Or sculpt it from scratch</h2>
        <p>
          Drag the circles or resize them by their handles. For a logo, paste
          its contour or radii. The eyes find the roomiest spot.
        </p>
      </div>
      <div className="studio">
        <Tabs label="Build the shape" tabs={tabs} selection={[mode, setMode]} />
        <div className="sculpture">
          <div className="clay">
            <Bot {...options} size="100%" follow interactive />
            <div className="exports">
              <Save options={options} />
              <Save options={options} json />
            </div>
          </div>
          <Code label="Code for this shape">{snippet}</Code>
        </div>
      </div>
    </section>
  )
}
