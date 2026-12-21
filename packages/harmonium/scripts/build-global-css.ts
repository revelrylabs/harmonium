/**
 * Build a framework-agnostic global CSS file from CSS Modules.
 *
 * Reads each component's .module.css file, replaces scoped class names
 * with namespaced global classes (e.g., .root → .hm-button), and outputs
 * a single concatenated CSS file at dist/harmonium.css, without the source's
 * comments. dist/dark.css is the dark theme (llm-docs/dark-mode.css) both
 * stylesheets can be followed by. The Elixir package gets a copy of each.
 */
import {readFileSync, writeFileSync, readdirSync, existsSync} from 'fs'
import {join} from 'path'
import {
  toKebab,
  protect,
  stripComments,
  extractClassNames,
  globalClassName,
} from './css-classes'

const SRC = join(import.meta.dirname, '..', 'src', 'components')
const TOKENS = join(import.meta.dirname, '..', 'src', 'tokens', 'tokens.css')
const DARK = join(import.meta.dirname, 'llm-docs', 'dark-mode.css')
const DIST = join(import.meta.dirname, '..', 'dist')
// The Elixir package ships its own copies; CI checks they are committed in sync.
const ELIXIR = join(
  import.meta.dirname,
  '..',
  '..',
  'harmonium_ex',
  'priv',
  'static',
)

/**
 * Replace class names in CSS content with namespaced versions.
 * .root → .hm-{component}
 * .{sub} → .hm-{component}-{sub}
 */
function renameClasses(
  css: string,
  componentName: string,
  classNames: string[],
): string {
  let result = css

  // Sort by length descending to avoid partial replacements
  const sorted = [...classNames].sort((a, b) => b.length - a.length)

  for (const cls of sorted) {
    const globalName = globalClassName(componentName, cls)
    // Replace .className when followed by a non-alphanumeric char (selector boundary)
    const re = new RegExp(`\\.${cls}(?=[^a-zA-Z0-9_-])`, 'g')
    result = result.replace(re, `.${globalName}`)
  }

  return result
}

// Collect all component CSS
const components = readdirSync(SRC, {withFileTypes: true})
  .filter((d) => d.isDirectory())
  .sort((a, b) => a.name.localeCompare(b.name))

const sections: string[] = []

// Prepend tokens
if (existsSync(TOKENS)) {
  sections.push(
    `/* === Design Tokens === */\n${stripComments(readFileSync(TOKENS, 'utf8'))}`,
  )
}

for (const dir of components) {
  const cssFile = join(SRC, dir.name, `${dir.name}.module.css`)
  if (!existsSync(cssFile)) continue

  const {masked, restore} = protect(
    stripComments(readFileSync(cssFile, 'utf8')),
  )
  const classNames = extractClassNames(masked)
  const kebabName = toKebab(dir.name)
  const renamed = restore(renameClasses(masked, kebabName, classNames))

  sections.push(`/* === ${dir.name} === */\n${renamed}`)
}

const output = sections.join('\n\n')
const dark = `/* Harmonium's dark theme. Import it after Harmonium's stylesheet; it applies\n   inside data-theme="dark". */\n${readFileSync(DARK, 'utf8')}`

for (const dir of [DIST, ELIXIR]) {
  if (!existsSync(dir)) continue
  writeFileSync(join(dir, 'harmonium.css'), output, 'utf8')
  writeFileSync(join(dir, 'dark.css'), dark, 'utf8')
}

const sizeKB = (Buffer.byteLength(output) / 1024).toFixed(1)
console.log(
  `Built dist/harmonium.css (${sizeKB} KB, ${components.length} components)`,
)
