/** Class-name helpers shared by build-global-css.ts and generate-llm-docs.ts. */

/** ToggleGroup -> toggle-group: the hm-* class and harmonium/<subpath> name. */
export function toKebab(name: string): string {
  return name
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
    .toLowerCase()
}

/**
 * Swap comments, strings and url(...) values for placeholders so the class
 * regexes can't touch their contents (e.g. `www.w3.org` in a data-URI SVG).
 */
export function protect(css: string): {
  masked: string
  restore: (s: string) => string
} {
  const saved: string[] = []
  const masked = css.replace(
    /\/\*[\s\S]*?\*\/|url\((?:"[^"]*"|'[^']*'|[^)]*)\)|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,
    (match) => `__HM_PROTECTED_${saved.push(match) - 1}__`,
  )
  const restore = (s: string) =>
    s.replace(/__HM_PROTECTED_(\d+)__/g, (_, i) => saved[Number(i)])
  return {masked, restore}
}

/** Remove comments, and the blank lines they leave; strings and url(...) are kept. */
export function stripComments(css: string): string {
  return css
    .replace(
      /(url\((?:"[^"]*"|'[^']*'|[^)]*)\)|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\/\*[\s\S]*?\*\//g,
      (_, kept) => kept ?? '',
    )
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{2,}/g, '\n\n')
    .replace(/\{\n\n/g, '{\n')
    .replace(/;\n\n(?=[ \t]+[a-z-]+:)/g, ';\n')
    .trim()
}

/**
 * Extract all class names from a CSS file (e.g., .root, .header, .body)
 */
export function extractClassNames(css: string): string[] {
  const names = new Set<string>()
  const re = /\.([a-zA-Z][a-zA-Z0-9]*)/g
  let match
  while ((match = re.exec(css)) !== null) {
    names.add(match[1])
  }
  return Array.from(names)
}

/**
 * The custom properties a component's markup sets inline: read by its CSS, but
 * not design tokens, set in the same file, or set by Base UI and harmonium.js
 * while the component is open or dragged.
 */
export function customPropertiesOf(css: string): string[] {
  const names = new Set([...css.matchAll(/var\((--[a-z-]+)/g)].map((m) => m[1]))
  return [...names]
    .sort()
    .filter(
      (name) =>
        !/^--(harmonium-|anchor-|toast-swipe-)/.test(name) &&
        !new RegExp(`(?<![\\w(-])${name}\\s*:`).test(css),
    )
}

/** The plain-HTML class for a CSS Module class: Card's .root -> hm-card, .header -> hm-card-header. */
export function globalClassName(kebabComponent: string, cls: string): string {
  return cls === 'root'
    ? `hm-${kebabComponent}`
    : `hm-${kebabComponent}-${toKebab(cls)}`
}

/**
 * The `data-*` attributes each class is styled by, from selectors such as
 * `.row[data-clickable]` or `.root[data-size='sm']:hover`: class -> attributes.
 * Pass CSS masked with `protect`.
 */
export function extractDataAttributes(css: string): Map<string, Set<string>> {
  const byClass = new Map<string, Set<string>>()
  // A class followed by its compound selector's attribute and pseudo-class
  // parts, including `:not(...)`-style arguments, which test the same element.
  // `:has(...)` tests descendants, so it ends the compound and its classes are
  // matched on their own.
  const compound =
    /\.([a-zA-Z][a-zA-Z0-9]*)((?:\[[^\]]*\]|::?(?!has\()[a-zA-Z-]+(?:\([^)]*\))?)*)/g
  for (const [, cls, rest] of css.matchAll(compound)) {
    for (const [, attr] of rest.matchAll(/\[(data-[a-z0-9-]+)/g)) {
      let attrs = byClass.get(cls)
      if (!attrs) byClass.set(cls, (attrs = new Set()))
      attrs.add(attr)
    }
  }
  return byClass
}
