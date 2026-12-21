/**
 * Generate the LLM docs from the source, so they can't drift from it.
 *
 *   pnpm --filter harmonium run docs:llms           # write the files
 *   pnpm --filter harmonium run docs:llms --check   # fail if any is stale (CI)
 *
 * Reads every export of src/index.ts with the TypeScript compiler: JSDoc
 * descriptions, `@example`, `@category` and `@default` tags, props with their
 * types and defaults (from the component's destructuring), plus the plain-HTML
 * `hm-*` classes and `data-*` attributes of each component folder. That goes
 * into components.json, which everything else is rendered from:
 *
 * - llms.txt, llms-full.txt (repo root; served from the docs site and copied
 *   into the npm package on pack)
 * - packages/harmonium/AGENTS.md
 * - TOKENS.md (repo root): every --harmonium-* custom property in tokens.css
 * - the component table in README.md and the count and table in
 *   Introduction.mdx, and the dark-mode block in both (llm-docs/dark-mode.css)
 *
 * The Elixir package (packages/harmonium_ex) adds its function components:
 * their attributes and slots from harmonium_ex/components.json (written from
 * the Elixir source by `mix run scripts/component_docs.exs`, which CI checks),
 * and each component's HEEx example from harmonium_ex/snippets/<Family>.heex
 * (also shown in Storybook, and compiled by the harmonium_ex tests). Every
 * React component family needs an hm_* function component or an entry, with
 * its reason, in harmonium_ex/parity.json; the coverage table and the class
 * reference in harmonium_ex/README.md are written from them.
 *
 * Hand-written prose lives in scripts/llm-docs/*.md.
 */
import {readFileSync, writeFileSync, readdirSync, existsSync} from 'fs'
import {join, relative, sep} from 'path'
import ts from 'typescript'
import {
  toKebab,
  protect,
  extractClassNames,
  extractDataAttributes,
  customPropertiesOf,
  globalClassName,
} from './css-classes'
import {noElixirVersion} from './llm-docs/parity-wording'

const PKG = join(import.meta.dirname, '..')
const ROOT = join(PKG, '..', '..')
const SRC = join(PKG, 'src')
const PARTIALS = join(import.meta.dirname, 'llm-docs')
const DOCS_URL = 'https://revelrylabs.github.io/harmonium/'
const REPO_URL = 'https://github.com/revelrylabs/harmonium'

// README and Storybook order; a @category outside this list is an error.
const CATEGORIES = [
  'Layout',
  'Typography',
  'Forms',
  'Actions',
  'Display',
  'Navigation',
  'Data',
  'Overlays',
  'Feedback',
  'Wizard',
  'Marketing',
]

interface Prop {
  name: string
  type: string
  required: boolean
  default?: string
  description: string
}

interface Entry {
  name: string
  kind: 'component' | 'hook' | 'function' | 'constant' | 'type'
  description: string
  category?: string
  examples: string[]
  /** HTML attributes / external props the component also accepts. */
  extends: string[]
  props: Prop[]
  /** Signature for hooks and functions, type text for types and constants. */
  signature?: string
}

interface Family {
  /** Folder name: Card, Typography, Toast. */
  name: string
  import: string
  category?: string
  entries: Entry[]
  /** Plain-HTML classes from harmonium.css. */
  classes: string[]
  /** Every `data-*` attribute the components set or the styles use. */
  dataAttributes: string[]
  /** The plain-HTML class each styled `data-*` attribute goes on: class -> attributes. */
  dataAttributesByClass: Record<string, string[]>
  /** Attributes that also take a per-breakpoint form (`data-gap` -> `data-gap-md`). */
  responsiveDataAttributes: string[]
  /** Custom properties the markup sets inline (`--grid-columns`), besides the design tokens. */
  customProperties: string[]
  /**
   * Whether harmonium_ex has it: `Elixir` (hm_* function components),
   * `Partial` (some of its parts are still written as hm-* markup), `CSS
   * only` (its classes work on their own) or `Neither` (its behavior comes from
   * a Base UI primitive). Components only; the reason for a gap is in
   * harmonium_ex/parity.json.
   */
  elixir?: ElixirStatus
}

type ElixirStatus = 'Elixir' | 'Partial' | 'CSS only' | 'Neither'

const BREAKPOINTS = ['sm', 'md', 'lg', 'xl']

interface ElixirAttr {
  name: string
  type: string
  required: boolean
  default?: string
  values?: string[]
  include?: string[]
  doc?: string
}

interface ElixirComponent {
  name: string
  doc: string
  attrs?: ElixirAttr[]
  slots?: {
    name: string
    required: boolean
    doc?: string
    attrs?: ElixirAttr[]
  }[]
}

const problems: string[] = []
const code = (items: string[]) => items.map((c) => `\`${c}\``).join(', ')

// --- Read the source ---------------------------------------------------------

const program = ts.createProgram([join(SRC, 'index.ts')], {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.ReactJSX,
  strict: true,
  skipLibCheck: true,
})
const checker = program.getTypeChecker()
const indexFile = program.getSourceFile(join(SRC, 'index.ts'))
const moduleSymbol = indexFile && checker.getSymbolAtLocation(indexFile)
if (!moduleSymbol) throw new Error(`Can't read the exports of ${SRC}/index.ts`)

const isOwn = (file: string) =>
  !relative(SRC, file).startsWith('..') && !file.includes('node_modules')
const clean = (text: string) =>
  text
    .replace(/\s+/g, ' ')
    .replace(/<\s+/g, '<')
    .replace(/,?\s+>/g, '>')
    .trim()
/** JSDoc text, with hard-wrapped lines joined (blank lines still separate paragraphs). */
const docText = (symbol: ts.Symbol) =>
  ts
    .displayPartsToString(symbol.getDocumentationComment(checker))
    .trim()
    .replace(/([^\n])\n(?!\n)/g, '$1 ')
