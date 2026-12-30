import type { BotijoOptions } from 'botijo'
import { botijoDataUri, poseOf } from 'botijo'
import type { ReactElement } from 'react'
import { Icon } from './icon.tsx'

interface SaveProps {
  readonly options: BotijoOptions
  readonly json?: boolean
}

export const Save = ({ options, json = false }: SaveProps): ReactElement => {
  const save = (): void => {
    const link = document.createElement('a')

    link.download = json ? 'botijo.json' : 'botijo.svg'
    link.href = json
      ? `data:application/json,${encodeURIComponent(JSON.stringify(poseOf(options)))}`
      : botijoDataUri({ ...options, size: 512 })
    link.click()
  }

  return (
    <button
      className={json ? 'save json' : 'save'}
      type="button"
      onClick={save}
      title={
        json ? 'Save the geometry and colours of the still pose' : undefined
      }
    >
      <Icon name="download" size={18} />
      {json ? 'Save JSON' : 'Save SVG'}
    </button>
  )
}
