export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id)
  if (!element) throw new Error(`Missing #${id}`)
  return element as T
}

// Only bundled Phosphor assets are passed here, never file names or user input.
export function icon(element: HTMLElement, svg: string) {
  const template = document.createElement('template')
  template.innerHTML = svg
  const symbol = template.content.firstElementChild!
  symbol.setAttribute('aria-hidden', 'true')
  element.replaceChildren(symbol)
}