const tags = (symbol: ts.Symbol, name: string) =>
  symbol
    .getJsDocTags(checker)
    .filter((t) => t.name === name)
    .map((t) => ts.displayPartsToString(t.text).trim())

/** Example tags keep their own fences; bare code gets a tsx fence. */
const example = (text: string) =>
  text.startsWith('```') ? text : '```tsx\n' + text + '\n```'

/** `{size = 'md', ...}` in the component's parameter list -> {size: "'md'"}. */
function destructuredDefaults(decl: ts.Declaration): Record<string, string> {
  const unwrap = (e: ts.Expression): ts.Expression =>
    ts.isAsExpression(e) ||
    ts.isParenthesizedExpression(e) ||
    ts.isSatisfiesExpression(e)
      ? unwrap(e.expression)
      : e
  let fn: ts.Node | undefined
  if (ts.isFunctionDeclaration(decl)) fn = decl
  else if (ts.isVariableDeclaration(decl) && decl.initializer) {
    // forwardRef(memo(fn)), forwardRef(fn) as ..., or forwardRef(namedFunction)
    let init = unwrap(decl.initializer)
    while (ts.isCallExpression(init) && init.arguments.length)
      init = unwrap(init.arguments[0])
    fn = ts.isIdentifier(init)
      ? checker.getSymbolAtLocation(init)?.declarations?.[0]
      : init
  }
  if (
    !fn ||
    !(
      ts.isArrowFunction(fn) ||
      ts.isFunctionExpression(fn) ||
      ts.isFunctionDeclaration(fn)
    )
  )
    return {}
  const param = fn.parameters[0]
  if (!param || !ts.isObjectBindingPattern(param.name)) return {}
  const defaults: Record<string, string> = {}
  for (const el of param.name.elements) {
    if (!el.initializer) continue
    const key = (el.propertyName ?? el.name).getText()
    defaults[key] = clean(el.initializer.getText())
  }
  return defaults
}

/** The external types a props type builds on: `React.ButtonHTMLAttributes<HTMLButtonElement>`. */
function externalBases(propsType: ts.Type): string[] {
  if (propsType.isIntersection()) return propsType.types.flatMap(externalBases)
  const decl = (propsType.aliasSymbol ?? propsType.getSymbol())
    ?.declarations?.[0]
  if (!decl) return []
  // Props typed directly as React.HTMLAttributes<...>
  if (!isOwn(decl.getSourceFile().fileName)) {
    const text = checker.typeToString(propsType)
    return /^RefAttributes</.test(text) ? [] : [text]
  }
  let parts: ts.TypeNode[] = []
  if (ts.isInterfaceDeclaration(decl)) {
    parts = (decl.heritageClauses ?? []).flatMap((h) => [...h.types])
  } else if (ts.isTypeAliasDeclaration(decl)) {
    parts = ts.isIntersectionTypeNode(decl.type)
      ? [...decl.type.types]
      : [decl.type]
  }
  return parts
    .filter((node) => {
      if (ts.isTypeLiteralNode(node)) return false
      const name = ts.isTypeReferenceNode(node)
        ? node.typeName
        : ts.isExpressionWithTypeArguments(node)
          ? node.expression
          : undefined
      if (!name) return true
      let symbol = checker.getSymbolAtLocation(name)
      if (symbol && symbol.flags & ts.SymbolFlags.Alias)
        symbol = checker.getAliasedSymbol(symbol)
      const d = symbol?.declarations?.[0]
      // Our own base types (CardSectionProps) are flattened into the props instead.
      return !d || !isOwn(d.getSourceFile().fileName)
    })
    .map((node) => clean(node.getText()))
    .filter((text) => !/^(React\.)?RefAttributes</.test(text))
}

function propsOf(
  propsType: ts.Type,
  defaults: Record<string, string>,
  owner: string,
  isComponent: boolean,
): Prop[] {
  return (
    checker
      .getPropertiesOfType(propsType)
      // `ref` and `key` are React's, not the component's own props.
      .filter(
        (p) =>
          !(isComponent && (p.name === 'ref' || p.name === 'key')) &&
          !tags(p, 'internal').length,
      )
      .flatMap((p) => {
        const decl = p.declarations?.find((d) =>
          isOwn(d.getSourceFile().fileName),
        )
        if (!decl) return []
        const typeNode = (decl as ts.PropertySignature).type
        const description = docText(p)
        if (!description)
          problems.push(`${owner}.${p.name} has no JSDoc description`)
        return {
          name: p.name,
          type: typeNode
            ? clean(typeNode.getText())
            : checker.typeToString(checker.getTypeOfSymbol(p)),
          required: !(p.flags & ts.SymbolFlags.Optional),
          default: tags(p, 'default')[0] ?? defaults[p.name],
          description,
        }
      })
  )
}

function familyOf(file: string): string {
  const rel = relative(SRC, file).split(sep)
  // tokens/breakpoints.ts and utils/responsive.ts: the responsive-prop helpers
  return rel[0] === 'components' ? rel[1] : 'Responsive values'
}

const families = new Map<string, Family>()

