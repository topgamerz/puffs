import { render } from 'svelte/server'
import Bots from './bots.svelte'

export const { body } = render(Bots)
