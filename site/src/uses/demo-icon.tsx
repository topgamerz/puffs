import type { ReactElement } from 'react'

const PATHS = {
  plane:
    'M12 2c-1 0-2 1.4-2 3v4L2 14v2l8-2v5l-3 2v1l5-1 5 1v-1l-3-2v-5l8 2v-2l-8-5V5c0-1.6-1-3-2-3Z',
  mail: 'M6 4h12a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4Zm-3 3 9 7 9-7',
  calendar:
    'M6 5h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Zm1-3v6m10-6v6M3 11h18m-13 5h3',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2',
  chat: 'M7 3.5h10a5 5 0 0 1 5 5v5a5 5 0 0 1-5 5h-6l-5 3v-3.1A5 5 0 0 1 2 13.5v-5a5 5 0 0 1 5-5Zm0 7.5h.2m4.7 0h.2m4.7 0h.2',
  plus: 'M12 5v14M5 12h14',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM12 14v3',
  upload:
    'M5.5 17.5A4.5 4.5 0 0 1 6 8.6a6 6 0 0 1 11.7.4 4.4 4.4 0 0 1 .8 8.5M12 21v-9m-3 3 3-3 3 3',
  call: 'M5 5.5h8a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3ZM16 10l6-3.5v11L16 14',
  tasks: 'M3 6.5l2 2 4-4M13 7h8M3 16.5l2 2 4-4M13 17h8',
  star: 'M11 3a1.1 1.1 0 0 1 2 0l2.4 5.1 5.6.7a1.1 1.1 0 0 1 .6 2L17.5 15l1 5.4a1.1 1.1 0 0 1-1.6 1L12 18.6 7 21.4a1.1 1.1 0 0 1-1.6-1l1-5.4-4-4.2a1.1 1.1 0 0 1 .6-2l5.6-.7Z',
  tour: 'M8.5 3 2 6v15l6.5-3 7 3 6.5-3V3l-6.5 3ZM8.5 3v15m7-12v15',
  code: 'm7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  show: 'M2 12q10-15 20 0-10 15-20 0Zm13 0a3 3 0 1 0-6 0 3 3 0 0 0 6 0',
  hide: 'M3 3l18 18M9 5q7-2 13 7l-2 3M5.5 6c-1.4 1.2-2.6 3.5-3.5 6q6 10 15 6M10 10a3 3 0 0 0 4 4',
  file: 'M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm7 0v6h6M8 13h7m-7 4h5',
  mute: 'M3 3l18 18M9 5a3 3 0 0 1 6 0v5m-6-1v2a3 3 0 0 0 4 3M5 10v1a7 7 0 0 0 12 5m2-3v-3m-7 8v4m-3 0h6',
  sound: 'M4 11v2m4-6v10m4-14v18m4-14v10m4-6v2',
  coffee:
    'M4 9h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6Zm13 0h2a3 3 0 0 1 0 6h-2M7 3v2m4-2v2m4-2v2',
}

export type DemoIconName = keyof typeof PATHS

interface DemoIconProps {
  readonly name: DemoIconName
  readonly size?: number
}

export const DemoIcon = ({ name, size = 20 }: DemoIconProps): ReactElement => {
  return (
    <svg
      className="icon"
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
      <path d={PATHS[name]} />
    </svg>
  )
}
