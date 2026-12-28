import type { ReactElement } from 'react'

export const FRAMEWORKS = ['React', 'Vue', 'Svelte', 'Solid', 'Preact']

const LOGOS: Readonly<Record<string, ReactElement>> = {
  React: (
    <g stroke="currentColor" strokeWidth="1.2" fill="none">
      <ellipse cx="12" cy="12" rx="11.3" ry="4.24" />
      <ellipse
        cx="12"
        cy="12"
        rx="11.3"
        ry="4.24"
        transform="rotate(60 12 12)"
      />
      <ellipse
        cx="12"
        cy="12"
        rx="11.3"
        ry="4.24"
        transform="rotate(-60 12 12)"
      />
      <circle cx="12" cy="12" r="2.15" fill="currentColor" stroke="none" />
    </g>
  ),
  Vue: (
    <>
      <path fill="currentColor" d="M0 1.6h9.3L12 6.25l2.7-4.65H24L12 22.4Z" />
      <path fill="var(--vue)" d="M4.8 1.6h4.5L12 6.25l2.7-4.65h4.5L12 14Z" />
    </>
  ),
  Svelte: (
    <>
      <path
        fill="currentColor"
        d="M3.1 13.3A6.7 6.7 0 0 1 5.3 4.6l5.6-3.5A7.2 7.2 0 0 1 20.7 3a6.7 6.7 0 0 1 .2 7.7 6.7 6.7 0 0 1-2.2 8.7l-5.6 3.5a7.2 7.2 0 0 1-9.8-1.9 6.7 6.7 0 0 1-.2-7.7Z"
      />
      <path
        d="M17.9 7a3 3 0 0 0-4.6-2.4L7.7 8.2a2.8 2.8 0 1 0 3 4.7l2.6-1.8a2.8 2.8 0 1 1 3 4.7l-5.6 3.6A3 3 0 0 1 6.1 17"
        fill="none"
        stroke="var(--cutout)"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </>
  ),
  Solid: (
    <g fill="currentColor">
      <path opacity=".65" d="M4.6 7 7 3C9.6-1.7 19 2 24 5.5l-2.7 4.6Z" />
      <path d="M21.3 10.1C16.6 6.6 8.1 3.2 4.9 6.8 2.3 10 6.8 14.9 12 13.2Z" />
      <path
        fill="var(--solid)"
        d="M0 18.4 3 13l9.5-3c4.9-1.6 9.6 2.2 7.4 6.1l-3 5.2Z"
      />
      <path d="m0 18.4 9.4-3.1c7.4-2.4 11.5 6.1 4.8 7.6C8 24.4 0 18.4 0 18.4Z" />
    </g>
  ),
  Preact: (
    <>
      <path fill="currentColor" d="m12 0 10.4 6v12L12 24 1.6 18V6Z" />
      <g fill="none" stroke="var(--cutout)" strokeWidth="1.15">
        <ellipse cx="12" cy="12" rx="8.7" ry="3" transform="rotate(32 12 12)" />
        <ellipse
          cx="12"
          cy="12"
          rx="8.7"
          ry="3"
          transform="rotate(-32 12 12)"
        />
      </g>
      <circle fill="var(--cutout)" cx="12" cy="12" r="1.6" />
    </>
  ),
  JavaScript: (
    <>
      <rect width="24" height="24" rx="3" fill="currentColor" />
      <path
        d="M11 10v8q0 4.8-4.6 1m14-8c-2.3-2.7-6.8-.6-4.6 2.4 1.2 1.7 5.8 1.4 5 5-.6 2.7-4.8 3-6.4.2"
        stroke="var(--letters)"
        fill="none"
        strokeWidth="2"
      />
    </>
  ),
  Server: (
    <g stroke="currentColor" strokeWidth="2" fill="none">
      <rect x="2" y="3" width="20" height="7" rx="2" />
      <rect x="2" y="14" width="20" height="7" rx="2" />
      <path d="M5 6.5h2m-2 11h2" />
    </g>
  ),
}

export const Framework = ({
  name,
}: {
  readonly name: string
}): ReactElement | null => {
  if (!Object.hasOwn(LOGOS, name)) return null

  return (
    <svg
      className={`framework logo-${name.toLowerCase()}`}
      width="1em"
      height="1em"
      aria-hidden="true"
      viewBox="0 0 24 24"
    >
      {LOGOS[name]}
    </svg>
  )
}
