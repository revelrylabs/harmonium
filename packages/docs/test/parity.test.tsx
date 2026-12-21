/**
 * The Elixir examples on the docs pages render what the React stories next
 * to them render.
 *
 * Each packages/harmonium_ex/snippets/<Name>.heex mirrors the first story in
 * stories/<Name>.stories.tsx. The harmonium_ex tests render every snippet to
 * snippets/rendered/<Name>.html (and fail when that file is stale); this test
 * renders the story with React, with CSS Module classes named as in
 * harmonium.css (see vitest.config.ts), and compares the Harmonium structure
 * of the two: the `hm-*` classes, and on each class the `data-*` attributes
 * harmonium.css styles it by, the element, its role, type and scope, and its
 * ARIA states. Markup otherwise may differ.
 *
 * Intentional differences are listed in EXCEPTIONS, each with its reason.
 */
import {act, createElement, type ComponentType} from 'react'
import {createRoot} from 'react-dom/client'
import {describe, expect, it} from 'vitest'
import manifest from '../../harmonium/components.json'

type Exception = {
  /** Classes left out on both sides. */
  classes?: string[]
  /** `class: fact` pairs left out, e.g. `hm-checkbox-indicator: role=checkbox`. */
  facts?: string[]
  reason: string
}

// `act` runs effects before it returns.
Object.assign(globalThis, {IS_REACT_ACT_ENVIRONMENT: true})

const POPUP =
  'harmonium.js shows the popup the server renders in place; React renders it in a portal only while open'
const NATIVE_INPUT =
  'the Elixir control is a native input styled by `hm-*-input`, so it needs no JavaScript; React uses a Base UI element with the role and state on the indicator'

const SIDEBAR_LINKS =
  "the example's items navigate, so they are links; the story's are buttons"
const ROVING =
  'harmonium.js sets which item is in the tab order; without it, each is a Tab stop'

