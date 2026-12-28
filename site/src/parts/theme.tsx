import type { ReactElement } from 'react'
import { Icon } from './icon.tsx'

const isDark = (): boolean => {
  const { theme } = document.documentElement.dataset

  return theme
    ? theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches
}

const switchTheme = (): void => {
  const theme = isDark() ? 'light' : 'dark'

  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem('theme', theme)
  } catch {
    return
  }
}

export const Theme = (): ReactElement => {
  return (
    <button
      type="button"
      className="round-button theme"
      onClick={switchTheme}
      aria-label="Switch between light and dark"
      title="Switch between light and dark"
    >
      <Icon name="moon" />
      <Icon name="sun" />
    </button>
  )
}
