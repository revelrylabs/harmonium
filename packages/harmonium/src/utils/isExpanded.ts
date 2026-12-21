/** Whether the popup an element controls is open, from its `aria-expanded`. */
export const isExpanded = (element: HTMLElement) =>
  element.getAttribute('aria-expanded') === 'true'