for (const exported of checker.getExportsOfModule(moduleSymbol)) {
  const symbol =
    exported.flags & ts.SymbolFlags.Alias
      ? checker.getAliasedSymbol(exported)
      : exported
  const decl = symbol.declarations?.[0]
  if (!decl) continue
  const name = exported.getName()
  const familyName = familyOf(decl.getSourceFile().fileName)
  let family = families.get(familyName)
  if (!family) {
    const isComponentDir = existsSync(join(SRC, 'components', familyName))
    family = {
      name: familyName,
      import: isComponentDir ? `harmonium/${toKebab(familyName)}` : 'harmonium',
      entries: [],
      classes: [],
      dataAttributes: [],
      dataAttributesByClass: {},
      customProperties: [],
      responsiveDataAttributes: [],
    }
    families.set(familyName, family)
  }
  const description = docText(symbol)
  const entry: Entry = {
    name,
    kind: 'constant',
    description,
    category: tags(symbol, 'category')[0],
    examples: tags(symbol, 'example').map(example),
    extends: [],
    props: [],
  }

  const isType = !(symbol.flags & ts.SymbolFlags.Value)
  if (isType) {
    // Props types are documented with their component.
    if (name.endsWith('Props')) continue
    entry.kind = 'type'
    const type = checker.getDeclaredTypeOfSymbol(symbol)
    const isObject =
      ts.isInterfaceDeclaration(decl) ||
      (ts.isTypeAliasDeclaration(decl) && ts.isTypeLiteralNode(decl.type))
    if (isObject) entry.props = propsOf(type, {}, name, false)
    else {
      const alias = decl as ts.TypeAliasDeclaration
      const params = alias.typeParameters
        ? `<${alias.typeParameters.map((t) => t.getText()).join(', ')}>`
        : ''
      entry.signature = `type ${name}${params} = ${clean(alias.type.getText()).replace(/^\| /, '')}`
    }
  } else {
    const type = checker.getTypeOfSymbol(symbol)
    const call = type.getCallSignatures()[0]
    if (call && /^[A-Z]/.test(name)) {
      entry.kind = 'component'
      const propsParam = call.getParameters()[0]
      if (propsParam) {
        const propsType = checker.getTypeOfSymbol(propsParam)
        entry.props = propsOf(propsType, destructuredDefaults(decl), name, true)
        entry.extends = externalBases(propsType)
      }
    } else if (call) {
      entry.kind = name.startsWith('use') ? 'hook' : 'function'
      entry.signature = `${name}${checker.signatureToString(call)}`
    } else {
      entry.signature = clean(
        checker.typeToString(type, undefined, ts.TypeFormatFlags.NoTruncation),
      )
    }
    if (!description) problems.push(`${name} has no JSDoc description`)
  }

  if (entry.category) {
    if (!CATEGORIES.includes(entry.category))
      problems.push(`${name}: unknown @category ${entry.category}`)
    family.category ??= entry.category
  }
  family.entries.push(entry)
}

for (const family of families.values()) {
  const dir = join(SRC, 'components', family.name)
  if (!existsSync(dir)) continue
  if (!family.category)
    problems.push(`${family.name}: no export has a @category tag`)
  const kebab = toKebab(family.name)
  const byClass = new Map<string, Set<string>>()
  for (const file of readdirSync(dir).sort()) {
    if (file.endsWith('.module.css')) {
      const {masked} = protect(readFileSync(join(dir, file), 'utf8'))
      family.customProperties.push(...customPropertiesOf(masked))
      family.classes.push(
        ...extractClassNames(masked).map((cls) => globalClassName(kebab, cls)),
      )
      for (const [cls, attrs] of extractDataAttributes(masked)) {
        const global = globalClassName(kebab, cls)
        byClass.set(global, new Set([...(byClass.get(global) ?? []), ...attrs]))
      }
    } else if (/\.tsx$/.test(file) && !file.includes('.test.')) {
      const source = readFileSync(join(dir, file), 'utf8')
      for (const match of source.matchAll(/\bdata-[a-z-]+(?==)/g)) {
        family.dataAttributes.push(match[0])
        // The class of the JSX element it is set on, when the tag names one.
        const tag = source.slice(
          source.lastIndexOf('<', match.index),
          match.index,
        )
        const cls = tag.match(/\bstyles\.([a-zA-Z0-9]+)/)?.[1]
        if (!cls) continue
        const global = globalClassName(kebab, cls)
        byClass.set(global, new Set([...(byClass.get(global) ?? []), match[0]]))
      }
    }
  }
  // Fold per-breakpoint forms (data-gap-md) into their attribute (data-gap).
  const all = new Set([
    ...family.dataAttributes,
    ...[...byClass.values()].flatMap((a) => [...a]),
  ])
  const base = (attr: string) => {
    const m = attr.match(/^(data-.+)-([a-z]+)$/)
    return m && BREAKPOINTS.includes(m[2]) && all.has(m[1]) ? m[1] : attr
  }
  const responsive = new Set([...all].filter((a) => base(a) !== a).map(base))
  family.classes = [...new Set(family.classes)].sort()
  family.dataAttributes = [...new Set([...all].map(base))].sort()
  family.dataAttributesByClass = Object.fromEntries(
    [...byClass]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([cls, attrs]) => [cls, [...new Set([...attrs].map(base))].sort()]),
  )
  family.responsiveDataAttributes = [...responsive].sort()
}

// --- The Elixir package --------------------------------------------------------

const EX = join(ROOT, 'packages', 'harmonium_ex')
const elixirComponents: ElixirComponent[] = JSON.parse(
  readFileSync(join(EX, 'components.json'), 'utf8'),
).components
const elixirNames = new Set(elixirComponents.map((c) => c.name))
/** Family name -> its HEEx example. */
const snippets = new Map(
  readdirSync(join(EX, 'snippets'))
    .filter((file) => file.endsWith('.heex'))
    .sort()
    .map((file) => [
      file.replace(/\.heex$/, ''),
      readFileSync(join(EX, 'snippets', file), 'utf8').trimEnd(),
    ]),
)
const usedInSnippets = new Set<string>()
for (const [name, heex] of snippets) {
  if (!families.has(name))
    problems.push(
      `harmonium_ex/snippets/${name}.heex: no component family named ${name}`,
    )
  for (const [, fn] of heex.matchAll(/<\.(hm_\w+)/g)) {
    usedInSnippets.add(fn)
    if (!elixirNames.has(fn)) {
      problems.push(
        `harmonium_ex/snippets/${name}.heex uses ${fn}, which harmonium_ex/components.json doesn't list. Run \`mix run scripts/component_docs.exs\` in packages/harmonium_ex.`,
      )
    }
  }
}
for (const fn of elixirNames) {
  if (!usedInSnippets.has(fn))
    problems.push(
      `${fn} isn't used in any harmonium_ex/snippets/*.heex example`,
    )
}

