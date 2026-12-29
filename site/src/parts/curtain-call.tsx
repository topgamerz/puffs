import type { KeyboardEvent, PointerEvent, ReactElement } from 'react'
import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { FIRST, LAST } from '../cast.ts'
import { actor, LEAP, listenForEncore, visibleButtons } from '../encore.ts'
import type { Grip } from '../flight.ts'
import { grab, pull } from '../flight.ts'
import { useSeen } from '../use-seen.ts'
import { Bot, Moving } from './bot.tsx'

interface Hand extends Grip {
  readonly players: HTMLButtonElement[]
  readonly start: number
  readonly width: number
  target: HTMLButtonElement
}

const CAST = [...FIRST, ...LAST]

const stop = (player: HTMLButtonElement): void => {
  for (const animation of player.getAnimations?.() ?? []) animation.cancel()
}

const settle = (node: HTMLButtonElement, from: DOMRect): void => {
  if (!node.animate) return

  const { x, y, width } = node.getBoundingClientRect()
  const distance = from.x - x
  if (!width || (!distance && from.y === y)) return

  node.animate(
    [
      { transform: `translate(${distance}px, ${from.y - y}px)`, zIndex: 1 },
      { transform: 'none', zIndex: 1 },
    ],
    {
      duration: Math.min(710, 340 + (52 * Math.abs(distance)) / width),
      easing: 'cubic-bezier(.26,.03,.35,1)',
    },
  )
}

export const CurtainCall = (): ReactElement => {
  const row = useRef<HTMLDivElement>(null)
  const hand = useRef<Hand>(null)
  const dragged = useRef(false)
  const pending = useRef<(() => void) | null>(null)
  const [cast, setCast] = useState(CAST)
  const [announcement, announce] = useState('')
  const moving = useContext(Moving)
  const seen = useSeen(row, true)

  useEffect(() => {
    if (!seen || !moving) return undefined
    return listenForEncore(row.current!)
  }, [seen, moving])

  useLayoutEffect(() => {
    if (!seen || !moving) return undefined

    const group = row.current!
    const players = visibleButtons(group)
    const center = (players.length - 1) / 2
    for (const [i, player] of players.entries()) {
      player.animate?.(
        [{ transform: 'translateY(115%)' }, { transform: 'none' }],
        {
          duration: 640,
          delay: Math.abs(i - center) * 62,
          easing: 'cubic-bezier(.25,1.45,.4,1)',
          fill: 'backwards',
        },
      )
    }

    return () => {
      for (const player of group.querySelectorAll('button')) stop(player)
    }
  }, [moving, seen])

  useLayoutEffect(() => {
    pending.current?.()
    pending.current = null
  })

  const swap = (from: HTMLButtonElement, to: HTMLButtonElement): void => {
    const a = from.getBoundingClientRect()
    const b = to.getBoundingClientRect()
    from.style.removeProperty('transform')
    stop(from)

    if (from === to) {
      if (moving) settle(from, a)
      return
    }

    stop(to)
    const buttons = [...row.current!.querySelectorAll('button')]
    const i = buttons.indexOf(from)
    const j = buttons.indexOf(to)
    const next = [...cast]

    next[i] = cast[j]!
    next[j] = cast[i]!
    const focused = from === document.activeElement
    pending.current = () => {
      if (focused) from.focus({ preventScroll: true })
      if (!moving) return
      settle(from, a)
      settle(to, b)
      actor(to).play(LEAP)
    }
    setCast(next)
    announce(
      `${from.getAttribute('aria-label')} moved ${i < j ? 'right' : 'left'}, swapping with ${to.getAttribute('aria-label')}.`,
    )
  }

  const start = (event: PointerEvent<HTMLButtonElement>): void => {
    if (!event.isPrimary || event.button || hand.current) return

    const node = event.currentTarget
    const players = visibleButtons(row.current!)
    node.setPointerCapture(event.pointerId)
    dragged.current = false
    hand.current = {
      ...grab(event.nativeEvent),
      players,
      start: players.indexOf(node),
      width: node.getBoundingClientRect().width,
      target: node,
    }
  }

  const drag = (event: PointerEvent<HTMLButtonElement>): void => {
    const grip = hand.current
    if (!grip || event.pointerId !== grip.id) return

    const node = event.currentTarget
    pull(grip, event.nativeEvent)
    if (!grip.dragging) return
    if (!dragged.current) {
      dragged.current = true
      stop(node)
      node.dataset.held = ''
      if (moving) {
        for (const player of grip.players)
          if (player !== node) actor(player).lookAt(node)
      }
    }

    const { start: index, players, width } = grip
    const slot = Math.max(
      0,
      Math.min(players.length - 1, index + grip.x / width),
    )
    const target = players[Math.round(slot)]!
    if (target !== grip.target) {
      delete grip.target.dataset.swap
      if (target !== node) target.dataset.swap = ''
      grip.target = target
    }
    const x = (slot - index) * width
    const y = Math.max(-width / 2, Math.min(width * 0.12, grip.y))
    node.style.transform = `translate(${x}px, ${y}px)`
  }

  const release = (event: PointerEvent<HTMLButtonElement>): void => {
    const grip = hand.current
    if (!grip || grip.id !== event.pointerId) return
    hand.current = null
    if (!grip.dragging) return

    const node = event.currentTarget
    delete node.dataset.held
    delete grip.target.dataset.swap
    for (const player of grip.players) actor(player).lookAt(null)
    swap(node, event.type === 'pointerup' ? grip.target : node)
  }

  const key = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (hand.current || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
    event.preventDefault()
    const players = visibleButtons(row.current!)
    const index = players.indexOf(event.currentTarget)
    const target = players[index + (event.key === 'ArrowLeft' ? -1 : 1)]
    if (target) swap(event.currentTarget, target)
  }

  return (
    <>
      <span className="sr-only" id="cast-help">
        {moving && 'Press to jump. '}Use the left and right arrow keys to change
        places.
      </span>
      <span className="sr-only" role="status">
        {announcement}
      </span>
      <div
        className={moving ? 'peek moving' : 'peek'}
        role="group"
        aria-label="Curtain call"
        ref={row}
      >
        {seen &&
          cast.map(({ place, looks, finish }) => {
            const [shape, color, eyes] = looks[0]!

            return (
              <button
                type="button"
                key={place}
                aria-label={`${color} ${shape}`}
                aria-describedby="cast-help"
                aria-keyshortcuts="ArrowLeft ArrowRight"
                onPointerDown={start}
                onPointerMove={drag}
                onPointerUp={release}
                onLostPointerCapture={release}
                onPointerCancel={release}
                onKeyDown={key}
                onClick={(event) => {
                  if (moving && (!event.detail || !dragged.current))
                    actor(event.currentTarget).play(LEAP)
                }}
              >
                <Bot
                  name={place}
                  shape={shape}
                  color={color}
                  eyes={eyes}
                  finish={finish}
                  size="100%"
                  follow
                />
              </button>
            )
          })}
      </div>
    </>
  )
}
