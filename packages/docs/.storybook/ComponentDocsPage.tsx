/**
 * The docs page of every component: Storybook's default autodocs page, plus a
 * "Code" block after the primary story with React and Elixir tabs.
 *
 * The Elixir tab shows the component's HEEx example from
 * packages/harmonium_ex/snippets/<Name>.heex, where <Name> is the last part of
 * the story title (`Forms/Combobox` -> Combobox.heex). The harmonium_ex tests
 * compile and render every snippet, and the LLM docs include them. A
 * component without a snippet has no Elixir version yet, so the tab gives
 * the reason from packages/harmonium_ex/parity.json and lists the plain-HTML
 * classes, from the generated components.json, which also says whether the
 * classes work on their own (`elixir: "CSS only"`) or not (`"Neither"`).
 */
import {useState} from 'react'
import {
  Controls,
  Description,
  Primary,
  Source,
  Stories,
  Subtitle,
  Title,
  useOf,
} from '@storybook/blocks'
import {Tabs, TabsContent, TabsList, TabsTrigger} from 'harmonium'
import manifest from '../../harmonium/components.json'
import parity from '../../harmonium_ex/parity.json'
import {noElixirVersion} from '../../harmonium/scripts/llm-docs/parity-wording'

const snippets: Record<string, string> = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('../../harmonium_ex/snippets/*.heex', {
      query: '?raw',
      import: 'default',
      eager: true,
    }),
  ).map(([path, code]) => [path.replace(/^.*\/|\.heex$/g, ''), code.trimEnd()]),
)

// Snippets whose HTML has one of harmonium.js's custom elements.
const interactive = new Set(
  Object.entries(
    import.meta.glob<string>(
      '../../harmonium_ex/snippets/rendered/*.html',
      {query: '?raw', import: 'default', eager: true},
    ),
  )
    .filter(([, html]) => /<hm-/.test(html))
    .map(([path]) => path.replace(/^.*\/|\.html$/g, '')),
)

const README =
  'https://github.com/revelrylabs/harmonium/blob/main/packages/harmonium_ex/README.md'
const STORAGE_KEY = 'harmonium-docs-language'

type Family = (typeof manifest.families)[number]

const reactOnly: Record<string, string> = parity.reactOnly

function NoElixirVersion({family}: {family: Family}) {
  const attributes = Object.entries(
    family.dataAttributesByClass as Record<string, string[]>,
  )
  return (
    <div className="elixir-docs-note">
      <p>
        <strong>{noElixirVersion(family.name, reactOnly[family.name])}</strong>{' '}
        {'elixir' in family && family.elixir === 'CSS only' ? (
          <>
            In HEEx, use its CSS classes from <code>harmonium.css</code> instead
            (see{' '}
            <a href={`${README}#usage`} target="_blank" rel="noreferrer">
              using the classes in Phoenix
            </a>
            ):
          </>
        ) : (
          <>
            Its CSS classes in <code>harmonium.css</code> style it, but its
            behavior comes from the React component, so the classes alone
            don&apos;t make it work:
          </>
        )}
      </p>
      <ul>
        <li>
          Classes:{' '}
          {family.classes.map((c, i) => [
            i ? ', ' : '',
            <code key={c}>{c}</code>,
          ])}
        </li>
        {attributes.map(([cls, attrs]) => (
          <li key={cls}>
            Data attributes on <code>{cls}</code>:{' '}
            {attrs.map((a, i) => [i ? ', ' : '', <code key={a}>{a}</code>])}
          </li>
        ))}
      </ul>
    </div>
  )
}

function CodeExamples() {
  const {preparedMeta} = useOf('meta', ['meta'])
  const name = preparedMeta.title.split('/').pop()!
  const family = manifest.families.find((f) => f.name === name)
  const [language, setLanguage] = useState(
    () => localStorage.getItem(STORAGE_KEY) ?? 'react',
  )
  // Pages that aren't a component (recipes) have no code block.
  if (!family?.entries.some((e) => e.kind === 'component')) return null
  const heex = snippets[name]

  return (
    <section className="elixir-docs">
      <Tabs
        value={language}
        onValueChange={(value) => {
          setLanguage(value)
          localStorage.setItem(STORAGE_KEY, value)
        }}
      >
        <TabsList aria-label="Example language">
          <TabsTrigger value="react">React</TabsTrigger>
          <TabsTrigger value="elixir">Elixir</TabsTrigger>
        </TabsList>
        <TabsContent value="react">
          <Source />
        </TabsContent>
        <TabsContent value="elixir">
          {heex ? (
            <>
              <p className="elixir-docs-caption">
                With <code>use Harmonium.Components</code> in your module (see
                the{' '}
                <a
                  href={`${README}#optional-phoenix-components`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Elixir package
                </a>
                ):
              </p>
              {interactive.has(name) && (
                <p className="elixir-docs-caption">
                  Needs{' '}
                  <a
                    href={`${README}#interactive-components`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <code>harmonium.js</code>
                  </a>{' '}
                  for its behavior in the browser.
                </p>
              )}
              <Source code={heex} language="html" />
            </>
          ) : (
            <NoElixirVersion family={family!} />
          )}
        </TabsContent>
      </Tabs>
    </section>
  )
}

/** Storybook's default autodocs page (DocsPage), with the code tabs after the primary story. */
export function ComponentDocsPage() {
  const {csfFile} = useOf('meta', ['meta'])
  const isSingleStory = Object.keys(csfFile.stories).length === 1
  return (
    <>
      <Title />
      <Subtitle />
      <Description of="meta" />
      {isSingleStory ? <Description of="story" /> : null}
      <Primary />
      <CodeExamples />
      <Controls />
      {isSingleStory ? null : <Stories />}
    </>
  )
}