// --- Parity: which React components have an Elixir version ---------------------

/**
 * React component families that have no Elixir version, with the reason:
 * "Not ported yet", or "Intentionally React-only: ...". Every other family must
 * have an hm_* function component.
 */
const parityFile = 'packages/harmonium_ex/parity.json'
const reactOnly: Record<string, string> = JSON.parse(
  readFileSync(join(EX, 'parity.json'), 'utf8'),
).reactOnly
const componentFamilies = [...families.values()].filter((f) =>
  f.entries.some((e) => e.kind === 'component'),
)

/**
 * The React family an hm_* function is the Elixir version of: the family with
 * its class (hm_card_body -> hm-card-body), else the family its name starts
 * with (hm_toast -> Toast), else the one family with a class ending in its
 * name (hm_text -> hm-typography-text).
 */
function familyOfElixir(fn: string): Family | undefined {
  const cls = fn.replace(/_/g, '-')
  const byClass = componentFamilies.find((f) => f.classes.includes(cls))
  if (byClass) return byClass
  const byPrefix = componentFamilies
    .filter(
      (f) =>
        cls === `hm-${toKebab(f.name)}` ||
        cls.startsWith(`hm-${toKebab(f.name)}-`),
    )
    .sort((a, b) => b.name.length - a.name.length)[0]
  if (byPrefix) return byPrefix
  const bySuffix = componentFamilies.filter((f) =>
    f.classes.some((c) => c.endsWith(cls.replace(/^hm/, ''))),
  )
  return bySuffix.length === 1 ? bySuffix[0] : undefined
}

/** Family name -> its hm_* functions. */
const elixirByFamily = new Map<string, string[]>()
for (const fn of elixirNames) {
  const family = familyOfElixir(fn)
  if (!family) {
    problems.push(
      `${fn}: no React component family has the class ${fn.replace(/_/g, '-')}, so the parity table can't tell which component it is the Elixir version of. Name it after the class it renders.`,
    )
    continue
  }
  elixirByFamily.set(family.name, [
    ...(elixirByFamily.get(family.name) ?? []),
    fn,
  ])
}

/** Families whose behavior comes from an interactive Base UI primitive, so the classes alone don't make them work. */
const needsReact = (f: Family) => {
  const dir = join(SRC, 'components', f.name)
  return readdirSync(dir)
    .filter((file) => file.endsWith('.tsx') && !file.includes('.test.'))
    .some((file) =>
      /from '@base-ui\/react\/(?!merge-props'|use-render'|field')/.test(
        readFileSync(join(dir, file), 'utf8'),
      ),
    )
}

type Parity = {
  family: Family
  status: ElixirStatus
  functions: string[]
  reason?: string
  byHand?: string[]
}
const parity: Parity[] = componentFamilies.map((family) => {
  const functions = elixirByFamily.get(family.name) ?? []
  const reason = reactOnly[family.name]
  if (functions.length) {
    if (reason !== undefined) {
      problems.push(
        `${parityFile} lists ${family.name} as having no Elixir version, but it has ${code(functions)}. Remove its entry.`,
      )
    }
    if (!snippets.has(family.name)) {
      problems.push(
        `${family.name} has ${code(functions)} but no example: add packages/harmonium_ex/snippets/${family.name}.heex, mirroring the first story of its docs page.`,
      )
    }
    // Classes of its own that its example still writes by hand.
    const written = [
      ...(snippets.get(family.name) ?? '').matchAll(/\bclass="([^"]*)"/g),
    ].flatMap((m) => m[1].split(/\s+/))
    const byHand = family.classes.filter((c) => written.includes(c))
    const status = byHand.length ? 'Partial' : 'Elixir'
    family.elixir = status
    return {family, status, functions, byHand}
  }
  if (reason === undefined) {
    const fn = `hm_${toKebab(family.name).replace(/-/g, '_')}`
    problems.push(
      `${family.name} is a React component with no Elixir version. Either add one (\`${fn}\` in packages/harmonium_ex/lib/harmonium/components.ex, its example in packages/harmonium_ex/snippets/${family.name}.heex, then \`mix run scripts/component_docs.exs\` in packages/harmonium_ex), or add "${family.name}" to "reactOnly" in ${parityFile} with the reason: "Not ported yet" or "Intentionally React-only: <why>". See CONTRIBUTING.md, "Elixir examples, docs and the example app".`,
    )
  } else if (!reason.trim()) {
    problems.push(`${parityFile}: ${family.name} has no reason`)
  }
  const status =
    family.classes.length && !needsReact(family) ? 'CSS only' : 'Neither'
  family.elixir = status
  return {family, status, functions, reason}
})
for (const name of Object.keys(reactOnly)) {
  if (!componentFamilies.some((f) => f.name === name)) {
    problems.push(
      `${parityFile} lists ${name}, which isn't a React component family (a folder in src/components). Remove its entry.`,
    )
  }
}

const pkg = JSON.parse(readFileSync(join(PKG, 'package.json'), 'utf8'))
const ordered = [...families.values()].sort(
  (a, b) =>
    (a.category ? CATEGORIES.indexOf(a.category) : 99) -
    (b.category ? CATEGORIES.indexOf(b.category) : 99),
)
const manifest = {
  $comment:
    'Generated by scripts/generate-llm-docs.ts from the source JSDoc. Do not edit.',
  name: pkg.name,
  version: pkg.version,
  docs: DOCS_URL,
  families: ordered,
}

