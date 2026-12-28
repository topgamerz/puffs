import type { DemoIconName } from './demo-icon.tsx'
import type { Status } from './examples/chat.tsx'

type Answer = readonly [label: string, reply: string, status: Status]

export interface Contact {
  readonly name: string
  readonly role: string
  readonly subject: readonly [icon: DemoIconName, title: string]
  readonly request: string
  readonly offer: string
  readonly status: Status
  readonly yes: Answer
  readonly no: Answer
  readonly detail: Answer
  readonly topic: RegExp
  readonly hint: string
}

export const CONTACTS: readonly Contact[] = [
  {
    name: 'Nova',
    role: 'Travel',
    subject: ['plane', 'Madrid to Lisbon'],
    request: 'Can you move my flight to Friday?',
    offer: 'I found a flight at 9:40 for €38 more. Shall I book it?',
    status: 'approval',
    yes: [
      'Yes, book it',
      'Done! Friday at 9:40. I kept your window seat.',
      'done',
    ],
    no: ['Leave it', 'No problem. You’re still flying on Thursday.', 'pleased'],
    detail: [
      'My seat',
      'You’re in 12A. Look out on the left for a view of Lisbon.',
      'ready',
    ],
    topic: /\b(seat|window|aisle|where)\b/i,
    hint: 'I can move your flight to Friday or check your seat.',
  },
  {
    name: 'Otto',
    role: 'Inbox',
    subject: ['mail', 'Sunday picnic'],
    request: 'Did we reply to Maya?',
    offer: 'I drafted a reply. Should I send it?',
    status: 'approval',
    no: [
      'Show draft',
      '“Count us in, Maya! We’ll bring the lemonade.”',
      'reviewing',
    ],
    yes: ['Send it', 'Sent! Now all we need is a bag of lemons.', 'done'],
    detail: [
      'Picnic time',
      'Sunday at noon, under the big oak in the park.',
      'ready',
    ],
    topic: /\b(when|where|time|picnic)\b/i,
    hint: 'I can show you the draft or send it to Maya.',
  },
  {
    name: 'Iris',
    role: 'Research',
    subject: ['file', 'Design survey'],
    request: 'What’s in the latest survey?',
    offer: 'I’ve read all 86 responses. Want the highlights?',
    status: 'reviewing',
    yes: [
      'Summarize',
      'People love the new colors. Their top request is dark mode.',
      'done',
    ],
    no: [
      'Top quote',
      '“My little green star knew I needed a break before I did.”',
      'pleased',
    ],
    detail: [
      'More data',
      '53 people asked for dark mode, and 21 asked for more shapes.',
      'reviewing',
    ],
    topic: /\b(data|numbers|stats|how many)\b/i,
    hint: 'I can summarize the survey or pick out a quote.',
  },
  {
    name: 'Juno',
    role: 'Billing',
    subject: ['coffee', 'Café Luna'],
    request: 'Did the café get the invoices?',
    offer: 'All three arrived. Would you like the totals?',
    status: 'done',
    yes: [
      'Totals',
      '€45 for beans, €15 for milk and €30 for cake. That’s €90.',
      'ready',
    ],
    no: [
      'Due dates',
      'The first two are due on Monday. Cake can wait until Friday.',
      'reviewing',
    ],
    detail: [
      'Receipts',
      'The receipts are in the café folder, filed by date.',
      'done',
    ],
    topic: /\b(receipts?|folder|files?)\b/i,
    hint: 'Ask me about totals, receipts or due dates.',
  },
  {
    name: 'Hugo',
    role: 'Calendar',
    subject: ['calendar', 'Meeting with Alex'],
    request: 'When can we meet on Thursday?',
    offer: 'The calendar is offline. Try again?',
    status: 'error',
    yes: [
      'Try again',
      'Back online! You’re both free from 11 to 12 on Thursday.',
      'done',
    ],
    no: ['Later', 'I’ll leave the calendar alone for now.', 'ready'],
    detail: [
      'Who’s in?',
      'You and Alex. A table for two should do.',
      'pleased',
    ],
    topic: /\b(who|alex|guests?)\b/i,
    hint: 'I can reconnect the calendar or check the guest list.',
  },
  {
    name: 'Pip',
    role: 'Breaks',
    subject: ['clock', 'Quiet hours'],
    request: 'Pip, are you awake?',
    offer: 'I’m on a nap break. Wake me up for a stretch?',
    status: 'away',
    yes: [
      'Wake up',
      'I’m up! Let’s reach for the ceiling. I’ll do my best.',
      'pleased',
    ],
    no: ['Sleep tight', 'Five more minutes…', 'away'],
    detail: [
      'Break idea',
      'Find something green outside. I’ll wait right here.',
      'ready',
    ],
    topic: /\b(idea|break|tip)\b/i,
    hint: 'I can suggest a short break or keep napping.',
  },
]