const EXCEPTIONS: Record<string, Exception[]> = {
  AppShell: [
    {
      facts: [
        'hm-sidebar-item: <a>',
        'hm-sidebar-item: <button>',
        'hm-sidebar-item: type=button',
      ],
      reason: SIDEBAR_LINKS,
    },
    {
      classes: ['hm-app-shell-backdrop', 'hm-app-shell-close-button'],
      reason:
        'rendered up front for the phone drawer in harmonium.js; React renders it while the drawer is open',
    },
    {
      classes: ['hm-typography-heading', 'hm-typography-text'],
      reason:
        'the example uses hm_heading and hm_text where the story styles plain tags inline',
    },
  ],
  Checkbox: [
    {
      classes: ['hm-checkbox-input'],
      facts: [
        'hm-checkbox-indicator: role=checkbox',
        'hm-checkbox-indicator: tabindex=0',
        'hm-checkbox-indicator: aria-checked=false',
        'hm-checkbox-indicator: aria-hidden=true',
      ],
      reason: NATIVE_INPUT,
    },
  ],
  Radio: [
    {
      classes: ['hm-radio-input'],
      facts: [
        'hm-radio-indicator: role=radio',
        'hm-radio-indicator: tabindex=0',
        'hm-radio-indicator: tabindex=-1',
        'hm-radio-indicator: aria-checked=true',
        'hm-radio-indicator: aria-checked=false',
        'hm-radio-indicator: aria-hidden=true',
        'hm-radio-indicator: data-checked=true',
      ],
      reason: `${NATIVE_INPUT}; the native input's :checked state is styled instead of data-checked`,
    },
  ],
  Switch: [
    {
      classes: ['hm-switch-input'],
      facts: [
        'hm-switch-track: role=switch',
        'hm-switch-track: tabindex=0',
        'hm-switch-track: aria-checked=false',
        'hm-switch-track: aria-hidden=true',
      ],
      reason: NATIVE_INPUT,
    },
  ],
  Combobox: [
    {
      classes: [
        'hm-combobox-positioner',
        'hm-combobox-popup',
        'hm-combobox-list',
        'hm-combobox-option',
        'hm-combobox-empty',
      ],
      reason: POPUP,
    },
  ],
  MultiSelect: [
    {
      classes: [
        'hm-multi-select-positioner',
        'hm-multi-select-popup',
        'hm-multi-select-list',
        'hm-multi-select-option',
        'hm-multi-select-empty',
      ],
      reason: POPUP,
    },
  ],
  Popover: [
    {
      classes: ['hm-popover-positioner', 'hm-popover-content', 'hm-stack'],
      reason: POPUP,
    },
  ],
  Tooltip: [
    {classes: ['hm-tooltip-positioner', 'hm-tooltip-content'], reason: POPUP},
  ],
  DataGrid: [
    {
      classes: [
        'hm-data-grid-sort-button',
        'hm-data-grid-sort-icon',
        'hm-badge',
      ],
      reason:
        "hm_data_grid styles the table you write; the story's sort buttons and role badges come from React DataGrid's column options",
    },
  ],
  EmptyState: [
    {
      classes: ['hm-empty-state-icon'],
      reason: 'the example adds an icon, to show hm_empty_state_icon',
    },
  ],
  FileUpload: [
    {
      classes: ['hm-field', 'hm-field-label', 'hm-field-description'],
      reason: 'the example also shows naming and describing the upload',
    },
    {
      classes: ['hm-file-upload-input'],
      facts: ['hm-file-upload: role=button', 'hm-file-upload: tabindex=0'],
      reason:
        'harmonium.js hides the LiveView file input and makes the zone the button, so the native input works without it',
    },
  ],
  Menu: [
    {facts: ['hm-menu-item: tabindex=-1'], reason: ROVING},
    {
      facts: ['hm-menu-item: <a>'],
      reason: 'the example also shows an item that is a link',
    },
  ],
  Sidebar: [
    {
      facts: [
        'hm-sidebar-item: <a>',
        'hm-sidebar-item: <button>',
        'hm-sidebar-item: type=button',
      ],
      reason: SIDEBAR_LINKS,
    },
  ],
  Tabs: [{facts: ['hm-tabs-trigger: tabindex=-1'], reason: ROVING}],
  Table: [
    {
      classes: ['hm-table-responsive'],
      reason:
        'hm_table is responsive by default; React Table only with `responsive`',
    },
  ],
  Toast: [
    {
      classes: [
        'hm-toast-toast',
        'hm-toast-message',
        'hm-toast-dismiss',
        'hm-button',
        'hm-group',
      ],
      reason:
        'the example shows a flash message as a toast; the story has buttons that add toasts',
    },
  ],
  TopBar: [
    {
      classes: ['hm-avatar', 'hm-avatar-fallback'],
      reason: 'there is no Elixir Avatar component yet',
    },
  ],
  Typography: [
    {
      classes: ['hm-typography-text'],
      reason: 'the example adds a paragraph, to show hm_text',
    },
  ],
}

/** Snippets for components that have no story page. */
const NO_STORY: Record<string, string> = {
  Field:
    'the Field pattern is shown on the form control pages (Input, Select, ...)',
}

const storyModules = import.meta.glob<Record<string, any>>(
  '../stories/*.stories.tsx',
  {eager: true},
)
const storySources = import.meta.glob<string>('../stories/*.stories.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
})
const rendered = import.meta.glob<string>(
  '../../harmonium_ex/snippets/rendered/*.html',
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
)
const snippets = import.meta.glob<string>(
  '../../harmonium_ex/snippets/*.heex',
  {query: '?raw', import: 'default', eager: true},
)
const nameOf = (path: string) =>
  path.replace(/^.*\/|\.(stories\.tsx|html|heex)$/g, '')

/** The story's first export, rendered as Storybook renders it (args, or its render function). */
function renderStory(name: string): string {
  const path = `../stories/${name}.stories.tsx`
  const first = storySources[path].match(/^export const (\w+)/m)![1]
  const {default: meta, [first]: story} = storyModules[path]
  const args = {...meta.args, ...story.args}
  const Story: ComponentType = () =>
    story.render
      ? story.render(args, {args})
      : createElement(meta.component, args)
  // Rendered in the page, not to static markup, so the effects that link
  // labels, tabs and panels run.
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  act(() => root.render(createElement(Story)))
  const html = host.innerHTML
  act(() => root.unmount())
  host.remove()
  return html
}

/** class -> the `data-*` attributes harmonium.css styles it by. */
const styled = new Map<string, Set<string>>()
for (const family of manifest.families) {
  for (const [cls, attrs] of Object.entries(
    family.dataAttributesByClass as Record<string, string[]>,
  )) {
    styled.set(cls, new Set([...(styled.get(cls) ?? []), ...attrs]))
  }
}

