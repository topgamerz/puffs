import type { ReactElement } from 'react'

const DRAWINGS = {
  arrow: <path d="M4 12h16m-7-7 7 7-7 7" />,
  down: <path d="M12 3v17m-7-7 7 7 7-7" />,
  up: <path d="M12 21V4m-7 7 7-7 7 7" />,
  chevron: <path d="m5 9 7 7 7-7" />,
  external: <path d="M5 19 19 5M6 5h13v13" />,
  copy: (
    <>
      <rect x="8.5" y="8.5" width="12.5" height="12.5" rx="3" />
      <path d="M5 15.25A2.75 2.75 0 0 1 3 12.6V6a3 3 0 0 1 3-3h6.6a2.75 2.75 0 0 1 2.65 2" />
    </>
  ),
  check: <path d="m4 12 5 5L20 6" />,
  pause: <path strokeWidth="3.6" d="M8 5.5v13m8-13v13" />,
  play: (
    <path
      fill="currentColor"
      d="M6.5 5.3c0-1 .8-1.4 1.6-.9l11 6.7a1 1 0 0 1 0 1.8l-11 6.7c-.8.5-1.6.1-1.6-.9Z"
    />
  ),
  moon: <path d="M21 13A9 9 0 1 1 11 3a7.05 7.05 0 0 0 10 10Z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.5 1.5m12.6 12.6 1.5 1.5m0-15.6-1.5 1.5M5.7 18.3l-1.5 1.5" />
    </>
  ),
  shuffle: (
    <path d="M3 6h1.8c6.8 0 7.2 12 14 12H21m-3.5-3.5L21 18l-3.5 3.5M3 18h1.8c2.1 0 3.6-1.2 4.8-2.8m4.6-6.4C15.5 7.1 16.9 6 19 6h2m-3.5-3.5L21 6l-3.5 3.5" />
  ),
  github: (
    <path
      fill="currentColor"
      stroke="none"
      d="M12 .8a11.5 11.5 0 0 0-3.64 22.41c.58.11.79-.25.79-.55v-2.14c-3.21.69-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.16.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.74.4-1.25.74-1.54-2.56-.29-5.25-1.28-5.25-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.76 0c2.19-1.49 3.16-1.18 3.16-1.18.63 1.59.23 2.77.11 3.06.74.81 1.19 1.84 1.19 3.1 0 4.43-2.7 5.4-5.27 5.69.42.36.78 1.06.78 2.14v3.16c0 .31.21.67.8.55A11.5 11.5 0 0 0 12 .8Z"
    />
  ),
  menu: <path d="M3 8h18M3 16h18" />,
  close: <path d="m5 5 14 14M19 5 5 19" />,
  download: (
    <path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
  ),
  reset: <path d="M4 3v6h6M4 9a8.5 8.5 0 1 1 0 6" />,
}

interface IconProps {
  readonly name: keyof typeof DRAWINGS
  readonly size?: number
}

export const Icon = ({ name, size = 20 }: IconProps): ReactElement => {
  return (
    <svg
      className={`icon icon-${name}`}
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {DRAWINGS[name]}
    </svg>
  )
}
