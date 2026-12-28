import type { BotijoElement, GestureSpec } from 'botijo'

const READY: GestureSpec = {
  seconds: 0.22,
  track: { squash: [0, 0.16, 0], open: [1, 0.3, 1] },
}

export const LEAP: GestureSpec = {
  seconds: 0.74,
  kick: { y: -224, squash: -3 },
  track: { arc: [0, 1, 1, 0], tilt: [0, -9, 0] },
}

const TUMBLE: GestureSpec = {
  seconds: 0.82,
  kick: { y: -264, squash: -3.2 },
  flips: 1,
  gleams: true,
  track: { arc: [0, 1, 1, 0] },
}

export const actor = (node: HTMLElement): BotijoElement => {
  return node.querySelector<BotijoElement>('svg')!
}

export const visibleButtons = (row: HTMLElement): HTMLButtonElement[] => {
  return [...row.querySelectorAll('button')].filter((node) => node.offsetWidth)
}

export const listenForEncore = (row: HTMLElement): (() => void) => {
  let turn = 0
  let readyAt = 0
  let touch: Touch | undefined
  const timers: number[] = []

  const wave = (): void => {
    if (
      performance.now() < readyAt ||
      window.scrollY + window.innerHeight <
        document.documentElement.scrollHeight - 2 ||
      row.querySelector('[data-held]')
    )
      return

    const players = visibleButtons(row)
    const last = players.length - 1
    const pattern = turn++ % 3
    const fromCenter = pattern === 2
    const delay = fromCenter ? 140 : 86

    timers.length = 0
    readyAt = performance.now() + 1150 + (fromCenter ? last / 2 : last) * delay
    for (const [i, player] of players.entries()) {
      const step = fromCenter
        ? Math.abs(i - last / 2)
        : pattern === 0
          ? i
          : last - i
      const play = (gesture: GestureSpec): void => {
        if (!row.querySelector('[data-held]') && player.offsetWidth)
          actor(player).play(gesture)
      }
      timers.push(
        window.setTimeout(() => play(READY), step * delay),
        window.setTimeout(
          () => play(fromCenter || i === last / 2 ? TUMBLE : LEAP),
          step * delay + 115,
        ),
      )
    }
  }

  const wheel = (event: WheelEvent): void => {
    if (!event.ctrlKey && event.deltaY > Math.abs(event.deltaX)) wave()
  }

  const start = (event: TouchEvent): void => {
    touch = event.touches.length === 1 ? event.touches[0] : undefined
  }

  const move = (event: TouchEvent): void => {
    if (!touch || event.touches.length !== 1) return
    const finger = event.touches[0]!
    const distance = touch.clientY - finger.clientY
    if (distance > 22 && distance > Math.abs(touch.clientX - finger.clientX))
      wave()
  }

  const key = (event: KeyboardEvent): void => {
    if (
      event.defaultPrevented ||
      event.shiftKey ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey
    )
      return
    if (
      event.target instanceof HTMLElement &&
      event.target.closest('input, textarea, select, [contenteditable]')
    )
      return
    if (event.key === ' ' && event.target !== document.body) return
    if (['ArrowDown', 'PageDown', 'End', ' '].includes(event.key)) wave()
  }

  const controller = new AbortController()
  const options = { passive: true, signal: controller.signal }

  window.addEventListener('wheel', wheel, options)
  window.addEventListener('touchstart', start, options)
  window.addEventListener('touchmove', move, options)
  window.addEventListener('keydown', key, options)

  return () => {
    controller.abort()
    for (const timer of timers) clearTimeout(timer)
  }
}
