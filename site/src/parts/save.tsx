import type { BotijoOptions } from 'botijo'
import { botijoDataUri } from 'botijo'
import type { ReactElement } from 'react'
import { Icon } from './icon.tsx'

interface SaveProps {
  readonly options: BotijoOptions
}

export const Save = ({ options }: SaveProps): ReactElement => {
  const save = (): void => {
    const link = document.createElement('a')

    link.download = 'botijo.svg'
    link.href = botijoDataUri({ ...options, size: 512 })
    link.click()
  }

  return (
    <button className="save" type="button" onClick={save}>
      <Icon name="download" size={18} />
      Save SVG
    </button>
  )
}
