import type { CSSProperties, Dispatch, FormEvent, ReactElement } from 'react'
import {
  Fragment,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useReducer,
  useRef,
} from 'react'
import { paintOf } from '../paint.ts'
import type { Action, Chat } from '../talk.ts'
import { INBOX, LABELS, statusOf, updateInbox } from '../talk.ts'
import { CONTACTS } from '../uses/agents.ts'
import { Case } from '../uses/case.tsx'
import { DemoIcon } from '../uses/demo-icon.tsx'
import { Agent, MOODS } from '../uses/examples/chat.tsx'
import { Bot, Moving } from './bot.tsx'
import { Icon } from './icon.tsx'
import { Words } from './words.tsx'

interface ContactProps {
  readonly group: string
  readonly index: number
  readonly selected: boolean
  readonly chat: Chat
  readonly dispatch: Dispatch<Action>
}

const Contact = ({
  group,
  index,
  selected,
  chat,
  dispatch,
}: ContactProps): ReactElement => {
  const { name, role } = CONTACTS[index]!
  const { phase, unread } = chat
  const moving = useContext(Moving)
  const id = useId()

  useEffect(() => {
    if (phase === 'ready') return undefined

    const delay = phase === 'submitted' ? 950 : 1800
    const timer = setTimeout(
      () => dispatch({ type: 'advance', index }),
      moving ? delay : 0,
    )

    return () => clearTimeout(timer)
  }, [dispatch, index, moving, phase])

  return (
    <label>
      <input
        className="sr-only"
        type="radio"
        name={group}
        checked={selected}
        aria-label={name}
        aria-describedby={id}
        onChange={() => dispatch({ type: 'select', index })}
      />
      <Bot name={name.toLowerCase()} state={MOODS[statusOf(chat)]} size={48} />
      <strong>{name}</strong>
      <span id={id}>
        {role}
        {unread && <span className="sr-only">, new reply</span>}
      </span>
      {unread && <i className="unread" aria-hidden="true" />}
    </label>
  )
}

export const Talk = (): ReactElement => {
  const group = useId()
  const field = useId()
  const input = useRef<HTMLInputElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const moving = useContext(Moving)
  const [{ selected, chats }, dispatch] = useReducer(updateInbox, INBOX)
  const { name, subject } = CONTACTS[selected]!
  const chat = chats[selected]!
  const { history, draft, phase } = chat
  const status = statusOf(chat)
  const pending = phase === 'submitted'
  const last = history.at(-1)!
  const { prompts } = history.at(pending ? -2 : -1)!.reply

  useLayoutEffect(() => {
    const messages = log.current!

    messages.scrollTop =
      pending || history.length > 1 ? messages.scrollHeight : 0
  }, [history, pending])

  const send = (text: string): void => dispatch({ type: 'send', text, moving })

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    send(draft)
    input.current!.focus({ preventScroll: true })
  }

  const suggestion = (text: string): ReactElement => {
    return (
      <button type="button" aria-disabled={pending} onClick={() => send(text)}>
        {text}
      </button>
    )
  }

  return (
    <Case
      name="chat"
      title="Agents"
      text="Pick an agent to chat. Replies are simulated."
      files={['chat.tsx']}
    >
      <fieldset className="contacts" aria-label="Choose an agent">
        {chats.map((thread, index) => (
          <Contact
            key={CONTACTS[index]!.name}
            group={group}
            index={index}
            selected={index === selected}
            chat={thread}
            dispatch={dispatch}
          />
        ))}
      </fieldset>
      <div
        className="conversation"
        style={{ '--bot': paintOf(name.toLowerCase()) } as CSSProperties}
      >
        <div className="recipient">
          <div className="agent">
            <Agent
              name={name.toLowerCase()}
              status={status}
              animate={moving}
              input={input}
            />
          </div>
          <div>
            <strong>{name}</strong>
            <p>{LABELS[status]}</p>
          </div>
          <button
            type="button"
            className="round-button"
            aria-label={`Restart chat with ${name}`}
            title="Restart chat"
            onClick={() => dispatch({ type: 'reset' })}
          >
            <Icon name="reset" size={18} />
          </button>
        </div>
        <div
          className="messages"
          key={name}
          ref={log}
          role="log"
          tabIndex={0}
          aria-label={`Messages with ${name}`}
        >
          {history.map((exchange) => (
            <Fragment key={exchange.id}>
              <p className="outgoing">
                <span className="sr-only">You </span>
                {exchange.you}
              </p>
              <p className="incoming">
                <span className="sr-only">{name} </span>
                {exchange.id === 0 && (
                  <strong className="subject">
                    <DemoIcon name={subject[0]} size={18} />
                    {subject[1]}
                  </strong>
                )}
                {pending && exchange === last ? (
                  <span className="thinking">
                    <span className="sr-only">is thinking</span>
                  </span>
                ) : phase === 'streaming' && exchange === last && moving ? (
                  <Words>{exchange.reply.text}</Words>
                ) : (
                  exchange.reply.text
                )}
              </p>
            </Fragment>
          ))}
        </div>
        <div
          className="suggestions"
          role="group"
          aria-label="Suggested replies"
        >
          {suggestion(prompts[0])}
          {suggestion(prompts[1])}
        </div>
        <form className="compose" onSubmit={submit}>
          <label className="sr-only" htmlFor={field}>
            Message {name}
          </label>
          <input
            type="text"
            ref={input}
            id={field}
            autoComplete="off"
            maxLength={240}
            placeholder={`Message ${name}…`}
            value={draft}
            onChange={(event) =>
              dispatch({ type: 'write', text: event.target.value })
            }
          />
          <button
            type="submit"
            aria-label="Send message"
            disabled={!draft.trim() || pending}
          >
            <Icon name="up" size={19} />
          </button>
        </form>
      </div>
    </Case>
  )
}