const NATIVE_STOPS = 'a[href], button, input, select, textarea'

/**
 * How a control is named and what it points at: the examples' own, and checked
 * by axe in snippets.test.ts.
 */
const NAMING =
  /^aria-(label|labelledby|describedby|controls|errormessage)$/

/** `hm-*` class -> facts: `data-variant=primary`, `<button>`, `role=tab`. */
type Structure = Map<string, Set<string>>

function structure(html: string): Structure {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const out: Structure = new Map()
  for (const el of doc.querySelectorAll('[class]')) {
    for (const cls of el.classList) {
      if (!cls.startsWith('hm-')) continue
      const facts = out.get(cls) ?? new Set<string>()
      out.set(cls, facts)
      for (const attr of styled.get(cls) ?? []) {
        const value = el.getAttribute(attr)
        // `data-x` (HEEx's `data-x={true}`) is `data-x="true"` in React.
        if (value !== null)
          facts.add(`${attr}=${value === '' ? 'true' : value}`)
      }
      // What assistive technology and the browser
      // see: the element, its role, type and scope, and its ARIA attributes.
      facts.add(`<${el.localName}>`)
      for (const {name, value} of el.attributes) {
        if (
          NAMING.test(name) ||
          // Defaults, spelled out by one side only.
          (name === 'tabindex' && value === '0' && el.matches(NATIVE_STOPS)) ||
          (name === 'type' && value === 'text') ||
          (name === 'aria-disabled' && value === 'false')
        )
          continue
        else if (/^(role|type|scope|disabled|tabindex|aria-.+)$/.test(name))
          facts.add(value ? `${name}=${value}` : name)
      }
    }
  }
  return out
}

/** What differs, as "class: only Elixir" or "class: fact only React". */
function differences(
  elixir: Structure,
  react: Structure,
  exceptions: Exception[],
): string[] {
  const ignoredClasses = new Set(exceptions.flatMap((e) => e.classes ?? []))
  const ignoredFacts = new Set(exceptions.flatMap((e) => e.facts ?? []))
  const out: string[] = []
  for (const cls of new Set([...elixir.keys(), ...react.keys()])) {
    if (ignoredClasses.has(cls)) continue
    const e = elixir.get(cls)
    const r = react.get(cls)
    if (!r) out.push(`${cls}: only Elixir`)
    else if (!e) out.push(`${cls}: only React`)
    else {
      for (const fact of e)
        if (!r.has(fact) && !ignoredFacts.has(`${cls}: ${fact}`))
          out.push(`${cls}: ${fact} only Elixir`)
      for (const fact of r)
        if (!e.has(fact) && !ignoredFacts.has(`${cls}: ${fact}`))
          out.push(`${cls}: ${fact} only React`)
    }
  }
  return out.sort()
}

/** Exceptions that no longer match anything, so the list can't go stale. */
function unused(
  elixir: Structure,
  react: Structure,
  exceptions: Exception[],
): string[] {
  const out: string[] = []
  for (const {classes = [], facts = []} of exceptions) {
    for (const cls of classes) {
      if (!!elixir.get(cls) === !!react.get(cls)) out.push(cls)
    }
    for (const pair of facts) {
      const [cls, fact] = pair.split(': ')
      if (!!elixir.get(cls)?.has(fact) === !!react.get(cls)?.has(fact))
        out.push(pair)
    }
  }
  return out
}

describe('Elixir snippets render what their React story renders', () => {
  const names = Object.keys(rendered).map(nameOf)

  it('has a rendered file for every snippet, and a story for every snippet', () => {
    expect(names.sort()).toEqual(Object.keys(snippets).map(nameOf).sort())
    const withoutStory = names.filter(
      (name) => !storySources[`../stories/${name}.stories.tsx`],
    )
    expect(withoutStory).toEqual(Object.keys(NO_STORY))
    for (const name of Object.keys(EXCEPTIONS)) expect(names).toContain(name)
  })

  for (const [path, html] of Object.entries(rendered)) {
    const name = nameOf(path)
    if (NO_STORY[name]) continue
    it(name, () => {
      const elixir = structure(html)
      const react = structure(renderStory(name))
      const exceptions = EXCEPTIONS[name] ?? []
      expect(differences(elixir, react, exceptions), name).toEqual([])
      expect(
        unused(elixir, react, exceptions),
        'exceptions that no longer apply',
      ).toEqual([])
    })
  }
})
