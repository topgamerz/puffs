import { botijoDataUri, CATALOG, mountBotijo } from 'botijo'
import { optionsIn } from '../../src/server/params.ts'
import './alone.css'
import { tintOf } from './paint.ts'

const find = (selector: string): HTMLElement => {
  return document.querySelector<HTMLElement>(selector)!
}

const options = { ...optionsIn(new URL(location.href)), lookAt: undefined }
const { name = '' } = options
const title = find('#name')
const host = find('#bot')
const bot = mountBotijo(host, {
  ...options,
  size: '100%',
  animate: true,
  follow: true,
  interactive: true,
})

const playSomething = (): void => {
  const { gesture } = CATALOG

  bot.play(gesture[Math.floor(Math.random() * gesture.length)]!)
}

document.documentElement.style.setProperty('--bot', tintOf(options))
document.title = `${name} · botijo`
title.textContent = name
title.style.setProperty('--longest', String(name.length))
find('[rel=icon]').setAttribute('href', botijoDataUri(options))
host.addEventListener('click', playSomething)
bot.play('hop')
