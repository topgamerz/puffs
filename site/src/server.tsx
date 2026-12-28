import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { App } from './app.tsx'

export const render = (): string => {
  return renderToString(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
