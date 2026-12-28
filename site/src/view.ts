import { botijoDataUri, recordBotijo } from 'botijo'
import { optionsIn } from '../../src/server/params.ts'
import { readAddress } from './address.ts'
import './viewer.css'
import { webAddress } from './embed.ts'
import { tintOf } from './paint.ts'

const portrait = document.querySelector<HTMLImageElement>('#portrait')!
const motion = document.querySelector<HTMLButtonElement>('#motion')!
const download = document.querySelector<HTMLAnchorElement>('#download')!
const title = document.querySelector<HTMLElement>('#name')!
const icon = document.querySelector<HTMLLinkElement>('[rel=icon]')!

const quiet = matchMedia('(prefers-reduced-motion: reduce)')

let playing = true

const playback = (): void => {
  const still = quiet.matches || download.href === icon.href
  const moving = playing && !still
  motion.hidden = still
  portrait.src = moving ? download.href : icon.href
  motion.textContent = moving ? 'Pause' : 'Play'
}

/** The fragment stays in the browser, so a static host can serve every preview. */
const display = (): void => {
  const address = readAddress(location.hash.slice(1))
  const options = optionsIn(new URL(webAddress(address)))
  const name = options.name || 'Nobody'
  const still = botijoDataUri(options)
  const image = options.animate
    ? `data:image/svg+xml,${encodeURIComponent(recordBotijo(options))}`
    : still

  document.documentElement.style.setProperty('--bot', tintOf(options))
  document.title = `${name} · botijo`
  title.textContent = name
  title.style.setProperty('--longest', String(name.length))
  icon.href = still
  download.href = image
  playing = true
  playback()
}

display()
window.addEventListener('hashchange', display)
motion.addEventListener('click', () => {
  playing = !playing
  playback()
})
quiet.addEventListener('change', playback)
