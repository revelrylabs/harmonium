/**
 * The Elixir examples on the docs pages, as a page shows them: the HTML the
 * harmonium_ex tests rendered (snippets/rendered/<Name>.html) with
 * harmonium.js running. Each must start without an error, leave the page as
 * it was when removed, and pass axe.
 */
import {afterEach, expect, it, vi} from 'vitest'
import {configureAxe} from 'vitest-axe'
import '../../harmonium_ex/priv/static/harmonium.js'

const rendered = import.meta.glob<string>(
  '../../harmonium_ex/snippets/rendered/*.html',
  {query: '?raw', import: 'default', eager: true},
)

const axe = configureAxe({
  rules: {
    // jsdom has no layout, so axe can't compute contrast; the token tests do.
    'color-contrast': {enabled: false},
    // An example is part of a page, not one.
    region: {enabled: false},
  },
})

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

for (const [path, html] of Object.entries(rendered)) {
  const name = path.replace(/^.*\/|\.html$/g, '')

  it(`${name} works with harmonium.js and passes axe`, async () => {
    // An error in a custom element's callback is reported, not thrown.
    const errors: unknown[] = []
    const report = (event: ErrorEvent) => errors.push(event.error)
    window.addEventListener('error', report)
    const before = document.body.getAttributeNames()

    document.body.innerHTML = html
    for (const {localName} of document.body.querySelectorAll('*')) {
      if (localName.startsWith('hm-'))
        expect(customElements.get(localName), localName).toBeDefined()
    }
    await new Promise((resolve) => setTimeout(resolve))

    const {violations} = await axe(document.body)
    expect(
      violations.map(({id, nodes}) => `${id}: ${nodes.map((n) => n.html)}`),
    ).toEqual([])

    document.body.innerHTML = ''
    await new Promise((resolve) => setTimeout(resolve))
    window.removeEventListener('error', report)
    expect(errors).toEqual([])
    expect(document.body.getAttributeNames()).toEqual(before)
  })
}
