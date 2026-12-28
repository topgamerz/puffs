import type { Contact } from './uses/agents.ts'
import { CONTACTS } from './uses/agents.ts'
import type { Status } from './uses/examples/chat.tsx'

interface Reply {
  readonly text: string
  readonly status: Status
  readonly prompts: readonly [string, string]
}

interface Exchange {
  readonly id: number
  readonly you: string
  readonly reply: Reply
}

export interface Chat {
  readonly history: readonly Exchange[]
  readonly draft: string
  readonly phase: 'ready' | 'submitted' | 'streaming'
  readonly unread: boolean
}

interface Inbox {
  readonly selected: number
  readonly chats: readonly Chat[]
}

export type Action =
  | { readonly type: 'select'; readonly index: number }
  | { readonly type: 'advance'; readonly index: number }
  | { readonly type: 'reset' }
  | { readonly type: 'write'; readonly text: string }
  | { readonly type: 'send'; readonly text: string; readonly moving: boolean }

export const LABELS: Readonly<Record<Status, string>> = {
  ready: 'Online',
  typing: 'Listening',
  submitted: 'Thinking…',
  streaming: 'Replying…',
  approval: 'Waiting for you',
  reviewing: 'Reading',
  done: 'All done',
  error: 'Connection lost',
  away: 'On a break',
  pleased: 'Happy to help',
  unsure: 'Needs a hint',
}

const THANKS = 'Thanks!'
const AGAIN = 'Show options'

const offerOf = ({ offer, status, yes, no }: Contact): Reply => {
  return { text: offer, status, prompts: [yes[0], no[0]] }
}

const start = (agent: Contact): Chat => {
  return {
    history: [{ id: 0, you: agent.request, reply: offerOf(agent) }],
    draft: '',
    phase: 'ready',
    unread: false,
  }
}

export const INBOX: Inbox = { selected: 0, chats: CONTACTS.map(start) }

export const statusOf = ({ history, phase, draft }: Chat): Status => {
  if (phase !== 'ready') return phase
  if (draft.trim()) return 'typing'

  return history.at(-1)!.reply.status
}

const replyOf = (agent: Contact, input: string): Reply => {
  const { yes, no, detail, topic, hint } = agent
  const request = input
    .toLowerCase()
    .replace(/^(can you |could you |would you )/, '')
    .replace(/^please /, '')
    .replace(/^show the /, 'show ')
    .replace(/[.!?]+$/, '')
  const matches = (label: string): boolean => {
    return request === label.toLowerCase()
  }

  if (matches(AGAIN)) return offerOf(agent)

  if (/^(thanks?|thank you|cheers)\b/i.test(input)) {
    return { text: 'Any time!', status: 'pleased', prompts: [AGAIN, detail[0]] }
  }

  if (matches(detail[0]) || topic.test(input)) {
    return { text: detail[1], status: detail[2], prompts: [AGAIN, THANKS] }
  }

  if (matches(no[0]) || /^(no|nope|later|don['’]t|do not)\b/.test(request)) {
    return { text: no[1], status: no[2], prompts: [yes[0], detail[0]] }
  }

  if (matches(yes[0]) || /^(yes|yeah|sure|ok|okay|book it)\b/.test(request)) {
    return { text: yes[1], status: yes[2], prompts: [detail[0], THANKS] }
  }

  const hello = /^(hi|hello|hey|hola)\b/i.test(input)

  return {
    ...offerOf(agent),
    text: hello ? `Hi! I’m ${agent.name}. ${hint}` : hint,
    status: hello ? 'pleased' : 'unsure',
  }
}

export const updateInbox = (inbox: Inbox, action: Action): Inbox => {
  const index = 'index' in action ? action.index : inbox.selected
  const agent = CONTACTS[index]!
  const chat = inbox.chats[index]!
  const change = (patch: Partial<Chat>): Inbox => {
    const chats = inbox.chats.slice()

    chats[index] = { ...chat, ...patch }

    return {
      selected: action.type === 'select' ? index : inbox.selected,
      chats,
    }
  }

  if (action.type === 'select') return change({ unread: false })
  if (action.type === 'reset') return change(start(agent))
  if (action.type === 'write') return change({ draft: action.text })
  if (action.type === 'advance') {
    if (chat.phase === 'streaming') return change({ phase: 'ready' })

    return change({ phase: 'streaming', unread: index !== inbox.selected })
  }

  const you = action.text.trim()

  if (!you || chat.phase === 'submitted') return inbox

  const reply = replyOf(agent, you)
  const exchange = { id: chat.history.length, you, reply }

  return change({
    history: [...chat.history, exchange],
    draft: '',
    phase: action.moving ? 'submitted' : 'ready',
  })
}
