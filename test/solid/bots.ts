import { createComponent } from '@solidjs/web'
import { Botijo } from '../../src/solid/index.ts'

/** The same page for the server and for the browser. */
export const Bots = () => [
  createComponent(Botijo, { name: 'ada', state: 'thinking', label: 'Ada' }),
  createComponent(Botijo, {
    name: 'grace',
    finish: 'glass',
    shadow: true,
    color: ['mint', 'sky'],
    size: '2em',
  }),
]
