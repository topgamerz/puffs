import type { ReactElement } from 'react'
import { useId, useRef, useState } from 'react'
import { copyText } from '../copy-text.ts'
import { installPrompt } from '../install-prompt.ts'
import { Bot } from './bot.tsx'
import { Framework } from './framework.tsx'
import { Icon } from './icon.tsx'

interface PromptProps {
  readonly framework?: string
}

const show = (dialog: HTMLDialogElement | null): void => {
  if (!dialog || dialog.open) return

  dialog.showModal()
  dialog
    .querySelector<HTMLButtonElement>('.primary')!
    .focus({ preventScroll: true })
}

const Preview = ({
  framework,
  onClose,
}: PromptProps & { readonly onClose: () => void }): ReactElement => {
  const title = useId()
  const preview = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState<boolean>()
  const prompt = installPrompt(framework)

  const copy = async (): Promise<void> => {
    const success = await copyText(prompt)
    setCopied(success)

    if (!success && preview.current) {
      preview.current.focus()
      window.getSelection()?.selectAllChildren(preview.current)
    }
  }

  return (
    <dialog
      ref={show}
      className="prompt-dialog"
      closedby="any"
      aria-labelledby={title}
      onClose={onClose}
    >
      <form method="dialog" className="prompt-sheet">
        <div className="prompt-heading">
          <Bot
            name="ada"
            size={66}
            state={copied ? 'success' : 'idle'}
            interactive
          />
          <h3 id={title}>Install with your agent</h3>
          <button
            type="submit"
            className="round-button"
            aria-label="Close prompt"
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="prompt-info">
          <strong>
            {framework && <Framework name={framework} />}
            {framework ?? 'Auto-detect framework'}
          </strong>
          <a href="install.md" target="_blank" rel="noopener">
            install.md <Icon name="external" size={16} />
          </a>
        </div>
        <div
          className="prompt-text"
          ref={preview}
          role="region"
          aria-label="Installation prompt"
          tabIndex={0}
        >
          {prompt}
        </div>
        <div className="prompt-actions">
          <p role="status">
            {copied === false
              ? 'Copy blocked. Copy the selected text instead.'
              : copied
                ? 'Ready to paste into your agent.'
                : 'Paste this into your coding agent.'}
          </p>
          <button type="button" className="primary" onClick={() => void copy()}>
            {copied ? 'Copied!' : 'Copy prompt'}
            <Icon name={copied ? 'check' : 'copy'} size={18} />
          </button>
        </div>
      </form>
    </dialog>
  )
}

export const AgentPrompt = ({ framework }: PromptProps): ReactElement => {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        className="prompt-trigger"
        aria-haspopup="dialog"
        title="Install botijo with your coding agent"
        onClick={() => setOpen(true)}
      >
        <svg
          className="icon"
          aria-hidden="true"
          viewBox="0 0 24 24"
          width="22"
          height="22"
        >
          <path
            fill="currentColor"
            d="M11.8 2C5.6 2 1 6 1 11.4c0 3 1.4 5.4 4 7l-.7 3.1c-.2 1 .5 1.5 1.4 1l4.1-2.2c.8.2 1.6.2 2.5.2 6.1 0 10.7-4 10.7-9.4S18.2 2 11.8 2Z"
          />
          <path
            d="M9 9.5v3M15 9.5v3"
            stroke="var(--paper)"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
        Agent prompt
      </button>
      {open && <Preview framework={framework} onClose={() => setOpen(false)} />}
    </>
  )
}