// --- Render ------------------------------------------------------------------

const components = ordered.flatMap((f) =>
  f.entries.filter((e) => e.kind === 'component'),
)
/** What the README lists as a component: the ones with a @category (Card, not CardBody). */
const listed = ordered.flatMap((f) =>
  f.entries.filter((e) => e.category && e.kind === 'component'),
)
const listedNames = (category: string) =>
  ordered
    .flatMap((f) => f.entries)
    .filter((e) => e.category === category)
    .map((e) => e.name)
const usedCategories = CATEGORIES.filter((c) => listedNames(c).length)
const firstSentence = (text: string) =>
  (text.match(/^[\s\S]*?\.(?=\s|$)/)?.[0] ?? text).replace(/\s+/g, ' ')
/** The dark-mode token block, shared by the guide, README.md and Introduction.mdx. */
const darkMode =
  '```css\n' +
  readFileSync(join(PARTIALS, 'dark-mode.css'), 'utf8').trim() +
  '\n```'
const partial = (name: string) =>
  readFileSync(join(PARTIALS, name), 'utf8')
    .trim()
    .replace('{{dark-mode}}', darkMode)
const header =
  '<!-- Generated by packages/harmonium/scripts/generate-llm-docs.ts from the source. Do not edit. -->'

function propLine(p: Prop): string {
  const def = p.default !== undefined ? ` (default: \`${p.default}\`)` : ''
  const req = p.required ? ' **required**' : ''
  return `- \`${p.name}\`: \`${p.type}\`${req}${def}. ${p.description}`
    .replace(/\.\. /, '. ')
    .trimEnd()
}

/** `<Button variant="primary|secondary" size="sm|md|lg" expanded>` */
function usage(e: Entry): string {
  const attrs = e.props
    .filter((p) => p.name !== 'children')
    .map((p) => {
      // ResponsiveValue<'a' | 'b'> reads like 'a' | 'b' here; llms-full.txt has the full type.
      const type = p.type.replace(/^ResponsiveValue<(.*)>$/, '$1')
      const literals = type.split('|').map((s) => s.trim())
      if (literals.every((s) => /^'[^']*'$/.test(s)))
        return `${p.name}="${literals.map((s) => s.slice(1, -1)).join('|')}"`
      if (type === 'boolean') return p.name
      return `${p.name}={…}`
    })
  return `<${[e.name, ...attrs].join(' ')}>`
}

function familyTitle(f: Family) {
  const main = f.entries.filter((e) => e.category).map((e) => e.name)
  return main.length ? main.join(' + ') : f.name
}

function renderEntry(e: Entry): string {
  const out = [`### ${e.name}`]
  if (e.description) out.push('', e.description)
  if (e.signature) out.push('', '```ts\n' + e.signature + '\n```')
  if (e.props.length) {
    out.push(
      '',
      e.kind === 'type' ? 'Fields:' : 'Props:',
      '',
      ...e.props.map(propLine),
    )
  }
  if (e.extends.length)
    out.push(
      '',
      `Also accepts the props of ${e.extends.map((x) => `\`${x}\``).join(', ')}.`,
    )
  for (const ex of e.examples) out.push('', ex)
  return out.join('\n')
}

/**
 * `data-*` attributes grouped by the classes they go on, root class first:
 * "`data-striped` on `hm-table`; `data-clickable` on `hm-table-row`".
 */
function dataAttributesLine(f: Family): string {
  const root = `hm-${toKebab(f.name)}`
  const classesOf = new Map<string, string[]>()
  for (const [cls, attrs] of Object.entries(f.dataAttributesByClass)) {
    for (const attr of attrs)
      classesOf.set(attr, [...(classesOf.get(attr) ?? []), cls])
  }
  const groups = new Map<string, string[]>()
  for (const attr of f.dataAttributes) {
    const key = (classesOf.get(attr) ?? []).join(' ')
    groups.set(key, [...(groups.get(key) ?? []), attr])
  }
  const rank = (key: string) => (key === root ? 0 : key ? 1 : 2)
  const parts = [...groups]
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
    .map(([key, attrs]) =>
      key ? `${code(attrs)} on ${code(key.split(' '))}` : code(attrs),
    )
  const responsive = f.responsiveDataAttributes.length
    ? `. Per breakpoint: ${code(f.responsiveDataAttributes.map((a) => `${a}-{${BREAKPOINTS.join(',')}}`))}`
    : ''
  return parts.join('; ') + responsive
}

function renderFamily(f: Family): string {
  const values = f.entries.filter((e) => e.kind !== 'type').map((e) => e.name)
  const out = [`## ${familyTitle(f)}`, '']
  const alsoRoot = f.import === 'harmonium' ? '' : " (or from `'harmonium'`)"
  if (values.length)
    out.push(`\`import {${values.join(', ')}} from '${f.import}'\`${alsoRoot}`)
  if (f.classes.length)
    out.push(
      '',
      `Plain HTML classes: ${f.classes.map((c) => `\`${c}\``).join(', ')}`,
    )
  if (f.dataAttributes.length)
    out.push('', `Data attributes: ${dataAttributesLine(f)}`)
  for (const e of f.entries) out.push('', renderEntry(e))
  if (f.entries.some((e) => e.kind === 'component')) {
    const heex = snippets.get(f.name)
    out.push('', '### In Phoenix (HEEx)', '')
    out.push(
      heex
        ? 'With `use Harmonium.Components` (the attributes are under "Elixir components" below):\n\n```heex\n' +
            heex +
            '\n```'
        : `${noElixirVersion(f.name, reactOnly[f.name])} ${
            f.elixir === 'CSS only'
              ? 'In HEEx, use the plain HTML classes above.'
              : "The plain HTML classes above style it, but its behavior comes from the React component, so they don't make it work on their own."
          }`,
    )
  }
  return out.join('\n')
}

