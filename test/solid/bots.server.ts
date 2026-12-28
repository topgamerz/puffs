import {
  createComponent,
  generateHydrationScript,
  renderToString,
} from '@solidjs/web'
import { Bots } from './bots.ts'

export const head = generateHydrationScript()

export const body = renderToString(() => createComponent(Bots, {}))
