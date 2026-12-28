const copyByHand = (text: string): boolean => {
  const area = document.createElement('textarea')
  const active = document.activeElement
  const container = active?.closest('dialog[open]') ?? document.body

  area.value = text
  area.readOnly = true
  area.style.position = 'fixed'
  area.style.opacity = '0'
  container.append(area)
  area.select()

  try {
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    area.remove()
    if (active instanceof HTMLElement) active.focus({ preventScroll: true })
  }
}

export const copyText = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text)

    return true
  } catch {
    return copyByHand(text)
  }
}