/** `:string`, or a module name as is. */
const elixirType = (type: string) => (/^[a-z]/.test(type) ? `:${type}` : type)

function elixirAttrLine(a: ElixirAttr): string {
  const values = a.values ? `, one of ${code(a.values)}` : ''
  const req = a.required ? ' **required**' : ''
  const def =
    a.default !== undefined && a.default !== 'nil'
      ? ` (default: \`${a.default}\`)`
      : ''
  return `- \`${a.name}\`: \`${elixirType(a.type)}\`${values}${req}${def}.${a.doc ? ' ' + a.doc : ''}`.replace(
    /\.\. /,
    '. ',
  )
}

function renderElixirComponent(c: ElixirComponent): string {
  // The docs' own "## Clickable rows" headings sit under this component's heading.
  // Hard-wrapped lines joined, as in docText; indented code and lists kept.
  const doc = c.doc
    .replace(/^## /gm, '#### ')
    .replace(/^(?! {4})(.+)\n(?!\n| {4}|[-*] |#)/gm, '$1 ')
  const out = [`### ${c.name}/1`, '', doc]
  // `class` and the global attributes every component takes are in the section intro.
  const attrs = (c.attrs ?? []).filter(
    (a) => a.name !== 'class' && a.type !== 'global',
  )
  const extra = c.attrs?.find((a) => a.type === 'global')?.include
  if (attrs.length)
    out.push('', 'Attributes:', '', ...attrs.map(elixirAttrLine))
  if (extra?.length)
    out.push('', `Also takes the HTML attributes ${code(extra)}.`)
  if (c.slots?.length) {
    out.push('', 'Slots:', '')
    for (const slot of c.slots) {
      const name =
        slot.name === 'inner_block' ? 'inner block' : `\`<:${slot.name}>\``
      const attrs = slot.attrs?.length
        ? ` Attributes: ${code(slot.attrs.map((a) => a.name))}.`
        : ''
      out.push(
        `- ${name}${slot.required ? ' **required**' : ''}.${slot.doc ? ' ' + slot.doc : ''}${attrs}`.replace(
          /\.\. /,
          '. ',
        ),
      )
    }
  }
  return out.join('\n')
}

const intro = `Harmonium is a React design system: typed components on Base UI primitives, themed with CSS custom properties, with accessible defaults. Version ${pkg.version}.`

const llmsTxt = [
  '# Harmonium',
  '',
  `> ${pkg.description}`,
  '',
  intro,
  '',
  '## Docs',
  '',
  `- [Full API reference](${DOCS_URL}llms-full.txt): props, types, defaults and examples for every component. Also in the npm package at \`node_modules/harmonium/llms-full.txt\`, matching the installed version.`,
  `- [Storybook](${DOCS_URL}): interactive docs`,
  `- [GitHub](${REPO_URL}): source and issues`,
  '',
  '## Quick start',
  '',
  '- Install: `npm install harmonium@next` (v9 is in pre-release; `npm install harmonium` installs v8)',
  "- Import: `import {Button} from 'harmonium'` or `import {Button} from 'harmonium/button'`",
  "- Styles: `import 'harmonium/styles.css'` once in your app entry",
  '- Theme: override `--harmonium-*` CSS custom properties',
  '- Phoenix: the `harmonium` Hex package has function components that render the same markup (see "Elixir components" below)',
  '',
  '## Components',
  ...usedCategories.flatMap((c) => [
    '',
    `### ${c}`,
    ...ordered
      .filter((f) => f.category === c)
      .flatMap((f) => {
        const parts = f.entries
          .filter((e) => e.kind !== 'type' && !e.category)
          .map((e) => e.name)
        return f.entries
          .filter((e) => e.category)
          .map((e, i) => {
            const also =
              i === 0 && parts.length ? ` With ${parts.join(', ')}.` : ''
            return `- ${e.name} (\`${f.import}\`): ${firstSentence(e.description)}${also}`
          })
      }),
  ]),
  '',
  '## Elixir components',
  '',
  'The `harmonium` Hex package (`packages/harmonium_ex`) renders the same markup from Phoenix function components. Add `use Harmonium.Components` to a module, then `<.hm_button variant="primary">Save</.hm_button>`. `llms-full.txt` lists every attribute and slot, and a HEEx example for each component.',
  '',
  `Components: ${code(elixirComponents.map((c) => c.name))}`,
  '',
].join('\n')

const llmsFullTxt = [
  '# Harmonium: complete API reference',
  '',
  intro,
  '',
  partial('guide.md'),
  '',
  ...ordered.flatMap((f) => ['---', '', renderFamily(f), '']),
  '---',
  '',
  '## Elixir components',
  '',
  'The `harmonium` Hex package (`packages/harmonium_ex`) has Phoenix function components that render the markup above, so the same `harmonium.css` styles them. Add `use Harmonium.Components` to a module (or `import Harmonium.Components`). Every component takes `class`, appended to its own `hm-*` class, and passes other HTML attributes (`id`, `aria-*`, `data-*`, `phx-*`, ...) to its root element; `hm_checkbox`, `hm_radio` and `hm_switch` put `class` and `style` on their `<label>` and the others on the `<input>`. Form controls take a `Phoenix.HTML.FormField` through `field`. Dialogs, drawers, popovers, tooltips, toasts, menus, comboboxes, multi selects and the app shell drawer need `priv/static/harmonium.js`, imported once in `assets/js/app.js`.',
  '',
  ...elixirComponents.flatMap((c) => [renderElixirComponent(c), '']),
  '---',
  '',
  partial('patterns.md'),
  '',
].join('\n')

const agentsMd = [
  header,
  '',
  '# Harmonium: AI context',
  '',
  'Read this before writing Harmonium code. The full reference, with every prop, type and default, is `node_modules/harmonium/llms-full.txt` (it matches the installed version).',
  '',
  partial('guide.md'),
  '',
  '## Components',
  '',
  'Main props of each component, and how compound components fit together. Every prop, with its type and default, is in `llms-full.txt`.',
  ...usedCategories.flatMap((c) => [
    '',
    `### ${c}`,
    '',
    ...ordered
      .filter((f) => f.category === c)
      .flatMap((f) => {
        // Compound families (Card + CardBody, ToastProvider + useToast) get an example.
        const compound = f.entries.filter((e) => e.kind !== 'type').length > 1
        return f.entries
          .filter((e) => e.category)
          .flatMap((e) => {
            const line = `- \`${e.kind === 'component' ? usage(e) : e.name}\`: ${firstSentence(e.description)}`
            return compound && e.examples[0]
              ? [line, '', e.examples[0], '']
              : [line]
          })
      }),
  ]),
  '',
].join('\n')

const readmeTable = [
  `${listed.length} components across ${usedCategories.length} categories:`,
  '',
  '| Category | Components |',
  '|----------|------------|',
  ...usedCategories.map((c) => `| **${c}** | ${listedNames(c).join(', ')} |`),
].join('\n')

const introRows = usedCategories
  .map(
    (c) =>
      `    <tr>\n      <th>${c}</th>\n      <td>${listedNames(c).join(', ')}</td>\n    </tr>`,
  )
  .join('\n')

/** Collapse runs of blank lines left between sections. */
const tidy = (text: string) => text.replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'

/** Replace the text between `start` and `end` markers in a hand-written file. */
function region(
  text: string,
  file: string,
  start: string,
  end: string,
  content: string,
): string {
  const i = text.indexOf(start)
  const j = text.indexOf(end, i)
  if (i < 0 || j < 0) {
    problems.push(`${file}: missing ${start} / ${end} markers`)
    return text
  }
  // Keep the end marker's indentation.
  const lineStart = text.lastIndexOf('\n', j) + 1
  return (
    text.slice(0, i + start.length) +
    '\n' +
    content +
    '\n' +
    text.slice(lineStart)
  )
}

const readmePath = join(ROOT, 'README.md')
const introPath = join(PKG, '..', 'docs', 'stories', 'Introduction.mdx')
let readme = readFileSync(readmePath, 'utf8')
readme = region(
  readme,
  'README.md',
  '<!-- generated:components -->',
  '<!-- /generated:components -->',
  readmeTable,
)
readme = region(
  readme,
  'README.md',
  '<!-- generated:dark-mode -->',
  '<!-- /generated:dark-mode -->',
  darkMode,
)
let introMdx = readFileSync(introPath, 'utf8')
introMdx = region(
  introMdx,
  'Introduction.mdx',
  '{/* generated:component-count */}',
  '{/* /generated:component-count */}',
  `    <span className="number">${listed.length}</span>`,
)
introMdx = region(
  introMdx,
  'Introduction.mdx',
  '{/* generated:components */}',
  '{/* /generated:components */}',
  introRows,
)
introMdx = region(
  introMdx,
  'Introduction.mdx',
  '{/* generated:dark-mode */}',
  '{/* /generated:dark-mode */}',
  darkMode,
)

/**
 * The coverage table in harmonium_ex's README: every React component, and
 * whether it has an Elixir version, works with its classes alone, or neither.
 */
const parityRows = ordered.flatMap((f) => parity.filter((p) => p.family === f))
const count = (status: Parity['status']) =>
  parityRows.filter((p) => p.status === status).length
const parityTable = [
  `${count('Elixir')} of the ${parityRows.length} React components have an Elixir version, and ${count('Partial')} have one for some of their parts. ${count('CSS only')} more work in HEEx with their \`hm-*\` classes from \`harmonium.css\`, and ${count('Neither')} need behavior that only the React version has so far.`,
  '',
  '- **Elixir**: `hm_*` function components render it.',
  '- **Partial**: function components render some of it; write the other parts as markup with their `hm-*` classes, as in its example.',
  '- **CSS only**: no function component yet; write the markup with its `hm-*` classes and `data-*` attributes.',
  '- **Neither**: its classes need behavior (keyboard, dragging, open and close) that only the React component has.',
  '',
  '| Component | Status | Function components, or why not |',
  '|-----------|--------|---------------------------------|',
  ...parityRows.map((p) => {
    const detail = p.functions.length
      ? `${code(p.functions)}${p.byHand?.length ? `. As markup: ${code(p.byHand)}` : ''}`
      : `${p.reason}${p.status === 'CSS only' ? `. Classes: ${code(p.family.classes)}` : ''}`
    return `| ${p.family.name} | ${p.status} | ${detail} |`
  }),
].join('\n')

/** The class reference in harmonium_ex's README: every class, attribute and custom property the stylesheet uses. */
const classTable = [
  '| Component | CSS classes | Data attributes and custom properties |',
  '|-----------|-------------|---------------------------------------|',
  ...ordered
    .filter((f) => f.classes.length)
    .map((f) => {
      const root = `hm-${toKebab(f.name)}`
      const classes = [...f.classes].sort(
        (a, b) => Number(b === root) - Number(a === root),
      )
      const details = [
        f.dataAttributes.length ? dataAttributesLine(f) : '',
        f.customProperties.length
          ? `Set inline: ${code(f.customProperties)}`
          : '',
      ].filter(Boolean)
      return `| ${f.name} | ${code(classes)} | ${details.join('. ') || '—'} |`
    }),
].join('\n')

const exReadmePath = join(EX, 'README.md')
let exReadme = region(
  readFileSync(exReadmePath, 'utf8'),
  'packages/harmonium_ex/README.md',
  '<!-- generated:parity -->',
  '<!-- /generated:parity -->',
  parityTable,
)
exReadme = region(
  exReadme,
  'packages/harmonium_ex/README.md',
  '<!-- generated:classes -->',
  '<!-- /generated:classes -->',
  classTable,
)

/**
 * TOKENS.md: every public `--harmonium-*` custom property in tokens.css, with
 * its default. Apps theme Harmonium by overriding these names, so it doubles
 * as the snapshot that makes removing or renaming one show up in review
 * (`--check` fails until it's regenerated).
 */
const tokensPath = join(ROOT, 'TOKENS.md')
const tokensCss = join(SRC, 'tokens', 'tokens.css')
const tokenGroups: [title: string, test: RegExp][] = [
  ['Colors', /^color-(?!white$|black$|gray-)/],
  ['Gray scale', /^color-/],
  ['Typography', /^(font|line-height)-/],
  ['Spacing', /^spacing-/],
  ['Radius', /^radius-/],
  ['Shadows', /^shadow-/],
  ['Motion', /^transition-/],
  ['Layers', /^z-index-/],
  ['Opacity', /^opacity-/],
  ['Breakpoints', /^screen-/],
]
const tokens = existsSync(tokensCss)
  ? [
      ...readFileSync(tokensCss, 'utf8').matchAll(
        /^\s*--harmonium-([a-z0-9-]+):\s*(.*?);(?:\s*\/\*\*\s*(.*?)\s*\*\/)?$/gm,
      ),
    ].map(([, name, value, description]) => ({
      name,
      value,
      description: description ?? '',
    }))
  : []
if (!tokens.length)
  problems.push(
    'src/tokens/tokens.css: missing or empty. Run `pnpm --filter harmonium run tokens` first.',
  )
for (const t of tokens) {
  if (!tokenGroups.some(([, test]) => test.test(t.name)))
    problems.push(`TOKENS.md: no group for --harmonium-${t.name}`)
}
const tokensMd = [
  header,
  '',
  '# Design tokens',
  '',
  "Every `--harmonium-*` CSS custom property Harmonium defines, with its default value. Override them in your own CSS, after Harmonium's stylesheet, to theme every component: see [Theming](README.md#theming), and [Theming a Phoenix app](packages/harmonium_ex/README.md#theming).",
  '',
  'These names are public API: they are not removed or renamed within a major version, and a release that does says so in the changelog and in [MIGRATION.md](MIGRATION.md). Default values can change in any release; the changelog says when they do.',
  '',
  'A default of `var(--harmonium-…)` follows that token: set `--harmonium-color-brand-primary` on `:root` and `--harmonium-color-info`, `--harmonium-color-text-accent` and `--harmonium-color-focus-ring` follow it. The dark-mode block in the README sets its own values for the `bg`, `surface-*`, `text-*`, `border`, `focus-ring` and `disabled` tokens.',
  ...tokenGroups.flatMap(([title, test]) => {
    const rows = tokens.filter(
      (t) => tokenGroups.find(([, g]) => g.test(t.name))?.[1] === test,
    )
    if (!rows.length) return []
    return [
      '',
      `## ${title}`,
      '',
      '| Token | Default | Use |',
      '|-------|---------|-----|',
      ...rows.map(
        (t) =>
          `| \`--harmonium-${t.name}\` | \`${t.value}\` | ${t.description} |`,
      ),
    ]
  }),
].join('\n')

// Names that were in TOKENS.md and aren't in tokens.css any more.
const listedTokens = existsSync(tokensPath)
  ? [
      ...readFileSync(tokensPath, 'utf8').matchAll(
        /^\| `--harmonium-([a-z0-9-]+)`/gm,
      ),
    ].map((m) => m[1])
  : []
const removedTokens = tokens.length
  ? listedTokens.filter((name) => !tokens.some((t) => t.name === name))
  : []
if (removedTokens.length) {
  console.error(
    `Removed or renamed tokens: ${removedTokens.map((n) => `--harmonium-${n}`).join(', ')}.\n` +
      'Apps that override them lose their overrides on upgrade: this needs a `major` changeset and a MIGRATION.md note (see CONTRIBUTING.md, "Design tokens").',
  )
}

const outputs: Record<string, string> = {
  [join(PKG, 'components.json')]: JSON.stringify(manifest, null, 2) + '\n',
  [tokensPath]: tidy(tokensMd),
  [join(ROOT, 'llms.txt')]: tidy(llmsTxt),
  [join(ROOT, 'llms-full.txt')]: tidy(llmsFullTxt),
  [join(PKG, 'AGENTS.md')]: tidy(agentsMd),
  [readmePath]: readme,
  [exReadmePath]: exReadme,
  [introPath]: introMdx,
}

if (problems.length) {
  console.error(`Missing or invalid docs:\n- ${problems.join('\n- ')}`)
  process.exit(1)
}

const check = process.argv.includes('--check')
const stale: string[] = []
for (const [file, content] of Object.entries(outputs)) {
  const current = existsSync(file) ? readFileSync(file, 'utf8') : ''
  if (current === content) continue
  if (check) stale.push(relative(ROOT, file))
  else writeFileSync(file, content)
}

if (stale.length) {
  console.error(
    `Generated docs are out of date:\n- ${stale.join('\n- ')}\nRun \`pnpm --filter harmonium run docs:llms\` and commit the result.`,
  )
  process.exit(1)
}
console.log(
  `${check ? 'Checked' : 'Wrote'} LLM docs: ${components.length} components (${listed.length} listed) in ${families.size} entries.`,
)
